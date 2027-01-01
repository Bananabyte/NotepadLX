import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  File,
  FilePlus2,
  Folder,
  FolderOpen,
  FolderPlus,
  Pencil,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { LocalWorkspace, WorkspaceNode } from '../types/editor';
import { useI18n } from '../i18n/I18nContext';
import { sanitizeEntryName } from '../utils/workspace';

export type ActiveWorkspaceKind = 'disk' | 'local' | 'readonly';

interface WorkspacePanelProps {
  workspaceName: string | null;
  workspaceKind: ActiveWorkspaceKind | null;
  tree: WorkspaceNode[];
  activeTabWorkspacePath: string | null;
  savedLocalWorkspaces: LocalWorkspace[];
  busy: boolean;
  onCreateWorkspace: () => void;
  onOpenWorkspace: () => void;
  onOpenLocalWorkspace: (id: string) => void;
  onDeleteLocalWorkspace: (id: string) => void;
  onCloseWorkspace: () => void;
  onRefresh: () => void;
  onOpenFile: (path: string) => void;
  onCreateFile: (parentDir: string, name: string) => Promise<void>;
  onCreateFolder: (parentDir: string, name: string) => Promise<void>;
  onRenameEntry: (node: WorkspaceNode, newName: string) => Promise<void>;
  onDeleteEntry: (node: WorkspaceNode) => Promise<void>;
}

type InlineAction =
  | { kind: 'newFile'; parentDir: string }
  | { kind: 'newFolder'; parentDir: string }
  | { kind: 'rename'; node: WorkspaceNode }
  | { kind: 'delete'; node: WorkspaceNode };

function filterTree(nodes: WorkspaceNode[], query: string): WorkspaceNode[] {
  if (!query) return nodes;
  const result: WorkspaceNode[] = [];
  for (const node of nodes) {
    if (node.kind === 'dir') {
      const matchedChildren = filterTree(node.children ?? [], query);
      if (node.name.toLowerCase().includes(query) || matchedChildren.length > 0) {
        result.push({ ...node, children: matchedChildren });
      }
    } else if (node.name.toLowerCase().includes(query)) {
      result.push(node);
    }
  }
  return result;
}

export const WorkspacePanel: React.FC<WorkspacePanelProps> = ({
  workspaceName,
  workspaceKind,
  tree,
  activeTabWorkspacePath,
  savedLocalWorkspaces,
  busy,
  onCreateWorkspace,
  onOpenWorkspace,
  onOpenLocalWorkspace,
  onDeleteLocalWorkspace,
  onCloseWorkspace,
  onRefresh,
  onOpenFile,
  onCreateFile,
  onCreateFolder,
  onRenameEntry,
  onDeleteEntry,
}) => {
  const { t, fmt } = useI18n();
  const [filterText, setFilterText] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [selectedDir, setSelectedDir] = useState('');
  const [inlineAction, setInlineAction] = useState<InlineAction | null>(null);
  const [inlineInput, setInlineInput] = useState('');

  const query = filterText.trim().toLowerCase();
  const visibleTree = useMemo(() => filterTree(tree, query), [tree, query]);
  const isReadonly = workspaceKind === 'readonly';

  const toggleFolder = (path: string) => {
    setSelectedDir(path);
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const startNewFile = (parentDir: string) => {
    setExpanded((prev) => {
      if (!parentDir) return prev;
      const next = new Set(prev);
      next.add(parentDir);
      return next;
    });
    setInlineAction({ kind: 'newFile', parentDir });
    setInlineInput('');
  };

  const startNewFolder = (parentDir: string) => {
    setExpanded((prev) => {
      if (!parentDir) return prev;
      const next = new Set(prev);
      next.add(parentDir);
      return next;
    });
    setInlineAction({ kind: 'newFolder', parentDir });
    setInlineInput('');
  };

  const handleSubmitInline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inlineAction) return;

    const current = inlineAction;
    if (current.kind === 'delete') {
      setInlineAction(null);
      await onDeleteEntry(current.node);
      return;
    }

    const cleaned = sanitizeEntryName(inlineInput);
    if (!cleaned) return;
    setInlineAction(null);
    setInlineInput('');

    if (current.kind === 'newFile') {
      await onCreateFile(current.parentDir, cleaned);
    } else if (current.kind === 'newFolder') {
      await onCreateFolder(current.parentDir, cleaned);
    } else if (current.kind === 'rename') {
      await onRenameEntry(current.node, cleaned);
    }
  };

  const renderNodes = (nodes: WorkspaceNode[], depth: number): React.ReactNode =>
    nodes.map((node) => {
      const isDir = node.kind === 'dir';
      const isOpen = Boolean(query) || expanded.has(node.path);
      const isActiveFile = !isDir && activeTabWorkspacePath === node.path;
      const isSelectedDir = isDir && selectedDir === node.path;

      return (
        <div key={node.path}>
          <div
            onClick={() => (isDir ? toggleFolder(node.path) : onOpenFile(node.path))}
            className="group flex cursor-pointer items-center justify-between gap-1 rounded px-1.5 py-1 transition-colors"
            style={{
              paddingLeft: `${6 + depth * 12}px`,
              backgroundColor:
                isActiveFile || isSelectedDir ? 'var(--npp-accent-soft)' : 'transparent',
              color: isActiveFile ? 'var(--npp-text)' : 'var(--npp-text-muted)',
            }}
            onMouseEnter={(e) => {
              if (!isActiveFile && !isSelectedDir) {
                e.currentTarget.style.backgroundColor = 'var(--npp-accent-soft)';
              }
            }}
            onMouseLeave={(e) => {
              if (!isActiveFile && !isSelectedDir) {
                e.currentTarget.style.backgroundColor = 'transparent';
              }
            }}
          >
            <div className="flex min-w-0 items-center gap-1">
              {isDir ? (
                <>
                  {isOpen ? (
                    <ChevronDown className="h-3 w-3 shrink-0 opacity-75" />
                  ) : (
                    <ChevronRight className="h-3 w-3 shrink-0 opacity-75" />
                  )}
                  {isOpen ? (
                    <FolderOpen className="h-3.5 w-3.5 shrink-0" style={{ color: '#e5c07b' }} />
                  ) : (
                    <Folder className="h-3.5 w-3.5 shrink-0" style={{ color: '#e5c07b' }} />
                  )}
                </>
              ) : (
                <>
                  <span className="w-3 shrink-0" />
                  <File className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--npp-text-subtle)' }} />
                </>
              )}
              <span className="truncate font-mono text-[11px]" title={node.path}>
                {node.name}
              </span>
            </div>

            {!isReadonly && (
              <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                {isDir && (
                  <>
                    <button
                      type="button"
                      title={t.workspace.newFile}
                      onClick={(e) => {
                        e.stopPropagation();
                        startNewFile(node.path);
                      }}
                      className="rounded p-0.5 hover:opacity-100"
                      style={{ color: 'var(--npp-text-muted)' }}
                    >
                      <FilePlus2 className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      title={t.workspace.newFolder}
                      onClick={(e) => {
                        e.stopPropagation();
                        startNewFolder(node.path);
                      }}
                      className="rounded p-0.5 hover:opacity-100"
                      style={{ color: 'var(--npp-text-muted)' }}
                    >
                      <FolderPlus className="h-3 w-3" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  title={t.common.rename}
                  onClick={(e) => {
                    e.stopPropagation();
                    setInlineAction({ kind: 'rename', node });
                    setInlineInput(node.name);
                  }}
                  className="rounded p-0.5 hover:opacity-100"
                  style={{ color: 'var(--npp-text-muted)' }}
                >
                  <Pencil className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  title={t.common.delete}
                  onClick={(e) => {
                    e.stopPropagation();
                    setInlineAction({ kind: 'delete', node });
                  }}
                  className="rounded p-0.5 hover:opacity-100"
                  style={{ color: 'var(--npp-dirty)' }}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>

          {isDir && isOpen && (
            <div>
              {node.children && node.children.length > 0 ? (
                renderNodes(node.children, depth + 1)
              ) : (
                <div
                  className="py-0.5 text-[10px] italic"
                  style={{ paddingLeft: `${26 + depth * 12}px`, color: 'var(--npp-text-subtle)' }}
                >
                  {t.workspace.emptyFolder}
                </div>
              )}
            </div>
          )}
        </div>
      );
    });

  if (!workspaceName) {
    return (
      <div className="space-y-3">
        <div className="flex gap-1">
          <button
            type="button"
            onClick={onCreateWorkspace}
            className="flex flex-1 items-center justify-center gap-1 rounded border py-1.5 text-[11px] font-medium transition-colors"
            style={{
              borderColor: 'var(--npp-border)',
              backgroundColor: 'var(--npp-chrome)',
            }}
          >
            <FolderPlus className="h-3.5 w-3.5" />
            {t.workspace.createBtn}
          </button>
          <button
            type="button"
            onClick={onOpenWorkspace}
            className="flex flex-1 items-center justify-center gap-1 rounded border py-1.5 text-[11px] font-medium transition-colors"
            style={{
              borderColor: 'var(--npp-border)',
              backgroundColor: 'var(--npp-chrome)',
            }}
          >
            <FolderOpen className="h-3.5 w-3.5" />
            {t.workspace.openBtn}
          </button>
        </div>

        <p className="px-1 text-[11px] leading-relaxed" style={{ color: 'var(--npp-text-subtle)' }}>
          {t.workspace.emptyHint}
        </p>

        {savedLocalWorkspaces.length > 0 && (
          <div className="border-t pt-2" style={{ borderColor: 'var(--npp-border-subtle)' }}>
            <div
              className="mb-1.5 px-1 text-[10px] font-medium"
              style={{ color: 'var(--npp-text-subtle)' }}
            >
              {t.workspace.savedLocalTitle}
            </div>
            <div className="space-y-0.5">
              {savedLocalWorkspaces.map((ws) => (
                <div
                  key={ws.id}
                  onClick={() => onOpenLocalWorkspace(ws.id)}
                  className="group flex cursor-pointer items-center justify-between gap-1 rounded px-2 py-1.5 transition-colors"
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.backgroundColor = 'var(--npp-accent-soft)')
                  }
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <div className="flex min-w-0 items-center gap-1.5">
                    <Folder className="h-3.5 w-3.5 shrink-0" style={{ color: '#e5c07b' }} />
                    <span className="truncate font-mono text-[11px]">{ws.name}</span>
                  </div>
                  <button
                    type="button"
                    title={t.workspace.removeSaved}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteLocalWorkspace(ws.id);
                    }}
                    className="rounded p-0.5 opacity-0 transition-opacity group-hover:opacity-80 hover:!opacity-100"
                    style={{ color: 'var(--npp-dirty)' }}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-2">
      {/* Workspace root header + actions */}
      <div className="flex items-center justify-between gap-1">
        <button
          type="button"
          onClick={() => setSelectedDir('')}
          title={workspaceName}
          className="flex min-w-0 flex-1 items-center gap-1.5 rounded px-1 py-0.5 text-left"
          style={{
            backgroundColor: selectedDir === '' ? 'var(--npp-accent-soft)' : 'transparent',
          }}
        >
          <FolderOpen className="h-3.5 w-3.5 shrink-0" style={{ color: '#e5c07b' }} />
          <span className="truncate font-mono text-[11px] font-semibold">{workspaceName}</span>
        </button>

        <div className="flex shrink-0 items-center gap-0.5">
          {!isReadonly && (
            <>
              <button
                type="button"
                title={t.workspace.newFile}
                onClick={() => startNewFile(selectedDir)}
                className="rounded p-1 hover:opacity-100"
                style={{ color: 'var(--npp-text-muted)' }}
              >
                <FilePlus2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title={t.workspace.newFolder}
                onClick={() => startNewFolder(selectedDir)}
                className="rounded p-1 hover:opacity-100"
                style={{ color: 'var(--npp-text-muted)' }}
              >
                <FolderPlus className="h-3.5 w-3.5" />
              </button>
            </>
          )}
          {workspaceKind === 'disk' && (
            <button
              type="button"
              title={t.workspace.refresh}
              onClick={onRefresh}
              className="rounded p-1 hover:opacity-100"
              style={{ color: 'var(--npp-text-muted)' }}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
            </button>
          )}
          <button
            type="button"
            title={t.workspace.closeBtn}
            onClick={onCloseWorkspace}
            className="rounded p-1 hover:opacity-100"
            style={{ color: 'var(--npp-text-muted)' }}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Quick Create / Open switcher */}
      <div className="flex gap-1">
        <button
          type="button"
          onClick={onCreateWorkspace}
          className="flex flex-1 items-center justify-center gap-1 rounded border py-1 text-[10px] font-medium transition-colors"
          style={{
            borderColor: 'var(--npp-border)',
            backgroundColor: 'var(--npp-chrome)',
          }}
        >
          <FolderPlus className="h-3 w-3" />
          {t.workspace.createBtn}
        </button>
        <button
          type="button"
          onClick={onOpenWorkspace}
          className="flex flex-1 items-center justify-center gap-1 rounded border py-1 text-[10px] font-medium transition-colors"
          style={{
            borderColor: 'var(--npp-border)',
            backgroundColor: 'var(--npp-chrome)',
          }}
        >
          <FolderOpen className="h-3 w-3" />
          {t.workspace.openBtn}
        </button>
      </div>

      {isReadonly && (
        <p
          className="rounded border px-2 py-1 text-[10px] leading-snug"
          style={{
            backgroundColor: 'var(--npp-bg)',
            borderColor: 'var(--npp-border-subtle)',
            color: 'var(--npp-text-subtle)',
          }}
        >
          {t.workspace.readonlyHint}
        </p>
      )}

      <input
        type="text"
        value={filterText}
        onChange={(e) => setFilterText(e.target.value)}
        placeholder={t.workspace.filterPlaceholder}
        className="w-full rounded border px-2 py-1 text-[11px] outline-none"
        style={{
          backgroundColor: 'var(--npp-bg)',
          borderColor: 'var(--npp-border-subtle)',
          color: 'var(--npp-text)',
        }}
      />

      {inlineAction && (
        <form
          onSubmit={handleSubmitInline}
          className="space-y-1.5 rounded border p-2 text-[11px]"
          style={{
            backgroundColor: 'var(--npp-chrome)',
            borderColor: 'var(--npp-border)',
          }}
        >
          <div className="truncate font-medium">
            {inlineAction.kind === 'newFile'
              ? `${t.workspace.newFile}${inlineAction.parentDir ? ` (${inlineAction.parentDir})` : ''}`
              : inlineAction.kind === 'newFolder'
                ? `${t.workspace.newFolder}${inlineAction.parentDir ? ` (${inlineAction.parentDir})` : ''}`
                : inlineAction.kind === 'rename'
                  ? fmt(t.workspace.renameTitle, { name: inlineAction.node.name })
                  : fmt(t.workspace.deleteTitle, { name: inlineAction.node.name })}
          </div>
          {inlineAction.kind !== 'delete' && (
            <input
              autoFocus
              type="text"
              value={inlineInput}
              onChange={(e) => setInlineInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setInlineAction(null);
              }}
              className="w-full rounded border px-2 py-1 font-mono text-[11px] outline-none"
              style={{
                backgroundColor: 'var(--npp-bg)',
                borderColor: 'var(--npp-border)',
                color: 'var(--npp-text)',
              }}
            />
          )}
          <div className="flex gap-1">
            <button
              type="submit"
              className="flex-1 rounded py-1 text-[10px] font-medium text-white"
              style={{
                backgroundColor:
                  inlineAction.kind === 'delete' ? 'var(--npp-dirty)' : 'var(--npp-accent)',
              }}
            >
              {inlineAction.kind === 'delete' ? t.common.delete : t.common.confirm}
            </button>
            <button
              type="button"
              onClick={() => setInlineAction(null)}
              className="rounded border px-2 py-1 text-[10px]"
              style={{ borderColor: 'var(--npp-border)' }}
            >
              {t.common.cancel}
            </button>
          </div>
        </form>
      )}

      <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto">
        {visibleTree.length > 0 ? (
          renderNodes(visibleTree, 0)
        ) : (
          <p className="px-2 py-3 text-[11px]" style={{ color: 'var(--npp-text-subtle)' }}>
            {query ? t.workspace.noMatches : t.workspace.emptyFolder}
          </p>
        )}
      </div>
    </div>
  );
};
