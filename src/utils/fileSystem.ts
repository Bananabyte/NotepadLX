import { EncodingType, EolType } from '../types/editor';
import { applyEol } from './textTransforms';

interface FilePickerWritable {
  write: (data: Blob | Uint8Array | string) => Promise<void>;
  close: () => Promise<void>;
}

interface PermissionDescriptorLike {
  mode?: 'read' | 'readwrite';
}

export interface LocalFileHandle {
  readonly name: string;
  readonly kind: 'file';
  getFile: () => Promise<File>;
  createWritable: () => Promise<FilePickerWritable>;
  queryPermission?: (desc?: PermissionDescriptorLike) => Promise<PermissionState>;
  requestPermission?: (desc?: PermissionDescriptorLike) => Promise<PermissionState>;
}

export interface LocalDirectoryHandle {
  readonly name: string;
  readonly kind: 'directory';
  entries: () => AsyncIterable<[string, LocalFileHandle | LocalDirectoryHandle]>;
  getFileHandle: (name: string, options?: { create?: boolean }) => Promise<LocalFileHandle>;
  getDirectoryHandle: (name: string, options?: { create?: boolean }) => Promise<LocalDirectoryHandle>;
  removeEntry: (name: string, options?: { recursive?: boolean }) => Promise<void>;
  queryPermission?: (desc?: PermissionDescriptorLike) => Promise<PermissionState>;
  requestPermission?: (desc?: PermissionDescriptorLike) => Promise<PermissionState>;
}

interface FilePickerWindow extends Window {
  showSaveFilePicker?: (options?: {
    suggestedName?: string;
    excludeAcceptAllOption?: boolean;
    startIn?: LocalDirectoryHandle | LocalFileHandle | 'desktop' | 'documents' | 'downloads';
  }) => Promise<LocalFileHandle>;
  showOpenFilePicker?: (options?: {
    multiple?: boolean;
    excludeAcceptAllOption?: boolean;
  }) => Promise<LocalFileHandle[]>;
  showDirectoryPicker?: (options?: {
    id?: string;
    mode?: 'read' | 'readwrite';
    startIn?: 'desktop' | 'documents' | 'downloads' | 'music' | 'pictures' | 'videos';
  }) => Promise<LocalDirectoryHandle>;
}

export type SavePickerResult =
  | { status: 'saved'; handle: LocalFileHandle; name: string }
  | { status: 'cancelled' }
  | { status: 'unsupported' }
  | { status: 'error'; message: string };

export type OpenPickerResult =
  | { status: 'opened'; entries: Array<{ file: File; handle: LocalFileHandle }> }
  | { status: 'cancelled' }
  | { status: 'unsupported' };

export type DirectoryPickerResult =
  | { status: 'opened'; handle: LocalDirectoryHandle; name: string }
  | { status: 'cancelled' }
  | { status: 'unsupported' }
  | { status: 'error'; message: string };

export function buildEncodedBlob(
  content: string,
  eol: EolType,
  encoding: EncodingType
): Blob {
  const formatted = applyEol(content, eol);
  const parts: BlobPart[] =
    encoding === 'UTF-8-BOM'
      ? [new Uint8Array([0xef, 0xbb, 0xbf]), formatted]
      : [formatted];
  return new Blob(parts, { type: 'text/plain;charset=utf-8' });
}

export async function writeToFileHandle(
  handle: LocalFileHandle,
  content: string,
  eol: EolType,
  encoding: EncodingType
): Promise<boolean> {
  if (typeof handle.queryPermission === 'function') {
    const current = await handle.queryPermission({ mode: 'readwrite' });
    if (current !== 'granted' && typeof handle.requestPermission === 'function') {
      const requested = await handle.requestPermission({ mode: 'readwrite' });
      if (requested !== 'granted') return false;
    }
  }
  const writable = await handle.createWritable();
  try {
    await writable.write(buildEncodedBlob(content, eol, encoding));
  } finally {
    await writable.close();
  }
  return true;
}

function isPickerBlockedError(err: unknown): boolean {
  if (!(err instanceof DOMException)) return false;
  return err.name === 'SecurityError' || err.name === 'NotAllowedError';
}

export async function saveFileWithPicker(
  suggestedName: string,
  content: string,
  eol: EolType,
  encoding: EncodingType,
  startIn?: LocalDirectoryHandle | LocalFileHandle | 'desktop' | 'documents' | 'downloads'
): Promise<SavePickerResult> {
  const win = typeof window !== 'undefined' ? (window as FilePickerWindow) : null;
  if (!win || typeof win.showSaveFilePicker !== 'function') {
    return { status: 'unsupported' };
  }

  try {
    let handle: LocalFileHandle;
    try {
      handle = await win.showSaveFilePicker(
        startIn ? { suggestedName, startIn } : { suggestedName }
      );
    } catch (firstErr) {
      if (
        startIn &&
        !(firstErr instanceof DOMException && firstErr.name === 'AbortError') &&
        !isPickerBlockedError(firstErr)
      ) {
        // Retry without startIn if the directory handle is stale or rejected by the browser
        handle = await win.showSaveFilePicker({ suggestedName });
      } else {
        throw firstErr;
      }
    }
    const writable = await handle.createWritable();
    try {
      await writable.write(buildEncodedBlob(content, eol, encoding));
    } finally {
      await writable.close();
    }
    return { status: 'saved', handle, name: handle.name };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { status: 'cancelled' };
    }
    if (isPickerBlockedError(err) || err instanceof TypeError) {
      return { status: 'unsupported' };
    }
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'Failed to save file.',
    };
  }
}

export async function openFilesWithPicker(): Promise<OpenPickerResult> {
  const win = typeof window !== 'undefined' ? (window as FilePickerWindow) : null;
  if (!win || typeof win.showOpenFilePicker !== 'function') {
    return { status: 'unsupported' };
  }

  try {
    const handles = await win.showOpenFilePicker({ multiple: true });
    const entries = await Promise.all(
      handles.map(async (handle) => ({
        file: await handle.getFile(),
        handle,
      }))
    );
    return { status: 'opened', entries };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { status: 'cancelled' };
    }
    if (isPickerBlockedError(err) || err instanceof TypeError) {
      return { status: 'unsupported' };
    }
    return { status: 'unsupported' };
  }
}

export async function openDirectoryWithPicker(
  mode: 'read' | 'readwrite' = 'readwrite'
): Promise<DirectoryPickerResult> {
  const win = typeof window !== 'undefined' ? (window as FilePickerWindow) : null;
  if (!win || typeof win.showDirectoryPicker !== 'function') {
    return { status: 'unsupported' };
  }

  try {
    const handle = await win.showDirectoryPicker({ mode });
    return { status: 'opened', handle, name: handle.name };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { status: 'cancelled' };
    }
    if (isPickerBlockedError(err) || err instanceof TypeError) {
      return { status: 'unsupported' };
    }
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'Failed to open directory.',
    };
  }
}

export async function createSubdirectoryOnDisk(
  parentHandle: LocalDirectoryHandle,
  name: string
): Promise<DirectoryPickerResult> {
  try {
    const handle = await parentHandle.getDirectoryHandle(name, { create: true });
    return { status: 'opened', handle, name: handle.name };
  } catch (err) {
    if (isPickerBlockedError(err)) {
      return { status: 'unsupported' };
    }
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'Failed to create directory.',
    };
  }
}

export async function ensureDirectoryPermission(
  handle: LocalDirectoryHandle,
  mode: 'read' | 'readwrite' = 'readwrite'
): Promise<boolean> {
  if (typeof handle.queryPermission !== 'function') return true;
  const current = await handle.queryPermission({ mode });
  if (current === 'granted') return true;
  if (typeof handle.requestPermission !== 'function') return false;
  const requested = await handle.requestPermission({ mode });
  return requested === 'granted';
}

