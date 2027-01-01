/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Columns2, Upload, X } from 'lucide-react';
import {
  ColorSchemeId,
  CursorStats,
  DialogMode,
  EditorSettings,
  EditorTab,
  EncodingType,
  EolType,
  FtpCredentials,
  FtpProfile,
  LanguageId,
  LocalWorkspace,
  MacroActionType,
  RecordedMacro,
  SearchMatch,
  SidebarTab,
  ToastMessage,
  WorkspaceNode,
} from './types/editor';
import { detectLanguageFromFile, extractFunctionSymbols, getLanguageMeta } from './utils/languages';
import { isSchemeDark } from './utils/themes';
import { useI18n } from './i18n/I18nContext';
import { getLocaleOption, LocaleId } from './i18n/types';
import {
  decodeBase64,
  detectEol,
  downloadTextFile,
  encodeBase64,
  exportAsHtmlFile,
  formatJsonText,
  joinLines,
  minifyJsonText,
  normalizeToLf,
  removeDuplicateLines,
  removeEmptyLines,
  sortLines,
  spacesToTabs,
  tabsToSpaces,
  toTitleCase,
  trimTrailingSpaces,
} from './utils/textTransforms';
import {
  loadSession,
  saveMacro,
  saveRecentNames,
  saveSettings,
  saveTabs,
} from './utils/storage';
import { downloadDebPackage } from './utils/debDownload';
import {
  ensureDirectoryPermission,
  LocalDirectoryHandle,
  LocalFileHandle,
  openDirectoryWithPicker,
  openFilesWithPicker,
  saveFileWithPicker,
  writeToFileHandle,
} from './utils/fileSystem';
import {
  baseName,
  buildTreeFromLocalWorkspace,
  buildWorkspaceFromFileList,
  joinRelPath,
  loadLocalWorkspaces,
  parentRelPath,
  saveLocalWorkspaces,
  scanDiskDirectory,
} from './utils/workspace';
import {
  ftpWrite,
  loadFtpProfiles,
  saveFtpProfiles,
} from './utils/ftpClient';
import { MenuBar } from './components/MenuBar';
import { Toolbar } from './components/Toolbar';
import { TabBar } from './components/TabBar';
import { Sidebar } from './components/Sidebar';
import { ActiveWorkspaceKind } from './components/WorkspacePanel';
import { CodeEditorPane, EditorPaneHandle } from './components/CodeEditorPane';
import { DocumentMap } from './components/DocumentMap';
import { FindOptions, FindReplaceModal } from './components/FindReplaceModal';
import { DiffView } from './components/DiffView';
import { StatusBar } from './components/StatusBar';
import { CodeTemplate } from './types/templates';
import {
  BUILTIN_TEMPLATES,
  loadCustomTemplates,
  saveCustomTemplates,
} from './utils/templates';
import { TemplateModal } from './components/TemplateModal';
import { smartMergeCssSnippet } from './utils/cssMerge';
import {
  AboutModal,
  ConfirmCloseModal,
  HashUuidModal,
  RenameTabModal,
  ShortcutsModal,
  StatsModal,
} from './components/UtilityModals';

function makeNewTab(index: number, partial?: Partial<EditorTab>, untitledPrefix = 'sem-titulo'): EditorTab {
  const id = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const content = partial?.content ?? '';
  return {
    id,
    name: partial?.name ?? `${untitledPrefix}-${index}.txt`,
    content,
    savedContent: partial?.savedContent ?? content,
    language: partial?.language ?? 'plaintext',
    eol: partial?.eol ?? 'LF',
    encoding: partial?.encoding ?? 'UTF-8',
    bookmarks: partial?.bookmarks ?? [],
    lastModified: Date.now(),
  };
}

function buildSearchRegex(query: string, opts: FindOptions): RegExp | null {
  try {
    const flags = opts.caseSensitive ? 'g' : 'gi';
    const body = opts.regexp ? query : query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wrapped = opts.wholeWord ? `\\b(?:${body})\\b` : body;
    return new RegExp(wrapped, flags);
  } catch {
    return null;
  }
}

export default function App() {
  const { t, fmt, setLocale } = useI18n();
  const initial = useMemo(() => loadSession(), []);
  const [tabs, setTabs] = useState<EditorTab[]>(initial.tabs);
  const [activeTabId, setActiveTabId] = useState<string>(initial.activeTabId);
  const [splitView, setSplitView] = useState(false);
  const [secondaryTabId, setSecondaryTabId] = useState<string | null>(null);
  const [focusedPane, setFocusedPane] = useState<'primary' | 'secondary'>('primary');
  const [settings, setSettings] = useState<EditorSettings>(initial.settings);
  const [focusMode, setFocusMode] = useState(false);

  const [dialog, setDialog] = useState<DialogMode>(null);
  const [dialogTabId, setDialogTabId] = useState<string | null>(null);
  const [findInitialQuery, setFindInitialQuery] = useState('');
  const [searchMatches, setSearchMatches] = useState<SearchMatch[]>([]);
  const [lastSearchQuery, setLastSearchQuery] = useState('');

  const [isRecordingMacro, setIsRecordingMacro] = useState(false);
  const [recordingBuffer, setRecordingBuffer] = useState<MacroActionType[]>([]);
  const [savedMacro, setSavedMacro] = useState<RecordedMacro | null>(initial.savedMacro);
  const [recentNames, setRecentNames] = useState<string[]>(initial.recentNames);

  // FTP / SFTP state (profiles metadata saved without passwords; credentials strictly in memory)
  const [ftpProfiles, setFtpProfiles] = useState<FtpProfile[]>(() => loadFtpProfiles());
  const [connectedFtpProfile, setConnectedFtpProfile] = useState<FtpProfile | null>(null);
  const [ftpCredentialsByProfile, setFtpCredentialsByProfile] = useState<
    Record<string, FtpCredentials>
  >({});

  // Workspace (directory) state: supports real disk folders and persistent local workspaces
  const [localWorkspaces, setLocalWorkspaces] = useState<LocalWorkspace[]>(() => loadLocalWorkspaces());
  const [activeWorkspace, setActiveWorkspace] = useState<{
    id: string;
    name: string;
    kind: ActiveWorkspaceKind;
  } | null>(null);
  const [workspaceTree, setWorkspaceTree] = useState<WorkspaceNode[]>([]);
  const [workspaceBusy, setWorkspaceBusy] = useState(false);

  // Dynamic code templates (built-in presets + user custom templates persisted in localStorage)
  const [customTemplates, setCustomTemplates] = useState<CodeTemplate[]>(() =>
    loadCustomTemplates()
  );
  const [templateModal, setTemplateModal] = useState<{
    mode: 'use' | 'create' | 'edit';
    template: CodeTemplate | null;
  } | null>(null);
  const allTemplates = useMemo(
    () => [...BUILTIN_TEMPLATES, ...customTemplates],
    [customTemplates]
  );

  useEffect(() => {
    saveCustomTemplates(customTemplates);
  }, [customTemplates]);

  const [cursorStats, setCursorStats] = useState<CursorStats>({
    line: 1,
    column: 1,
    selectionLength: 0,
    selectedLines: 0,
    totalLines: 1,
    totalChars: 0,
    totalWords: 0,
    overwriteMode: false,
  });

  const [scrollState, setScrollState] = useState({ fraction: 0, viewportFraction: 0.3 });
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const primaryEditorRef = useRef<EditorPaneHandle>(null);
  const secondaryEditorRef = useRef<EditorPaneHandle>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dirInputRef = useRef<HTMLInputElement>(null);
  const fileHandlesRef = useRef<Map<string, LocalFileHandle>>(new Map());
  const diskRootHandleRef = useRef<LocalDirectoryHandle | null>(null);
  const diskDirHandlesRef = useRef<Map<string, LocalDirectoryHandle>>(new Map());
  const diskFileHandlesRef = useRef<Map<string, LocalFileHandle>>(new Map());
  const readonlyFilesRef = useRef<Map<string, File>>(new Map());
  const untitledCounterRef = useRef(1);
  const toastIdRef = useRef(1);

  // When launched via the installed Linux .deb with file arguments, open them automatically
  useEffect(() => {
    const win = window as Window & {
      __NOTEPADLX_INITIAL_FILES__?: Array<{ name: string; path?: string; content: string }>;
    };
    const injected = win.__NOTEPADLX_INITIAL_FILES__;
    if (!Array.isArray(injected) || injected.length === 0) return;
    delete win.__NOTEPADLX_INITIAL_FILES__;

    const opened = injected.map((f) => {
      const eol = detectEol(f.content);
      const lf = normalizeToLf(f.content);
      const language = detectLanguageFromFile(f.name, lf);
      return makeNewTab(untitledCounterRef.current++, {
        name: f.name,
        filePath: f.path,
        content: lf,
        savedContent: lf,
        language,
        eol,
        encoding: 'UTF-8',
      });
    });

    setTabs((prev) => [...prev, ...opened]);
    setActiveTabId(opened[opened.length - 1].id);
  }, []);

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) ?? tabs[0],
    [tabs, activeTabId]
  );

  const secondaryTab = useMemo(() => {
    if (!splitView) return null;
    const found = tabs.find((t) => t.id === secondaryTabId);
    if (found) return found;
    return tabs.find((t) => t.id !== activeTab.id) ?? activeTab;
  }, [splitView, secondaryTabId, tabs, activeTab]);

  const activeEditorRef = focusedPane === 'secondary' && splitView ? secondaryEditorRef : primaryEditorRef;
  const effectiveTab = focusedPane === 'secondary' && secondaryTab ? secondaryTab : activeTab;

  const functions = useMemo(
    () => extractFunctionSymbols(activeTab.content, activeTab.language),
    [activeTab.content, activeTab.language]
  );

  const dirtyCount = useMemo(
    () => tabs.filter((t) => t.content !== t.savedContent).length,
    [tabs]
  );

  const notify = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'info') => {
      const id = toastIdRef.current++;
      setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 2600);
    },
    []
  );

  const handleSaveTemplate = useCallback(
    (tpl: CodeTemplate) => {
      setCustomTemplates((prev) => {
        const exists = prev.some((item) => item.id === tpl.id);
        if (exists) return prev.map((item) => (item.id === tpl.id ? tpl : item));
        return [tpl, ...prev];
      });
      setTemplateModal(null);
      notify(fmt(t.templates.savedToast, { name: tpl.name }), 'success');
    },
    [notify, fmt, t]
  );

  const handleDuplicateTemplate = useCallback(
    (tpl: CodeTemplate) => {
      const copy: CodeTemplate = {
        ...tpl,
        id: `tpl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: `${tpl.name} (${t.app.copySuffix})`,
        builtin: false,
        fields: tpl.fields.map((f) => ({ ...f, options: f.options ? [...f.options] : undefined })),
        updatedAt: Date.now(),
      };
      setCustomTemplates((prev) => [copy, ...prev]);
      setTemplateModal({ mode: 'edit', template: copy });
      notify(fmt(t.templates.duplicatedToast, { name: copy.name }), 'success');
    },
    [notify, fmt, t]
  );

  const handleDeleteTemplate = useCallback(
    (tpl: CodeTemplate) => {
      setCustomTemplates((prev) => prev.filter((item) => item.id !== tpl.id));
      notify(fmt(t.templates.deletedToast, { name: tpl.name }), 'info');
    },
    [notify, fmt, t]
  );

  const handleExportTemplates = useCallback(() => {
    const list = customTemplates.length > 0 ? customTemplates : BUILTIN_TEMPLATES;
    downloadTextFile('notepadlx-templates.json', JSON.stringify(list, null, 2), 'LF', 'UTF-8');
    notify(fmt(t.templates.exportedToast, { count: list.length }), 'success');
  }, [customTemplates, notify, fmt, t]);

  const handleImportTemplates = useCallback(
    async (file: File) => {
      try {
        const raw = await file.text();
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) {
          notify(t.templates.importError, 'error');
          return;
        }
        const valid: CodeTemplate[] = parsed
          .filter(
            (item) =>
              item &&
              typeof item.name === 'string' &&
              item.name.trim().length > 0 &&
              typeof item.body === 'string' &&
              Array.isArray(item.fields)
          )
          .map((item) => ({
            id: `tpl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: item.name.trim(),
            description: typeof item.description === 'string' ? item.description : '',
            language: typeof item.language === 'string' ? (item.language as LanguageId) : 'plaintext',
            suggestedFilename:
              typeof item.suggestedFilename === 'string' && item.suggestedFilename.trim()
                ? item.suggestedFilename
                : 'template.txt',
            body: item.body,
            fields: item.fields,
            builtin: false,
            updatedAt: Date.now(),
          }));

        if (valid.length === 0) {
          notify(t.templates.importError, 'error');
          return;
        }
        setCustomTemplates((prev) => [...valid, ...prev]);
        notify(fmt(t.templates.importedToast, { count: valid.length }), 'success');
      } catch {
        notify(t.templates.importError, 'error');
      }
    },
    [notify, fmt, t]
  );

  const handleCreateTabFromTemplate = useCallback(
    (filename: string, content: string, language: LanguageId, tplName: string) => {
      const normalized = normalizeToLf(content);
      const tab = makeNewTab(
        untitledCounterRef.current++,
        {
          name: filename,
          content: normalized,
          savedContent: '',
          language,
          eol: 'LF',
          encoding: 'UTF-8',
        },
        t.app.untitledPrefix
      );
      setTabs((prev) => [...prev, tab]);
      setActiveTabId(tab.id);
      setFocusedPane('primary');
      setTemplateModal(null);
      notify(fmt(t.templates.createdFromTemplate, { name: tplName }), 'success');
    },
    [notify, fmt, t]
  );

  const handleInsertTemplateIntoTab = useCallback(
    (content: string) => {
      const normalized = normalizeToLf(content);
      const isCssTarget =
        effectiveTab.language === 'css' ||
        /\.css$/i.test(effectiveTab.name) ||
        /:root\s*\{/.test(effectiveTab.content);

      if (isCssTarget) {
        const result = smartMergeCssSnippet(effectiveTab.content, normalized);
        if (result.merged) {
          setTabs((prev) =>
            prev.map((tab) =>
              tab.id === effectiveTab.id
                ? { ...tab, content: result.content, lastModified: Date.now() }
                : tab
            )
          );
          setTemplateModal(null);
          notify('Variáveis mescladas no :root existente (sem duplicar).', 'success');
          return;
        }
      }

      activeEditorRef.current?.insertText(normalized);
      setTemplateModal(null);
      notify(t.templates.insertedFromTemplate, 'success');
    },
    [effectiveTab.id, effectiveTab.language, effectiveTab.name, effectiveTab.content, activeEditorRef, notify, t]
  );

  // Sync dark/light class on <html>
  useEffect(() => {
    const dark = isSchemeDark(settings.colorScheme);
    document.documentElement.classList.toggle('dark', dark);
  }, [settings.colorScheme]);

  // Persist session to localStorage (debounced)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveTabs(tabs, activeTabId);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [tabs, activeTabId]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveMacro(savedMacro);
  }, [savedMacro]);

  useEffect(() => {
    saveRecentNames(recentNames);
  }, [recentNames]);

  useEffect(() => {
    saveLocalWorkspaces(localWorkspaces);
  }, [localWorkspaces]);

  useEffect(() => {
    const el = dirInputRef.current;
    if (el) {
      el.setAttribute('webkitdirectory', '');
      el.setAttribute('directory', '');
    }
  }, []);

  const updateTab = useCallback((id: string, patch: Partial<EditorTab>) => {
    setTabs((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...patch, lastModified: Date.now() } : t))
    );
  }, []);

  const handleChangeContent = useCallback((tabId: string, content: string) => {
    setTabs((prev) =>
      prev.map((t) => (t.id === tabId ? { ...t, content, lastModified: Date.now() } : t))
    );
  }, []);

  const handleToggleBookmarkLine = useCallback((tabId: string, line: number) => {
    if (!Number.isInteger(line) || line < 1) return;
    setTabs((prev) =>
      prev.map((tab) => {
        if (tab.id !== tabId) return tab;
        const current = Array.isArray(tab.bookmarks)
          ? tab.bookmarks.filter((l) => typeof l === 'number' && Number.isInteger(l) && l >= 1)
          : [];
        const exists = current.includes(line);
        const next = exists
          ? current.filter((l) => l !== line)
          : [...current, line].sort((a, b) => a - b);
        return { ...tab, bookmarks: next };
      })
    );
  }, []);

  const handleNewTab = useCallback(() => {
    const tab = makeNewTab(untitledCounterRef.current++, undefined, t.app.untitledPrefix);
    setTabs((prev) => [...prev, tab]);
    setActiveTabId(tab.id);
    setFocusedPane('primary');
    notify(fmt(t.app.newTabCreated, { name: tab.name }), 'info');
  }, [notify, t, fmt]);

  const handleFilesList = useCallback(
    async (fileList: FileList | File[], handles?: Array<LocalFileHandle | undefined>) => {
      const files = Array.from(fileList);
      if (files.length === 0) return;

      const created: EditorTab[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        try {
          const raw = await file.text();
          const eol = detectEol(raw);
          const lf = normalizeToLf(raw);
          const lang = detectLanguageFromFile(file.name, lf);
          const tab = makeNewTab(untitledCounterRef.current++, {
            name: file.name,
            content: lf,
            savedContent: lf,
            language: lang,
            eol,
            encoding: 'UTF-8',
          });
          const handle = handles?.[i];
          if (handle) {
            fileHandlesRef.current.set(tab.id, handle);
          }
          created.push(tab);
        } catch {
          notify(fmt(t.app.cannotReadFile, { name: file.name }), 'error');
        }
      }

      if (created.length > 0) {
        setTabs((prev) => [...prev, ...created]);
        setActiveTabId(created[created.length - 1].id);
        setRecentNames((prev) => {
          const names = [...created.map((c) => c.name), ...prev];
          return Array.from(new Set(names)).slice(0, 12);
        });
        notify(
          created.length === 1
            ? fmt(t.app.openedOneFile, { name: created[0].name })
            : fmt(t.app.openedManyFiles, { count: created.length }),
          'success'
        );
      }
    },
    [notify, t, fmt]
  );

  const handleOpenFiles = useCallback(async () => {
    const result = await openFilesWithPicker();
    if (result.status === 'cancelled') return;
    if (result.status === 'unsupported') {
      fileInputRef.current?.click();
      return;
    }
    await handleFilesList(
      result.entries.map((e) => e.file),
      result.entries.map((e) => e.handle)
    );
  }, [handleFilesList]);

  const handleSaveFtpProfiles = useCallback((next: FtpProfile[]) => {
    setFtpProfiles(next);
    saveFtpProfiles(next);
  }, []);

  const handleFtpConnect = useCallback((profile: FtpProfile, creds: FtpCredentials) => {
    setConnectedFtpProfile(profile);
    setFtpCredentialsByProfile((prev) => ({ ...prev, [profile.id]: creds }));
  }, []);

  const handleFtpDisconnect = useCallback(() => {
    setConnectedFtpProfile(null);
  }, []);

  const refreshDiskWorkspace = useCallback(async (overrideRoot?: LocalDirectoryHandle) => {
    const root = overrideRoot ?? diskRootHandleRef.current;
    if (!root) return;
    setWorkspaceBusy(true);
    try {
      const scanned = await scanDiskDirectory(root);
      diskRootHandleRef.current = root;
      diskDirHandlesRef.current = scanned.dirHandles;
      diskFileHandlesRef.current = scanned.fileHandles;
      setWorkspaceTree(scanned.tree);
    } catch {
      notify(t.workspace.operationFailed, 'error');
    } finally {
      setWorkspaceBusy(false);
    }
  }, [notify, t.workspace.operationFailed]);

  const handleOpenWorkspace = useCallback(async () => {
    const result = await openDirectoryWithPicker('readwrite');
    if (result.status === 'cancelled') return;
    if (result.status === 'unsupported') {
      dirInputRef.current?.click();
      return;
    }
    if (result.status === 'error') {
      notify(result.message || t.workspace.operationFailed, 'error');
      return;
    }
    readonlyFilesRef.current.clear();
    const id = `disk-${Date.now()}`;
    setActiveWorkspace({ id, name: result.name, kind: 'disk' });
    setSettings((s) => ({ ...s, showSidebar: true, sidebarTab: 'workspace' }));
    await refreshDiskWorkspace(result.handle);
    notify(fmt(t.workspace.openedDisk, { name: result.name }), 'success');
  }, [refreshDiskWorkspace, notify, fmt, t]);

  const handleDirInputFallback = useCallback(
    async (fileList: FileList) => {
      if (fileList.length === 0) return;
      setWorkspaceBusy(true);
      try {
        const { workspace, rawFiles } = await buildWorkspaceFromFileList(fileList);
        diskRootHandleRef.current = null;
        diskDirHandlesRef.current.clear();
        diskFileHandlesRef.current.clear();
        readonlyFilesRef.current = rawFiles;
        setActiveWorkspace({ id: workspace.id, name: workspace.name, kind: 'readonly' });
        setWorkspaceTree(buildTreeFromLocalWorkspace(workspace));
        setSettings((s) => ({ ...s, showSidebar: true, sidebarTab: 'workspace' }));
        notify(fmt(t.workspace.openedDisk, { name: workspace.name }), 'success');
      } finally {
        setWorkspaceBusy(false);
      }
    },
    [notify, fmt, t]
  );

  const handleOpenLocalWorkspace = useCallback(
    (id: string) => {
      const found = localWorkspaces.find((ws) => ws.id === id);
      if (!found) return;
      diskRootHandleRef.current = null;
      diskDirHandlesRef.current.clear();
      diskFileHandlesRef.current.clear();
      readonlyFilesRef.current.clear();
      setActiveWorkspace({ id: found.id, name: found.name, kind: 'local' });
      setWorkspaceTree(buildTreeFromLocalWorkspace(found));
      setSettings((s) => ({ ...s, showSidebar: true, sidebarTab: 'workspace' }));
      notify(fmt(t.workspace.openedLocal, { name: found.name }), 'info');
    },
    [localWorkspaces, notify, fmt, t]
  );

  const handleDeleteLocalWorkspace = useCallback(
    (id: string) => {
      setLocalWorkspaces((prev) => prev.filter((ws) => ws.id !== id));
      if (activeWorkspace?.id === id) {
        setActiveWorkspace(null);
        setWorkspaceTree([]);
      }
    },
    [activeWorkspace]
  );

  const handleCloseWorkspace = useCallback(() => {
    diskRootHandleRef.current = null;
    diskDirHandlesRef.current.clear();
    diskFileHandlesRef.current.clear();
    readonlyFilesRef.current.clear();
    setActiveWorkspace(null);
    setWorkspaceTree([]);
    notify(t.workspace.closedToast, 'info');
  }, [notify, t.workspace.closedToast]);

  const updateLocalWorkspaceById = useCallback(
    (wsId: string, updater: (ws: LocalWorkspace) => LocalWorkspace) => {
      setLocalWorkspaces((prev) =>
        prev.map((ws) => {
          if (ws.id !== wsId) return ws;
          const next = updater(ws);
          if (activeWorkspace?.id === wsId && activeWorkspace.kind === 'local') {
            setWorkspaceTree(buildTreeFromLocalWorkspace(next));
          }
          return next;
        })
      );
    },
    [activeWorkspace]
  );

  const handleOpenWorkspaceFile = useCallback(
    async (relPath: string) => {
      if (!activeWorkspace) return;
      const existing = tabs.find(
        (tab) => tab.workspace?.workspaceId === activeWorkspace.id && tab.workspace.path === relPath
      );
      if (existing) {
        setActiveTabId(existing.id);
        setFocusedPane('primary');
        return;
      }

      const fileName = baseName(relPath);
      try {
        let raw = '';
        let fileHandle: LocalFileHandle | undefined;

        if (activeWorkspace.kind === 'disk') {
          const handle = diskFileHandlesRef.current.get(relPath);
          if (!handle) {
            notify(t.workspace.operationFailed, 'error');
            return;
          }
          const file = await handle.getFile();
          raw = await file.text();
          fileHandle = handle;
        } else if (activeWorkspace.kind === 'local') {
          const ws = localWorkspaces.find((w) => w.id === activeWorkspace.id);
          if (!ws || !(relPath in ws.files)) return;
          raw = ws.files[relPath];
        } else {
          const file = readonlyFilesRef.current.get(relPath);
          if (!file) return;
          raw = await file.text();
        }

        const eol = detectEol(raw);
        const lf = normalizeToLf(raw);
        const language = detectLanguageFromFile(fileName, lf);
        const tab = makeNewTab(untitledCounterRef.current++, {
          name: fileName,
          content: lf,
          savedContent: lf,
          language,
          eol,
          encoding: 'UTF-8',
        });
        tab.workspace = {
          workspaceId: activeWorkspace.id,
          workspaceKind: activeWorkspace.kind,
          path: relPath,
        };
        if (fileHandle) {
          fileHandlesRef.current.set(tab.id, fileHandle);
        }
        setTabs((prev) => [...prev, tab]);
        setActiveTabId(tab.id);
        setFocusedPane('primary');
        setRecentNames((prev) => Array.from(new Set([fileName, ...prev])).slice(0, 12));
      } catch {
        notify(fmt(t.app.cannotReadFile, { name: fileName }), 'error');
      }
    },
    [activeWorkspace, tabs, localWorkspaces, notify, fmt, t]
  );

  const handleWorkspaceCreateFile = useCallback(
    async (parentDir: string, name: string) => {
      if (!activeWorkspace || activeWorkspace.kind === 'readonly') return;
      const relPath = joinRelPath(parentDir, name);

      if (activeWorkspace.kind === 'local') {
        const ws = localWorkspaces.find((w) => w.id === activeWorkspace.id);
        if (!ws) return;
        if (relPath in ws.files || ws.folders.includes(relPath)) {
          notify(t.workspace.alreadyExists, 'warning');
          return;
        }
        updateLocalWorkspaceById(ws.id, (curr) => ({
          ...curr,
          files: { ...curr.files, [relPath]: '' },
          updatedAt: Date.now(),
        }));
        const tab = makeNewTab(untitledCounterRef.current++, {
          name,
          content: '',
          savedContent: '',
          language: detectLanguageFromFile(name, ''),
          eol: 'LF',
          encoding: 'UTF-8',
        });
        tab.workspace = { workspaceId: ws.id, workspaceKind: 'local', path: relPath };
        setTabs((prev) => [...prev, tab]);
        setActiveTabId(tab.id);
        notify(fmt(t.workspace.fileCreated, { name }), 'success');
        return;
      }

      const dirHandle = diskDirHandlesRef.current.get(parentDir);
      if (!dirHandle) return;
      try {
        const granted = await ensureDirectoryPermission(dirHandle, 'readwrite');
        if (!granted) return;
        const fileHandle = await dirHandle.getFileHandle(name, { create: true });
        await refreshDiskWorkspace();
        const tab = makeNewTab(untitledCounterRef.current++, {
          name,
          content: '',
          savedContent: '',
          language: detectLanguageFromFile(name, ''),
          eol: 'LF',
          encoding: 'UTF-8',
        });
        tab.workspace = { workspaceId: activeWorkspace.id, workspaceKind: 'disk', path: relPath };
        fileHandlesRef.current.set(tab.id, fileHandle);
        setTabs((prev) => [...prev, tab]);
        setActiveTabId(tab.id);
        notify(fmt(t.workspace.fileCreated, { name }), 'success');
      } catch {
        notify(t.workspace.operationFailed, 'error');
      }
    },
    [activeWorkspace, localWorkspaces, updateLocalWorkspaceById, refreshDiskWorkspace, notify, fmt, t]
  );

  const handleWorkspaceCreateFolder = useCallback(
    async (parentDir: string, name: string) => {
      if (!activeWorkspace || activeWorkspace.kind === 'readonly') return;
      const relPath = joinRelPath(parentDir, name);

      if (activeWorkspace.kind === 'local') {
        const ws = localWorkspaces.find((w) => w.id === activeWorkspace.id);
        if (!ws) return;
        if (ws.folders.includes(relPath) || relPath in ws.files) {
          notify(t.workspace.alreadyExists, 'warning');
          return;
        }
        updateLocalWorkspaceById(ws.id, (curr) => ({
          ...curr,
          folders: [...curr.folders, relPath],
          updatedAt: Date.now(),
        }));
        notify(fmt(t.workspace.folderCreated, { name }), 'success');
        return;
      }

      const dirHandle = diskDirHandlesRef.current.get(parentDir);
      if (!dirHandle) return;
      try {
        const granted = await ensureDirectoryPermission(dirHandle, 'readwrite');
        if (!granted) return;
        await dirHandle.getDirectoryHandle(name, { create: true });
        await refreshDiskWorkspace();
        notify(fmt(t.workspace.folderCreated, { name }), 'success');
      } catch {
        notify(t.workspace.operationFailed, 'error');
      }
    },
    [activeWorkspace, localWorkspaces, updateLocalWorkspaceById, refreshDiskWorkspace, notify, fmt, t]
  );

  const handleWorkspaceRenameEntry = useCallback(
    async (node: WorkspaceNode, newName: string) => {
      if (!activeWorkspace || activeWorkspace.kind === 'readonly') return;
      if (newName === node.name) return;
      const parent = parentRelPath(node.path);
      const nextPath = joinRelPath(parent, newName);

      if (activeWorkspace.kind === 'local') {
        const ws = localWorkspaces.find((w) => w.id === activeWorkspace.id);
        if (!ws) return;
        if (nextPath in ws.files || ws.folders.includes(nextPath)) {
          notify(t.workspace.alreadyExists, 'warning');
          return;
        }
        updateLocalWorkspaceById(ws.id, (curr) => {
          const nextFiles: Record<string, string> = {};
          for (const [k, v] of Object.entries(curr.files)) {
            if (node.kind === 'file' && k === node.path) {
              nextFiles[nextPath] = v;
            } else if (node.kind === 'dir' && k.startsWith(`${node.path}/`)) {
              nextFiles[`${nextPath}${k.slice(node.path.length)}`] = v;
            } else {
              nextFiles[k] = v;
            }
          }
          const nextFolders = curr.folders.map((f) => {
            if (node.kind === 'dir' && f === node.path) return nextPath;
            if (node.kind === 'dir' && f.startsWith(`${node.path}/`)) {
              return `${nextPath}${f.slice(node.path.length)}`;
            }
            return f;
          });
          return { ...curr, files: nextFiles, folders: nextFolders, updatedAt: Date.now() };
        });
        setTabs((prev) =>
          prev.map((tab) => {
            if (tab.workspace?.workspaceId !== activeWorkspace.id) return tab;
            if (node.kind === 'file' && tab.workspace.path === node.path) {
              return {
                ...tab,
                name: newName,
                language: detectLanguageFromFile(newName, tab.content),
                workspace: { ...tab.workspace, path: nextPath },
              };
            }
            if (node.kind === 'dir' && tab.workspace.path.startsWith(`${node.path}/`)) {
              return {
                ...tab,
                workspace: {
                  ...tab.workspace,
                  path: `${nextPath}${tab.workspace.path.slice(node.path.length)}`,
                },
              };
            }
            return tab;
          })
        );
        notify(fmt(t.workspace.renamedTo, { name: newName }), 'success');
        return;
      }

      const parentHandle = diskDirHandlesRef.current.get(parent);
      if (!parentHandle) return;
      try {
        const granted = await ensureDirectoryPermission(parentHandle, 'readwrite');
        if (!granted) return;

        const copyDirRecursive = async (src: LocalDirectoryHandle, dst: LocalDirectoryHandle) => {
          for await (const [entryName, entryHandle] of src.entries()) {
            if (entryHandle.kind === 'directory') {
              const childDst = await dst.getDirectoryHandle(entryName, { create: true });
              await copyDirRecursive(entryHandle, childDst);
            } else {
              const file = await entryHandle.getFile();
              const target = await dst.getFileHandle(entryName, { create: true });
              const writable = await target.createWritable();
              await writable.write(new Uint8Array(await file.arrayBuffer()));
              await writable.close();
            }
          }
        };

        if (node.kind === 'file') {
          const oldFile = diskFileHandlesRef.current.get(node.path);
          if (!oldFile) return;
          const file = await oldFile.getFile();
          const newHandle = await parentHandle.getFileHandle(newName, { create: true });
          const writable = await newHandle.createWritable();
          await writable.write(new Uint8Array(await file.arrayBuffer()));
          await writable.close();
          await parentHandle.removeEntry(node.name);
        } else {
          const oldDir = diskDirHandlesRef.current.get(node.path);
          if (!oldDir) return;
          const newDir = await parentHandle.getDirectoryHandle(newName, { create: true });
          await copyDirRecursive(oldDir, newDir);
          await parentHandle.removeEntry(node.name, { recursive: true });
        }

        const root = diskRootHandleRef.current;
        if (root) {
          const scanned = await scanDiskDirectory(root);
          diskDirHandlesRef.current = scanned.dirHandles;
          diskFileHandlesRef.current = scanned.fileHandles;
          setWorkspaceTree(scanned.tree);
          setTabs((prev) =>
            prev.map((tab) => {
              if (tab.workspace?.workspaceId !== activeWorkspace.id) return tab;
              if (node.kind === 'file' && tab.workspace.path === node.path) {
                const nextHandle = scanned.fileHandles.get(nextPath);
                if (nextHandle) fileHandlesRef.current.set(tab.id, nextHandle);
                return {
                  ...tab,
                  name: newName,
                  language: detectLanguageFromFile(newName, tab.content),
                  workspace: { ...tab.workspace, path: nextPath },
                };
              }
              if (node.kind === 'dir' && tab.workspace.path.startsWith(`${node.path}/`)) {
                const relocated = `${nextPath}${tab.workspace.path.slice(node.path.length)}`;
                const nextHandle = scanned.fileHandles.get(relocated);
                if (nextHandle) fileHandlesRef.current.set(tab.id, nextHandle);
                return { ...tab, workspace: { ...tab.workspace, path: relocated } };
              }
              return tab;
            })
          );
        }
        notify(fmt(t.workspace.renamedTo, { name: newName }), 'success');
      } catch {
        notify(t.workspace.operationFailed, 'error');
      }
    },
    [activeWorkspace, localWorkspaces, updateLocalWorkspaceById, notify, fmt, t]
  );

  const handleWorkspaceDeleteEntry = useCallback(
    async (node: WorkspaceNode) => {
      if (!activeWorkspace || activeWorkspace.kind === 'readonly') return;
      if (activeWorkspace.kind === 'local') {
        updateLocalWorkspaceById(activeWorkspace.id, (curr) => {
          const nextFiles: Record<string, string> = {};
          for (const [k, v] of Object.entries(curr.files)) {
            if (node.kind === 'file' && k === node.path) continue;
            if (node.kind === 'dir' && k.startsWith(`${node.path}/`)) continue;
            nextFiles[k] = v;
          }
          const nextFolders = curr.folders.filter((f) =>
            node.kind === 'dir' ? f !== node.path && !f.startsWith(`${node.path}/`) : true
          );
          return { ...curr, files: nextFiles, folders: nextFolders, updatedAt: Date.now() };
        });
        notify(fmt(t.workspace.deletedItem, { name: node.name }), 'info');
        return;
      }

      const parent = parentRelPath(node.path);
      const parentHandle = diskDirHandlesRef.current.get(parent);
      if (!parentHandle) return;
      try {
        const granted = await ensureDirectoryPermission(parentHandle, 'readwrite');
        if (!granted) return;
        await parentHandle.removeEntry(node.name, { recursive: node.kind === 'dir' });
        await refreshDiskWorkspace();
        notify(fmt(t.workspace.deletedItem, { name: node.name }), 'info');
      } catch {
        notify(t.workspace.operationFailed, 'error');
      }
    },
    [activeWorkspace, updateLocalWorkspaceById, refreshDiskWorkspace, notify, fmt, t]
  );

  const handleOpenRemoteFile = useCallback(
    (profile: FtpProfile, remotePath: string, rawContent: string) => {
      const existing = tabs.find(
        (t) => t.remote?.profileId === profile.id && t.remote?.remotePath === remotePath
      );
      if (existing) {
        setActiveTabId(existing.id);
        setFocusedPane('primary');
        notify(fmt(t.app.alreadyOpen, { name: existing.name }), 'info');
        return;
      }
      const fileName = remotePath.split('/').pop() || 'remoto.txt';
      const eol = detectEol(rawContent);
      const lf = normalizeToLf(rawContent);
      const language = detectLanguageFromFile(fileName, lf);
      const tab = makeNewTab(untitledCounterRef.current++, {
        name: fileName,
        content: lf,
        savedContent: lf,
        language,
        eol,
        encoding: 'UTF-8',
      });
      tab.remote = {
        profileId: profile.id,
        profileName: profile.name,
        protocol: profile.protocol,
        host: profile.host,
        port: profile.port,
        username: profile.username,
        remotePath,
      };
      setTabs((prev) => [...prev, tab]);
      setActiveTabId(tab.id);
      setFocusedPane('primary');
      notify(fmt(t.app.openedRemote, { protocol: profile.protocol.toUpperCase(), path: remotePath }), 'success');
    },
    [tabs, notify, t, fmt]
  );

  const resolveWorkspaceStartIn = useCallback(
    (tab: EditorTab): LocalDirectoryHandle | undefined => {
      if (activeWorkspace?.kind !== 'disk') return undefined;
      if (tab.workspace?.workspaceId === activeWorkspace.id) {
        const subDir = diskDirHandlesRef.current.get(parentRelPath(tab.workspace.path));
        if (subDir) return subDir;
      }
      return diskRootHandleRef.current ?? undefined;
    },
    [activeWorkspace]
  );

  const saveTabAs = useCallback(
    async (tab: EditorTab): Promise<boolean> => {
      const startIn = resolveWorkspaceStartIn(tab);
      const result = await saveFileWithPicker(
        tab.name,
        tab.content,
        tab.eol,
        tab.encoding,
        startIn
      );
      if (result.status === 'cancelled') return false;
      if (result.status === 'error') {
        notify(fmt(t.app.saveError, { name: tab.name }), 'error');
        return false;
      }
      if (result.status === 'unsupported') {
        downloadTextFile(tab.name, tab.content, tab.eol, tab.encoding);
        if (!tab.remote) {
          updateTab(tab.id, { savedContent: tab.content });
        }
        notify(fmt(t.app.savedFile, { name: tab.name }), 'success');
        return true;
      }

      if (!tab.remote) {
        fileHandlesRef.current.set(tab.id, result.handle);
        const lang = detectLanguageFromFile(result.name, tab.content);
        updateTab(tab.id, {
          name: result.name,
          language: lang,
          savedContent: tab.content,
        });
      }
      if (activeWorkspace?.kind === 'disk') {
        void refreshDiskWorkspace();
      }
      setRecentNames((prev) => Array.from(new Set([result.name, ...prev])).slice(0, 12));
      notify(fmt(t.app.savedToDisk, { name: result.name }), 'success');
      return true;
    },
    [activeWorkspace, refreshDiskWorkspace, resolveWorkspaceStartIn, notify, updateTab, t, fmt]
  );

  const saveTab = useCallback(
    async (tab: EditorTab): Promise<boolean> => {
      if (tab.remote) {
        const creds = ftpCredentialsByProfile[tab.remote.profileId];
        if (!creds) {
          setSettings((s) => ({ ...s, showSidebar: true, sidebarTab: 'ftp' }));
          notify(fmt(t.app.reconnectFtp, { name: tab.remote.profileName }), 'warning');
          return false;
        }
        const profile: FtpProfile = {
          id: tab.remote.profileId,
          name: tab.remote.profileName,
          protocol: tab.remote.protocol,
          host: tab.remote.host,
          port: tab.remote.port,
          username: tab.remote.username,
          initialPath: '/',
        };
        try {
          await ftpWrite(profile, creds, tab.remote.remotePath, tab.content);
          updateTab(tab.id, { savedContent: tab.content });
          notify(
            fmt(t.app.uploadedRemote, { protocol: tab.remote.protocol.toUpperCase(), path: tab.remote.remotePath }),
            'success'
          );
          return true;
        } catch (err) {
          notify(err instanceof Error ? err.message : t.app.uploadError, 'error');
          return false;
        }
      }

      if (tab.workspace?.workspaceKind === 'local') {
        const wsRef = tab.workspace;
        updateLocalWorkspaceById(wsRef.workspaceId, (curr) => ({
          ...curr,
          files: { ...curr.files, [wsRef.path]: tab.content },
          updatedAt: Date.now(),
        }));
        updateTab(tab.id, { savedContent: tab.content });
        notify(fmt(t.workspace.savedInWorkspace, { name: tab.name }), 'success');
        return true;
      }

      const existingHandle = fileHandlesRef.current.get(tab.id);
      if (existingHandle) {
        try {
          const granted = await writeToFileHandle(existingHandle, tab.content, tab.eol, tab.encoding);
          if (granted) {
            updateTab(tab.id, { savedContent: tab.content });
            notify(fmt(t.app.savedToDisk, { name: existingHandle.name }), 'success');
            return true;
          }
        } catch {
          // Handle invalidated or removed — fall through to save picker
          fileHandlesRef.current.delete(tab.id);
        }
      }

      const startIn = resolveWorkspaceStartIn(tab);
      const picked = await saveFileWithPicker(
        tab.name,
        tab.content,
        tab.eol,
        tab.encoding,
        startIn
      );
      if (picked.status === 'cancelled') return false;
      if (picked.status === 'saved') {
        fileHandlesRef.current.set(tab.id, picked.handle);
        const lang = detectLanguageFromFile(picked.name, tab.content);
        updateTab(tab.id, {
          name: picked.name,
          language: lang,
          savedContent: tab.content,
        });
        if (activeWorkspace?.kind === 'disk') {
          void refreshDiskWorkspace();
        }
        setRecentNames((prev) => Array.from(new Set([picked.name, ...prev])).slice(0, 12));
        notify(fmt(t.app.savedToDisk, { name: picked.name }), 'success');
        return true;
      }
      if (picked.status === 'error') {
        notify(fmt(t.app.saveError, { name: tab.name }), 'error');
        return false;
      }

      downloadTextFile(tab.name, tab.content, tab.eol, tab.encoding);
      updateTab(tab.id, { savedContent: tab.content });
      notify(fmt(t.app.savedFile, { name: tab.name }), 'success');
      return true;
    },
    [
      ftpCredentialsByProfile,
      activeWorkspace,
      refreshDiskWorkspace,
      resolveWorkspaceStartIn,
      updateLocalWorkspaceById,
      notify,
      updateTab,
      t,
      fmt,
    ]
  );

  const handleSaveAll = useCallback(async () => {
    const dirty = tabs.filter((tab) => tab.content !== tab.savedContent);
    if (dirty.length === 0) {
      notify(t.app.allAlreadySaved, 'info');
      return;
    }
    let savedCount = 0;
    for (const tab of dirty) {
      const ok = await saveTab(tab);
      if (ok) savedCount++;
    }
    if (savedCount > 1) {
      notify(
        fmt(savedCount === 1 ? t.app.savedCountOne : t.app.savedCountMany, { count: savedCount }),
        'success'
      );
    }
  }, [tabs, saveTab, notify, t, fmt]);

  const forceCloseTab = useCallback(
    (id: string) => {
      fileHandlesRef.current.delete(id);
      setTabs((prev) => {
        if (prev.length === 1) {
          const fresh = makeNewTab(untitledCounterRef.current++, undefined, t.app.untitledPrefix);
          setActiveTabId(fresh.id);
          return [fresh];
        }
        const idx = prev.findIndex((t) => t.id === id);
        const next = prev.filter((t) => t.id !== id);
        if (activeTabId === id) {
          const nextTab = next[Math.min(idx, next.length - 1)];
          setActiveTabId(nextTab.id);
        }
        if (secondaryTabId === id) {
          setSecondaryTabId(next[0]?.id ?? null);
        }
        return next;
      });
    },
    [activeTabId, secondaryTabId, t.app.untitledPrefix]
  );

  const requestCloseTab = useCallback(
    (id: string) => {
      const target = tabs.find((t) => t.id === id);
      if (!target) return;
      if (target.content !== target.savedContent) {
        setDialogTabId(id);
        setDialog('confirmClose');
      } else {
        forceCloseTab(id);
      }
    },
    [tabs, forceCloseTab]
  );

  const handleCloseOthers = useCallback(
    (keepId: string) => {
      setTabs((prev) => prev.filter((t) => t.id === keepId));
      setActiveTabId(keepId);
      setSplitView(false);
    },
    []
  );

  const handleCloseRight = useCallback(
    (id: string) => {
      setTabs((prev) => {
        const idx = prev.findIndex((t) => t.id === id);
        if (idx === -1) return prev;
        const next = prev.slice(0, idx + 1);
        if (!next.some((t) => t.id === activeTabId)) {
          setActiveTabId(next[next.length - 1].id);
        }
        return next;
      });
    },
    [activeTabId]
  );

  const handleCloseAll = useCallback(() => {
    fileHandlesRef.current.clear();
    const fresh = makeNewTab(untitledCounterRef.current++, undefined, t.app.untitledPrefix);
    setTabs([fresh]);
    setActiveTabId(fresh.id);
    setSplitView(false);
    notify(t.app.closedAllTabs, 'info');
  }, [notify, t]);

  const handleDuplicateTab = useCallback(
    (id: string) => {
      const src = tabs.find((tab) => tab.id === id);
      if (!src) return;
      const dot = src.name.lastIndexOf('.');
      const nextName =
        dot > 0
          ? `${src.name.slice(0, dot)}-${t.app.copySuffix}${src.name.slice(dot)}`
          : `${src.name}-${t.app.copySuffix}`;
      const copy = makeNewTab(untitledCounterRef.current++, {
        name: nextName,
        content: src.content,
        savedContent: src.content,
        language: src.language,
        eol: src.eol,
        encoding: src.encoding,
        bookmarks: [...src.bookmarks],
      });
      setTabs((prev) => [...prev, copy]);
      setActiveTabId(copy.id);
      notify(fmt(t.app.duplicatedTab, { name: nextName }), 'success');
    },
    [tabs, notify, t, fmt]
  );

  const handleReorderTabs = useCallback((fromId: string, toId: string) => {
    setTabs((prev) => {
      const fromIdx = prev.findIndex((t) => t.id === fromId);
      const toIdx = prev.findIndex((t) => t.id === toId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  }, []);

  // Macro-aware text transform runner
  const runMacroAction = useCallback(
    (action: MacroActionType, fromPlayback = false) => {
      if (!fromPlayback && isRecordingMacro) {
        setRecordingBuffer((prev) => [...prev, action]);
      }
      const editor = activeEditorRef.current;
      switch (action) {
        case 'trimTrailing':
          editor?.applyTransform(trimTrailingSpaces);
          break;
        case 'removeEmptyLines':
          editor?.applyTransform(removeEmptyLines);
          break;
        case 'removeDuplicateLines':
          editor?.applyTransform(removeDuplicateLines);
          break;
        case 'sortAsc':
          editor?.applyTransform((t) => sortLines(t, 'asc'));
          break;
        case 'sortDesc':
          editor?.applyTransform((t) => sortLines(t, 'desc'));
          break;
        case 'toUpper':
          editor?.applyTransform((t) => t.toUpperCase());
          break;
        case 'toLower':
          editor?.applyTransform((t) => t.toLowerCase());
          break;
        case 'toTitle':
          editor?.applyTransform(toTitleCase);
          break;
        case 'tabsToSpaces':
          editor?.applyTransform((t) => tabsToSpaces(t, settings.tabSize));
          break;
        case 'spacesToTabs':
          editor?.applyTransform((t) => spacesToTabs(t, settings.tabSize));
          break;
        case 'joinLines':
          editor?.applyTransform(joinLines);
          break;
        case 'duplicateLine':
          editor?.duplicateLine();
          break;
        case 'deleteLine':
          editor?.deleteLine();
          break;
        case 'toggleComment':
          editor?.toggleComment();
          break;
        case 'formatJson': {
          const target = effectiveTab;
          const res = formatJsonText(target.content, settings.tabSize);
          if (res.ok) {
            updateTab(target.id, { content: res.value, language: 'json' });
            if (!fromPlayback) notify(t.app.jsonFormatted, 'success');
          } else {
            notify(fmt(t.app.jsonFormatError, { error: res.error }), 'error');
          }
          break;
        }
        case 'minifyJson': {
          const target = effectiveTab;
          const res = minifyJsonText(target.content);
          if (res.ok) {
            updateTab(target.id, { content: res.value, language: 'json' });
            if (!fromPlayback) notify(t.app.jsonMinified, 'success');
          } else {
            notify(fmt(t.app.jsonMinifyError, { error: res.error }), 'error');
          }
          break;
        }
        case 'convertEolLF':
          updateTab(effectiveTab.id, { eol: 'LF' });
          break;
        case 'convertEolCRLF':
          updateTab(effectiveTab.id, { eol: 'CRLF' });
          break;
      }
    },
    [activeEditorRef, effectiveTab, isRecordingMacro, notify, settings.tabSize, updateTab, t, fmt]
  );

  const toggleMacroRecord = useCallback(() => {
    if (!isRecordingMacro) {
      setRecordingBuffer([]);
      setIsRecordingMacro(true);
      notify(t.app.macroStarted, 'info');
    } else {
      setIsRecordingMacro(false);
      if (recordingBuffer.length > 0) {
        setSavedMacro({
          name: fmt(t.app.macroName, { count: recordingBuffer.length }),
          actions: recordingBuffer,
          createdAt: Date.now(),
        });
        notify(fmt(t.app.macroSaved, { count: recordingBuffer.length }), 'success');
      } else {
        notify(t.app.macroEmpty, 'info');
      }
    }
  }, [isRecordingMacro, recordingBuffer, notify, t, fmt]);

  const playMacro = useCallback(() => {
    if (!savedMacro || savedMacro.actions.length === 0) return;
    savedMacro.actions.forEach((act) => runMacroAction(act, true));
    notify(fmt(t.app.macroPlayed, { count: savedMacro.actions.length }), 'success');
  }, [savedMacro, runMacroAction, notify, t, fmt]);

  const handleToggleSetting = useCallback((key: keyof EditorSettings) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handleSetTheme = useCallback(
    (colorScheme: ColorSchemeId) => {
      setSettings((prev) => ({ ...prev, colorScheme }));
    },
    []
  );

  const handleQuickToggleTheme = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      colorScheme: isSchemeDark(prev.colorScheme) ? 'npp-light' : 'adwaita-dark',
    }));
  }, []);

  const handleConvertEol = useCallback(
    (eol: EolType) => {
      updateTab(effectiveTab.id, { eol });
      notify(fmt(t.app.eolUpdated, { eol }), 'info');
    },
    [effectiveTab.id, notify, updateTab, t, fmt]
  );

  const handleOpenFind = useCallback(
    (mode: 'find' | 'replace' | 'findInFiles' | 'gotoLine') => {
      if (mode !== 'gotoLine') {
        const sel = activeEditorRef.current?.getSelectedText() ?? '';
        if (sel && !sel.includes('\n')) setFindInitialQuery(sel);
      }
      setDialog(mode);
    },
    [activeEditorRef]
  );

  const handleFind = useCallback(
    (query: string, opts: FindOptions, direction: 'next' | 'prev') => {
      const ok = activeEditorRef.current?.findMatch(query, opts, direction);
      if (!ok) notify(t.app.noMatchFound, 'warning');
    },
    [activeEditorRef, notify, t]
  );

  const handleCountMatches = useCallback(
    (query: string, opts: FindOptions): number => {
      const re = buildSearchRegex(query, opts);
      if (!re) return 0;
      return (effectiveTab.content.match(re) || []).length;
    },
    [effectiveTab.content]
  );

  const handleReplaceOne = useCallback(
    (query: string, replaceWith: string, opts: FindOptions) => {
      const ok = activeEditorRef.current?.replaceCurrentMatch(query, replaceWith, opts);
      if (!ok) notify(t.app.noMatchToReplace, 'warning');
    },
    [activeEditorRef, notify, t]
  );

  const handleReplaceAll = useCallback(
    (query: string, replaceWith: string, opts: FindOptions) => {
      const re = buildSearchRegex(query, opts);
      if (!re) {
        notify(t.app.invalidRegex, 'error');
        return;
      }
      let count = 0;
      const nextContent = effectiveTab.content.replace(re, (...args) => {
        count++;
        if (opts.regexp) {
          return args[0].replace(new RegExp(query, opts.caseSensitive ? '' : 'i'), replaceWith);
        }
        return replaceWith;
      });
      if (count > 0) {
        updateTab(effectiveTab.id, { content: nextContent });
        notify(fmt(t.app.replacedCount, { count }), 'success');
      } else {
        notify(t.app.noMatchFoundToReplace, 'warning');
      }
    },
    [effectiveTab, notify, updateTab, t, fmt]
  );

  const handleMarkAll = useCallback(
    (query: string, opts: FindOptions) => {
      const re = buildSearchRegex(query, opts);
      if (!re) {
        notify(t.app.invalidRegex, 'error');
        return;
      }
      const lines = effectiveTab.content.split(/\r?\n/);
      const matchedLines: number[] = [];
      lines.forEach((line, idx) => {
        re.lastIndex = 0;
        if (re.test(line)) matchedLines.push(idx + 1);
      });
      if (matchedLines.length > 0) {
        const merged = Array.from(new Set([...effectiveTab.bookmarks, ...matchedLines])).sort(
          (a, b) => a - b
        );
        updateTab(effectiveTab.id, { bookmarks: merged });
        setSettings((s) => ({ ...s, showSidebar: true, sidebarTab: 'bookmarks' }));
        notify(fmt(t.app.markedLinesCount, { count: matchedLines.length }), 'success');
      } else {
        notify(t.app.noMatchingLines, 'warning');
      }
    },
    [effectiveTab, notify, updateTab, t, fmt]
  );

  const handleFindInAllTabs = useCallback(
    (query: string, opts: FindOptions) => {
      const re = buildSearchRegex(query, opts);
      if (!re) {
        notify(t.app.invalidRegex, 'error');
        return;
      }
      const results: SearchMatch[] = [];
      for (const tab of tabs) {
        const lines = tab.content.split(/\r?\n/);
        for (let i = 0; i < lines.length; i++) {
          re.lastIndex = 0;
          const m = re.exec(lines[i]);
          if (m) {
            results.push({
              tabId: tab.id,
              tabName: tab.name,
              line: i + 1,
              column: m.index + 1,
              preview: lines[i].trim().slice(0, 90),
              matchText: m[0],
            });
            if (results.length >= 300) break;
          }
        }
        if (results.length >= 300) break;
      }
      setSearchMatches(results);
      setLastSearchQuery(query);
      setSettings((s) => ({ ...s, showSidebar: true, sidebarTab: 'search' }));
      setDialog(null);
      notify(
        fmt(t.app.foundInTabsCount, { count: results.length, tabs: tabs.length }),
        results.length ? 'success' : 'info'
      );
    },
    [tabs, notify, t, fmt]
  );

  const handleJumpToLine = useCallback((tabId: string, line: number) => {
    setActiveTabId(tabId);
    setFocusedPane('primary');
    setTimeout(() => {
      primaryEditorRef.current?.gotoLine(line);
    }, 30);
  }, []);

  const handleNextBookmark = useCallback(() => {
    const raw = Array.isArray(effectiveTab.bookmarks) ? effectiveTab.bookmarks : [];
    const bms = raw
      .filter((l) => typeof l === 'number' && Number.isInteger(l) && l >= 1)
      .sort((a, b) => a - b);
    if (bms.length === 0) {
      notify(t.app.noBookmarksInTab, 'info');
      return;
    }
    const next = bms.find((l) => l > cursorStats.line) ?? bms[0];
    activeEditorRef.current?.gotoLine(next);
  }, [effectiveTab.bookmarks, cursorStats.line, activeEditorRef, notify, t]);

  const handleToggleSplit = useCallback(() => {
    setSplitView((prev) => {
      const next = !prev;
      if (next && !secondaryTabId) {
        const other = tabs.find((t) => t.id !== activeTabId);
        setSecondaryTabId(other ? other.id : activeTabId);
      }
      if (!next) setFocusedPane('primary');
      return next;
    });
  }, [secondaryTabId, tabs, activeTabId]);

  const handleZoom = useCallback((delta: number | 'reset') => {
    setSettings((prev) => {
      if (delta === 'reset') return { ...prev, fontSize: 13.5 };
      return { ...prev, fontSize: Math.max(9, Math.min(28, +(prev.fontSize + delta).toFixed(1))) };
    });
  }, []);

  // Global keyboard shortcuts matching Notepad++ on Linux
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (e.key === 'F11') {
        e.preventDefault();
        setFocusMode((f) => !f);
        return;
      }
      if (e.key === 'F2' && mod && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        if (e.repeat) return;
        handleToggleBookmarkLine(effectiveTab.id, cursorStats.line);
        return;
      }
      if (e.key === 'F2' && !mod && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        if (e.repeat) return;
        handleNextBookmark();
        return;
      }
      if (!mod) return;

      if (key === 'n') {
        e.preventDefault();
        handleNewTab();
      } else if (key === 'o') {
        e.preventDefault();
        handleOpenFiles();
      } else if (key === 's' && e.shiftKey) {
        e.preventDefault();
        handleSaveAll();
      } else if (key === 's') {
        e.preventDefault();
        saveTab(effectiveTab);
      } else if (key === 'w') {
        e.preventDefault();
        requestCloseTab(effectiveTab.id);
      } else if (key === 'f' && e.shiftKey) {
        e.preventDefault();
        handleOpenFind('findInFiles');
      } else if (key === 'f') {
        e.preventDefault();
        handleOpenFind('find');
      } else if (key === 'h') {
        e.preventDefault();
        handleOpenFind('replace');
      } else if (key === 'g') {
        e.preventDefault();
        handleOpenFind('gotoLine');
      } else if (key === '\\') {
        e.preventDefault();
        handleToggleSplit();
      } else if (key === '=' || key === '+') {
        e.preventDefault();
        handleZoom(1);
      } else if (key === '-') {
        e.preventDefault();
        handleZoom(-1);
      } else if (key === '0') {
        e.preventDefault();
        handleZoom('reset');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    effectiveTab,
    cursorStats.line,
    handleNewTab,
    handleOpenFiles,
    handleSaveAll,
    saveTab,
    requestCloseTab,
    handleOpenFind,
    handleToggleSplit,
    handleZoom,
    handleToggleBookmarkLine,
    handleNextBookmark,
  ]);

  // Drag & drop local files anywhere onto the app window
  const handleDragOver = (e: React.DragEvent) => {
    if (Array.from(e.dataTransfer.types).includes('Files')) {
      e.preventDefault();
      if (!isDraggingFile) setIsDraggingFile(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (e.currentTarget === e.target) setIsDraggingFile(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      e.preventDefault();
      setIsDraggingFile(false);
      handleFilesList(e.dataTransfer.files);
    }
  };

  const renameTarget = dialogTabId ? tabs.find((t) => t.id === dialogTabId) : activeTab;

  return (
    <div
      className="relative flex h-screen w-screen flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--npp-chrome)', color: 'var(--npp-text)' }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Hidden local file input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) handleFilesList(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Hidden directory picker fallback input */}
      <input
        ref={dirInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) void handleDirInputFallback(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Top menu bar (hidden in focus mode) */}
      {!focusMode && (
        <MenuBar
          settings={settings}
          activeLanguage={effectiveTab.language}
          activeEncoding={effectiveTab.encoding}
          activeEol={effectiveTab.eol}
          splitView={splitView}
          focusMode={focusMode}
          isRecordingMacro={isRecordingMacro}
          hasMacro={Boolean(savedMacro)}
          hasRecent={recentNames.length > 0}
          hasWorkspace={Boolean(activeWorkspace)}
          actions={{
            onNewTab: handleNewTab,
            onOpenFiles: handleOpenFiles,
            onCreateWorkspace: () => {
              void handleOpenWorkspace();
            },
            onOpenWorkspace: () => {
              void handleOpenWorkspace();
            },
            onCloseWorkspace: handleCloseWorkspace,
            onSave: () => {
              void saveTab(effectiveTab);
            },
            onSaveAs: () => {
              void saveTabAs(effectiveTab);
            },
            onSaveAll: () => {
              void handleSaveAll();
            },
            onReloadTab: () => {
              updateTab(effectiveTab.id, { content: effectiveTab.savedContent });
              notify(fmt(t.app.restoredTab, { name: effectiveTab.name }), 'info');
            },
            onCloseTab: () => requestCloseTab(effectiveTab.id),
            onCloseAllTabs: handleCloseAll,
            onClearRecent: () => {
              setRecentNames([]);
              notify(t.app.clearedRecent, 'info');
            },
            onUndo: () => activeEditorRef.current?.undo(),
            onRedo: () => activeEditorRef.current?.redo(),
            onSelectAll: () => activeEditorRef.current?.selectAll(),
            onDuplicateLine: () => runMacroAction('duplicateLine'),
            onDeleteLine: () => runMacroAction('deleteLine'),
            onMoveLineUp: () => activeEditorRef.current?.moveLineUp(),
            onMoveLineDown: () => activeEditorRef.current?.moveLineDown(),
            onToggleComment: () => runMacroAction('toggleComment'),
            onJoinLines: () => runMacroAction('joinLines'),
            onSortAsc: () => runMacroAction('sortAsc'),
            onSortDesc: () => runMacroAction('sortDesc'),
            onRemoveDuplicates: () => runMacroAction('removeDuplicateLines'),
            onRemoveEmpty: () => runMacroAction('removeEmptyLines'),
            onTrimTrailing: () => runMacroAction('trimTrailing'),
            onToUpper: () => runMacroAction('toUpper'),
            onToLower: () => runMacroAction('toLower'),
            onToTitle: () => runMacroAction('toTitle'),
            onTabsToSpaces: () => runMacroAction('tabsToSpaces'),
            onSpacesToTabs: () => runMacroAction('spacesToTabs'),
            onOpenFind: () => handleOpenFind('find'),
            onOpenReplace: () => handleOpenFind('replace'),
            onOpenFindInFiles: () => handleOpenFind('findInFiles'),
            onOpenGotoLine: () => handleOpenFind('gotoLine'),
            onToggleBookmark: () => handleToggleBookmarkLine(effectiveTab.id, cursorStats.line),
            onNextBookmark: handleNextBookmark,
            onClearBookmarks: () => {
              updateTab(effectiveTab.id, { bookmarks: [] });
              notify(t.app.clearedBookmarks, 'info');
            },
            onToggleSetting: handleToggleSetting,
            onSetTheme: handleSetTheme,
            onSetLocale: (next: LocaleId) => {
              setLocale(next);
              const opt = getLocaleOption(next);
              notify(fmt(t.app.uiLanguageChanged, { lang: opt.label }), 'info');
            },
            onZoomIn: () => handleZoom(1),
            onZoomOut: () => handleZoom(-1),
            onZoomReset: () => handleZoom('reset'),
            onToggleSplit: handleToggleSplit,
            onToggleFocus: () => setFocusMode((f) => !f),
            onSetLanguage: (lang: LanguageId) => {
              updateTab(effectiveTab.id, { language: lang });
              const label = lang === 'plaintext' ? t.languages.plaintext : getLanguageMeta(lang).label;
              notify(fmt(t.app.languageChanged, { lang: label }), 'info');
            },
            onAutoDetectLanguage: () => {
              const detected = detectLanguageFromFile(effectiveTab.name, effectiveTab.content);
              updateTab(effectiveTab.id, { language: detected });
              const label = detected === 'plaintext' ? t.languages.plaintext : getLanguageMeta(detected).label;
              notify(fmt(t.app.languageDetected, { lang: label }), 'info');
            },
            onSetEncoding: (enc: EncodingType) => {
              updateTab(effectiveTab.id, { encoding: enc });
              notify(fmt(t.app.encodingChanged, { enc }), 'info');
            },
            onConvertEol: handleConvertEol,
            onFormatJson: () => runMacroAction('formatJson'),
            onMinifyJson: () => runMacroAction('minifyJson'),
            onBase64Encode: () => {
              activeEditorRef.current?.applyTransform(encodeBase64);
              notify(t.app.base64Encoded, 'success');
            },
            onBase64Decode: () => {
              const selected = activeEditorRef.current?.getSelectedText();
              const input = selected || effectiveTab.content;
              const res = decodeBase64(input);
              if (res.ok) {
                activeEditorRef.current?.applyTransform(() => res.value);
                notify(t.app.base64Decoded, 'success');
              } else {
                notify(res.error, 'error');
              }
            },
            onUrlEncode: () => activeEditorRef.current?.applyTransform(encodeURIComponent),
            onUrlDecode: () => {
              activeEditorRef.current?.applyTransform((t) => {
                try {
                  return decodeURIComponent(t);
                } catch {
                  return t;
                }
              });
            },
            onOpenStats: () => setDialog('stats'),
            onOpenDiff: () => {
              setDialogTabId(effectiveTab.id);
              setDialog('diff');
            },
            onOpenHashUuid: () => setDialog('hashUuid'),
            onExportHtml: () => {
              exportAsHtmlFile(
                effectiveTab.name,
                effectiveTab.content,
                isSchemeDark(settings.colorScheme)
              );
              notify(fmt(t.app.exportedHtml, { name: effectiveTab.name }), 'success');
            },
            onToggleMacroRecord: toggleMacroRecord,
            onPlayMacro: playMacro,
            onOpenFtp: () =>
              setSettings((s) => ({ ...s, showSidebar: true, sidebarTab: 'ftp' })),
            onOpenTemplates: () =>
              setSettings((s) => ({ ...s, showSidebar: true, sidebarTab: 'templates' })),
            onDownloadDeb: () => {
              downloadDebPackage().then((res) => {
                if (res.ok) {
                  notify(fmt(t.app.debDownloaded, { size: Math.round(res.sizeBytes / 1024) }), 'success');
                } else {
                  notify(res.reason, 'error');
                }
              });
            },
            onOpenShortcuts: () => setDialog('shortcuts'),
            onOpenAbout: () => setDialog('about'),
          }}
        />
      )}

      {/* Compact icon toolbar */}
      {!focusMode && settings.showToolbar && (
        <Toolbar
          settings={settings}
          splitView={splitView}
          isRecordingMacro={isRecordingMacro}
          hasMacro={Boolean(savedMacro)}
          dirtyCount={dirtyCount}
          onNewTab={handleNewTab}
          onOpenFiles={handleOpenFiles}
          onSave={() => saveTab(effectiveTab)}
          onSaveAll={handleSaveAll}
          onCloseTab={() => requestCloseTab(effectiveTab.id)}
          onUndo={() => activeEditorRef.current?.undo()}
          onRedo={() => activeEditorRef.current?.redo()}
          onOpenFind={() => handleOpenFind('find')}
          onOpenReplace={() => handleOpenFind('replace')}
          onToggleWordWrap={() => handleToggleSetting('wordWrap')}
          onToggleWhitespace={() => handleToggleSetting('showWhitespace')}
          onToggleSidebar={() => handleToggleSetting('showSidebar')}
          onToggleWorkspace={() =>
            setSettings((s) =>
              s.showSidebar && s.sidebarTab === 'workspace'
                ? { ...s, showSidebar: false }
                : { ...s, showSidebar: true, sidebarTab: 'workspace' }
            )
          }
          onToggleFtp={() =>
            setSettings((s) =>
              s.showSidebar && s.sidebarTab === 'ftp'
                ? { ...s, showSidebar: false }
                : { ...s, showSidebar: true, sidebarTab: 'ftp' }
            )
          }
          onToggleMinimap={() => handleToggleSetting('showMinimap')}
          onToggleSplit={handleToggleSplit}
          onOpenDiff={() => {
            setDialogTabId(effectiveTab.id);
            setDialog('diff');
          }}
          onToggleBookmark={() => handleToggleBookmarkLine(effectiveTab.id, cursorStats.line)}
          onZoomIn={() => handleZoom(1)}
          onZoomOut={() => handleZoom(-1)}
          onToggleMacroRecord={toggleMacroRecord}
          onPlayMacro={playMacro}
          onQuickToggleTheme={handleQuickToggleTheme}
        />
      )}

      {/* Exit focus mode floating button */}
      {focusMode && (
        <button
          type="button"
          onClick={() => setFocusMode(false)}
          className="fixed right-4 top-3 z-40 flex items-center gap-1.5 rounded border px-2.5 py-1 text-[11px] font-medium shadow-md"
          style={{
            backgroundColor: 'var(--npp-chrome)',
            borderColor: 'var(--npp-border)',
            color: 'var(--npp-text)',
          }}
        >
          <X className="h-3.5 w-3.5" />
          {t.app.exitFocus}
        </button>
      )}

      {/* Main workspace: Sidebar + Editor(s) + Document Map */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {!focusMode && (
          <Sidebar
            isOpen={settings.showSidebar}
            activePanel={settings.sidebarTab}
            tabs={tabs}
            activeTab={activeTab}
            functions={functions}
            searchMatches={searchMatches}
            lastSearchQuery={lastSearchQuery}
            recentNames={recentNames}
            onChangePanel={(sidebarTab: SidebarTab) =>
              setSettings((s) =>
                s.showSidebar && s.sidebarTab === sidebarTab
                  ? { ...s, showSidebar: false }
                  : { ...s, showSidebar: true, sidebarTab }
              )
            }
            onCloseSidebar={() => setSettings((s) => ({ ...s, showSidebar: false }))}
            onSelectTab={(id) => {
              setActiveTabId(id);
              setFocusedPane('primary');
            }}
            onCloseTab={requestCloseTab}
            onNewTab={handleNewTab}
            onOpenFiles={handleOpenFiles}
            onJumpToLine={handleJumpToLine}
            onRemoveBookmark={(line) => handleToggleBookmarkLine(activeTab.id, line)}
            onClearBookmarks={() => updateTab(activeTab.id, { bookmarks: [] })}
            onClearSearch={() => {
              setSearchMatches([]);
              setLastSearchQuery('');
            }}
            ftpProfiles={ftpProfiles}
            connectedFtpProfile={connectedFtpProfile}
            ftpCredentialsByProfile={ftpCredentialsByProfile}
            onSaveFtpProfiles={handleSaveFtpProfiles}
            onFtpConnect={handleFtpConnect}
            onFtpDisconnect={handleFtpDisconnect}
            onOpenRemoteFile={handleOpenRemoteFile}
            onNotify={notify}
            workspaceName={activeWorkspace?.name ?? null}
            workspaceKind={activeWorkspace?.kind ?? null}
            workspaceTree={workspaceTree}
            savedLocalWorkspaces={localWorkspaces}
            workspaceBusy={workspaceBusy}
            onCreateWorkspace={() => {
              void handleOpenWorkspace();
            }}
            onOpenWorkspace={() => {
              void handleOpenWorkspace();
            }}
            onOpenLocalWorkspace={handleOpenLocalWorkspace}
            onDeleteLocalWorkspace={handleDeleteLocalWorkspace}
            onCloseWorkspace={handleCloseWorkspace}
            onRefreshWorkspace={() => {
              void refreshDiskWorkspace();
            }}
            onOpenWorkspaceFile={(path) => {
              void handleOpenWorkspaceFile(path);
            }}
            onWorkspaceCreateFile={handleWorkspaceCreateFile}
            onWorkspaceCreateFolder={handleWorkspaceCreateFolder}
            onWorkspaceRenameEntry={handleWorkspaceRenameEntry}
            onWorkspaceDeleteEntry={handleWorkspaceDeleteEntry}
            templates={allTemplates}
            onUseTemplate={(tpl) => setTemplateModal({ mode: 'use', template: tpl })}
            onCreateTemplate={() => setTemplateModal({ mode: 'create', template: null })}
            onEditTemplate={(tpl) => setTemplateModal({ mode: 'edit', template: tpl })}
            onDuplicateTemplate={handleDuplicateTemplate}
            onDeleteTemplate={handleDeleteTemplate}
            onExportTemplates={handleExportTemplates}
            onImportTemplates={(file) => {
              void handleImportTemplates(file);
            }}
          />
        )}

        {/* Editor Area (Single or Split View) */}
        <main className="flex min-w-0 flex-1 overflow-hidden">
          {/* Primary Pane */}
          <div
            className={`flex min-w-0 flex-1 flex-col overflow-hidden ${splitView ? 'border-r' : ''}`}
            style={{
              borderColor: 'var(--npp-border)',
              backgroundColor: 'var(--npp-bg)',
            }}
          >
            <TabBar
              tabs={tabs}
              activeTabId={activeTab.id}
              onSelect={(id) => {
                setActiveTabId(id);
                setFocusedPane('primary');
              }}
              onClose={requestCloseTab}
              onCloseOthers={handleCloseOthers}
              onCloseRight={handleCloseRight}
              onDuplicate={handleDuplicateTab}
              onRename={(id) => {
                setDialogTabId(id);
                setDialog('renameTab');
              }}
              onCompareWith={(id) => {
                setDialogTabId(id);
                setDialog('diff');
              }}
              onReorder={handleReorderTabs}
              onNewTab={handleNewTab}
            />
            <div className="flex min-h-0 flex-1 overflow-hidden">
              <div className="min-w-0 flex-1 overflow-hidden">
                <CodeEditorPane
                  ref={primaryEditorRef}
                  tab={activeTab}
                  settings={settings}
                  onChangeContent={handleChangeContent}
                  onToggleBookmarkLine={handleToggleBookmarkLine}
                  onCursorStats={focusedPane === 'primary' ? setCursorStats : undefined}
                  onScrollFraction={(fraction, viewportFraction) =>
                    setScrollState({ fraction, viewportFraction })
                  }
                  onFocus={() => setFocusedPane('primary')}
                />
              </div>
              {settings.showMinimap && !splitView && (
                <DocumentMap
                  content={activeTab.content}
                  bookmarks={activeTab.bookmarks}
                  scrollFraction={scrollState.fraction}
                  viewportFraction={scrollState.viewportFraction}
                  onJump={(f) => primaryEditorRef.current?.scrollToFraction(f)}
                />
              )}
            </div>
          </div>

          {/* Secondary Split Pane */}
          {splitView && secondaryTab && (
            <div
              className="flex min-w-0 flex-1 flex-col overflow-hidden"
              style={{ backgroundColor: 'var(--npp-bg)' }}
            >
              <div className="flex items-center justify-between border-b pr-1" style={{ backgroundColor: 'var(--npp-inactive-tab)', borderColor: 'var(--npp-border)' }}>
                <div className="min-w-0 flex-1">
                  <TabBar
                    compact
                    tabs={tabs}
                    activeTabId={secondaryTab.id}
                    onSelect={(id) => {
                      setSecondaryTabId(id);
                      setFocusedPane('secondary');
                    }}
                    onClose={requestCloseTab}
                    onCloseOthers={handleCloseOthers}
                    onCloseRight={handleCloseRight}
                    onDuplicate={handleDuplicateTab}
                    onRename={(id) => {
                      setDialogTabId(id);
                      setDialog('renameTab');
                    }}
                    onCompareWith={(id) => {
                      setDialogTabId(id);
                      setDialog('diff');
                    }}
                    onReorder={handleReorderTabs}
                    onNewTab={handleNewTab}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSplitView(false);
                    setFocusedPane('primary');
                  }}
                  title={t.app.closeSplitTitle}
                  className="ml-1 flex h-6 shrink-0 items-center gap-1 rounded px-1.5 text-[11px] hover:opacity-100"
                  style={{ color: 'var(--npp-text-muted)' }}
                >
                  <Columns2 className="h-3 w-3" />
                  <X className="h-3 w-3" />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-hidden">
                <CodeEditorPane
                  ref={secondaryEditorRef}
                  tab={secondaryTab}
                  settings={settings}
                  onChangeContent={handleChangeContent}
                  onToggleBookmarkLine={handleToggleBookmarkLine}
                  onCursorStats={focusedPane === 'secondary' ? setCursorStats : undefined}
                  onFocus={() => setFocusedPane('secondary')}
                />
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Bottom status bar */}
      {settings.showStatusBar && (
        <StatusBar
          language={effectiveTab.language}
          eol={effectiveTab.eol}
          encoding={effectiveTab.encoding}
          stats={cursorStats}
          fontSize={settings.fontSize}
          tabSize={settings.tabSize}
          useTabs={settings.useTabs}
          onSetLanguage={(lang) => {
            updateTab(effectiveTab.id, { language: lang });
            const label = lang === 'plaintext' ? t.languages.plaintext : getLanguageMeta(lang).label;
            notify(fmt(t.app.languageChanged, { lang: label }), 'info');
          }}
          onConvertEol={handleConvertEol}
          onSetEncoding={(enc) => {
            updateTab(effectiveTab.id, { encoding: enc });
            notify(fmt(t.app.encodingChanged, { enc }), 'info');
          }}
          onChangeIndent={(useTabs, tabSize) => {
            setSettings((prev) => ({ ...prev, useTabs, tabSize }));
            notify(fmt(t.app.indentChanged, { kind: useTabs ? t.status.tabs : t.status.spaces, size: tabSize }), 'info');
          }}
          onZoomReset={() => handleZoom('reset')}
          onOpenGotoLine={() => handleOpenFind('gotoLine')}
        />
      )}

      {/* Drag & drop overlay */}
      {isDraggingFile && (
        <div
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs"
        >
          <div
            className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed px-10 py-8 text-center"
            style={{
              backgroundColor: 'var(--npp-chrome)',
              borderColor: 'var(--npp-accent)',
            }}
          >
            <Upload className="h-8 w-8" style={{ color: 'var(--npp-accent)' }} />
            <div className="text-sm font-semibold">{t.app.dropTitle}</div>
            <div className="text-xs" style={{ color: 'var(--npp-text-muted)' }}>
              {t.app.dropDesc}
            </div>
          </div>
        </div>
      )}

      {/* Floating Find / Replace / Go to Line Dialog */}
      {(dialog === 'find' || dialog === 'replace' || dialog === 'findInFiles' || dialog === 'gotoLine') && (
        <FindReplaceModal
          mode={dialog}
          initialQuery={findInitialQuery}
          onChangeMode={setDialog}
          onClose={() => setDialog(null)}
          onFind={handleFind}
          onCount={handleCountMatches}
          onReplaceOne={handleReplaceOne}
          onReplaceAll={handleReplaceAll}
          onMarkAll={handleMarkAll}
          onFindInAllTabs={handleFindInAllTabs}
          onGotoLine={(line) => activeEditorRef.current?.gotoLine(line)}
          totalLines={cursorStats.totalLines}
          currentLine={cursorStats.line}
        />
      )}

      {/* Side-by-Side Diff View */}
      {dialog === 'diff' && (
        <DiffView
          tabs={tabs}
          initialLeftId={dialogTabId ?? effectiveTab.id}
          onClose={() => setDialog(null)}
        />
      )}

      {/* Utility Modals */}
      {dialog === 'stats' && (
        <StatsModal tab={effectiveTab} onClose={() => setDialog(null)} />
      )}
      {dialog === 'hashUuid' && (
        <HashUuidModal
          initialText={activeEditorRef.current?.getSelectedText() || effectiveTab.content}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'shortcuts' && <ShortcutsModal onClose={() => setDialog(null)} />}
      {dialog === 'about' && <AboutModal onClose={() => setDialog(null)} />}
      {dialog === 'renameTab' && renameTarget && (
        <RenameTabModal
          initialName={renameTarget.name}
          onConfirm={(newName) => {
            const lang = detectLanguageFromFile(newName, renameTarget.content);
            updateTab(renameTarget.id, { name: newName, language: lang });
            setDialog(null);
            notify(fmt(t.app.tabRenamed, { name: newName }), 'success');
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'confirmClose' && renameTarget && (
        <ConfirmCloseModal
          tabName={renameTarget.name}
          onSaveAndClose={async () => {
            const ok = await saveTab(renameTarget);
            if (ok) {
              forceCloseTab(renameTarget.id);
              setDialog(null);
            }
          }}
          onDiscard={() => {
            forceCloseTab(renameTarget.id);
            setDialog(null);
          }}
          onClose={() => setDialog(null)}
        />
      )}

      {templateModal && (
        <TemplateModal
          mode={templateModal.mode}
          template={templateModal.template}
          onClose={() => setTemplateModal(null)}
          onCreateTab={handleCreateTabFromTemplate}
          onInsertIntoTab={handleInsertTemplateIntoTab}
          onSaveTemplate={handleSaveTemplate}
          onNotify={notify}
        />
      )}

      {/* Subtle toast feedback */}
      {toasts.length > 0 && (
        <div className="pointer-events-none fixed bottom-9 right-4 z-50 flex flex-col items-end gap-1.5">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="animate-npp-pop rounded-md border px-3 py-1.5 text-xs font-medium shadow-lg"
              style={{
                backgroundColor: 'var(--npp-chrome)',
                borderColor:
                  toast.tone === 'error'
                    ? 'var(--npp-dirty)'
                    : toast.tone === 'success'
                      ? 'var(--npp-accent)'
                      : 'var(--npp-border)',
                color: 'var(--npp-text)',
              }}
            >
              {toast.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
