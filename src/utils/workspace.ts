import { LocalWorkspace, WorkspaceNode } from '../types/editor';
import { LocalDirectoryHandle, LocalFileHandle } from './fileSystem';

const LOCAL_WORKSPACES_KEY = 'notepadlx_workspaces_v1';
const SKIP_SCAN_DIRS = new Set(['node_modules', '.git', 'dist', '.next', '__pycache__', '.cache']);
const MAX_SCAN_DEPTH = 6;
const MAX_SCAN_ENTRIES = 1200;

export function sanitizeEntryName(raw: string): string {
  return raw.trim().replace(/[\\/]+/g, '').replace(/\.\.+/g, '.').trim();
}

export function joinRelPath(parent: string, name: string): string {
  const cleanParent = parent.replace(/^\/+|\/+$/g, '');
  const cleanName = name.replace(/^\/+|\/+$/g, '');
  if (!cleanParent) return cleanName;
  if (!cleanName) return cleanParent;
  return `${cleanParent}/${cleanName}`;
}

export function parentRelPath(relPath: string): string {
  const clean = relPath.replace(/^\/+|\/+$/g, '');
  const idx = clean.lastIndexOf('/');
  return idx === -1 ? '' : clean.slice(0, idx);
}

export function baseName(relPath: string): string {
  const clean = relPath.replace(/^\/+|\/+$/g, '');
  const idx = clean.lastIndexOf('/');
  return idx === -1 ? clean : clean.slice(idx + 1);
}

function sortNodes(nodes: WorkspaceNode[]): WorkspaceNode[] {
  return nodes.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'dir' ? -1 : 1;
    return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  });
}

export async function scanDiskDirectory(
  rootHandle: LocalDirectoryHandle
): Promise<{
  tree: WorkspaceNode[];
  dirHandles: Map<string, LocalDirectoryHandle>;
  fileHandles: Map<string, LocalFileHandle>;
}> {
  const dirHandles = new Map<string, LocalDirectoryHandle>();
  const fileHandles = new Map<string, LocalFileHandle>();
  dirHandles.set('', rootHandle);

  let count = 0;

  async function walk(dir: LocalDirectoryHandle, prefix: string, depth: number): Promise<WorkspaceNode[]> {
    if (depth > MAX_SCAN_DEPTH || count >= MAX_SCAN_ENTRIES) return [];
    const nodes: WorkspaceNode[] = [];
    for await (const [name, handle] of dir.entries()) {
      if (count >= MAX_SCAN_ENTRIES) break;
      const rel = joinRelPath(prefix, name);
      count++;
      if (handle.kind === 'directory') {
        dirHandles.set(rel, handle);
        const children = SKIP_SCAN_DIRS.has(name)
          ? []
          : await walk(handle, rel, depth + 1);
        nodes.push({ name, path: rel, kind: 'dir', children });
      } else {
        fileHandles.set(rel, handle);
        nodes.push({ name, path: rel, kind: 'file' });
      }
    }
    return sortNodes(nodes);
  }

  const tree = await walk(rootHandle, '', 0);
  return { tree, dirHandles, fileHandles };
}

export function buildTreeFromLocalWorkspace(ws: LocalWorkspace): WorkspaceNode[] {
  const dirChildren = new Map<string, Map<string, WorkspaceNode>>();
  const ensureDir = (dirPath: string) => {
    if (!dirChildren.has(dirPath)) {
      dirChildren.set(dirPath, new Map());
    }
    if (dirPath !== '') {
      const parent = parentRelPath(dirPath);
      ensureDir(parent);
      const name = baseName(dirPath);
      dirChildren.get(parent)!.set(dirPath, {
        name,
        path: dirPath,
        kind: 'dir',
        children: [],
      });
    }
  };

  ensureDir('');
  for (const folder of ws.folders) {
    const clean = folder.replace(/^\/+|\/+$/g, '');
    if (clean) ensureDir(clean);
  }
  for (const filePath of Object.keys(ws.files)) {
    const clean = filePath.replace(/^\/+|\/+$/g, '');
    if (!clean) continue;
    const parent = parentRelPath(clean);
    ensureDir(parent);
    dirChildren.get(parent)!.set(clean, {
      name: baseName(clean),
      path: clean,
      kind: 'file',
    });
  }

  function materialize(dirPath: string): WorkspaceNode[] {
    const entries = Array.from(dirChildren.get(dirPath)?.values() ?? []);
    const built = entries.map((node) =>
      node.kind === 'dir' ? { ...node, children: materialize(node.path) } : node
    );
    return sortNodes(built);
  }

  return materialize('');
}

export async function buildWorkspaceFromFileList(fileList: FileList): Promise<{
  workspace: LocalWorkspace;
  rawFiles: Map<string, File>;
}> {
  const files = Array.from(fileList);
  const firstRel = (files[0] as File & { webkitRelativePath?: string })?.webkitRelativePath || '';
  const rootName = firstRel.split('/')[0] || 'workspace';
  const folders = new Set<string>();
  const fileMap: Record<string, string> = {};
  const rawFiles = new Map<string, File>();

  for (const file of files) {
    const fullRel = (file as File & { webkitRelativePath?: string })?.webkitRelativePath || file.name;
    const parts = fullRel.split('/').filter(Boolean);
    const rel = parts.length > 1 ? parts.slice(1).join('/') : parts[0];
    if (!rel) continue;
    const segments = rel.split('/');
    if (segments.some((s) => SKIP_SCAN_DIRS.has(s))) continue;

    let acc = '';
    for (let i = 0; i < segments.length - 1; i++) {
      acc = joinRelPath(acc, segments[i]);
      folders.add(acc);
    }
    rawFiles.set(rel, file);
    fileMap[rel] = '';
  }

  const now = Date.now();
  return {
    workspace: {
      id: `ro-${now}-${Math.random().toString(36).slice(2, 7)}`,
      name: rootName,
      folders: Array.from(folders),
      files: fileMap,
      createdAt: now,
      updatedAt: now,
    },
    rawFiles,
  };
}

export function loadLocalWorkspaces(): LocalWorkspace[] {
  try {
    const raw = localStorage.getItem(LOCAL_WORKSPACES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (ws): ws is LocalWorkspace =>
        ws &&
        typeof ws.id === 'string' &&
        typeof ws.name === 'string' &&
        Array.isArray(ws.folders) &&
        typeof ws.files === 'object' &&
        ws.files !== null
    );
  } catch {
    return [];
  }
}

export function saveLocalWorkspaces(list: LocalWorkspace[]): void {
  try {
    localStorage.setItem(LOCAL_WORKSPACES_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors silently
  }
}
