import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Braces,
  FilePlus2,
  Files,
  FolderOpen,
  FolderTree,
  LayoutTemplate,
  Search,
  Server,
  Trash2,
  X,
} from 'lucide-react';
import {
  EditorTab,
  FtpCredentials,
  FtpProfile,
  FunctionSymbol,
  LocalWorkspace,
  SearchMatch,
  SidebarTab,
  WorkspaceNode,
} from '../types/editor';
import { CodeTemplate } from '../types/templates';
import { getLanguageMeta } from '../utils/languages';
import { FtpPanel } from './FtpPanel';
import { ActiveWorkspaceKind, WorkspacePanel } from './WorkspacePanel';
import { TemplatesPanel } from './TemplatesPanel';
import { useI18n } from '../i18n/I18nContext';

interface SidebarProps {
  isOpen: boolean;
  activePanel: SidebarTab;
  tabs: EditorTab[];
  activeTab: EditorTab;
  functions: FunctionSymbol[];
  searchMatches: SearchMatch[];
  lastSearchQuery: string;
  recentNames: string[];
  onChangePanel: (panel: SidebarTab) => void;
  onCloseSidebar: () => void;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onNewTab: () => void;
  onOpenFiles: () => void;
  onJumpToLine: (tabId: string, line: number) => void;
  onRemoveBookmark: (line: number) => void;
  onClearBookmarks: () => void;
  onClearSearch: () => void;
  ftpProfiles: FtpProfile[];
  connectedFtpProfile: FtpProfile | null;
  ftpCredentialsByProfile: Record<string, FtpCredentials>;
  onSaveFtpProfiles: (next: FtpProfile[]) => void;
  onFtpConnect: (profile: FtpProfile, creds: FtpCredentials) => void;
  onFtpDisconnect: () => void;
  onOpenRemoteFile: (profile: FtpProfile, remotePath: string, content: string) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'warning' | 'error') => void;
  workspaceName: string | null;
  workspaceKind: ActiveWorkspaceKind | null;
  workspaceTree: WorkspaceNode[];
  savedLocalWorkspaces: LocalWorkspace[];
  workspaceBusy: boolean;
  onCreateWorkspace: () => void;
  onOpenWorkspace: () => void;
  onOpenLocalWorkspace: (id: string) => void;
  onDeleteLocalWorkspace: (id: string) => void;
  onCloseWorkspace: () => void;
  onRefreshWorkspace: () => void;
  onOpenWorkspaceFile: (path: string) => void;
  onWorkspaceCreateFile: (parentDir: string, name: string) => Promise<void>;
  onWorkspaceCreateFolder: (parentDir: string, name: string) => Promise<void>;
  onWorkspaceRenameEntry: (node: WorkspaceNode, newName: string) => Promise<void>;
  onWorkspaceDeleteEntry: (node: WorkspaceNode) => Promise<void>;
  templates: CodeTemplate[];
  onUseTemplate: (tpl: CodeTemplate) => void;
  onCreateTemplate: () => void;
  onEditTemplate: (tpl: CodeTemplate) => void;
  onDuplicateTemplate: (tpl: CodeTemplate) => void;
  onDeleteTemplate: (tpl: CodeTemplate) => void;
  onExportTemplates: () => void;
  onImportTemplates: (file: File) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  activePanel,
  tabs,
  activeTab,
  functions,
  searchMatches,
  lastSearchQuery,
  recentNames,
  onChangePanel,
  onCloseSidebar,
  onSelectTab,
  onCloseTab,
  onNewTab,
  onOpenFiles,
  onJumpToLine,
  onRemoveBookmark,
  onClearBookmarks,
  onClearSearch,
  ftpProfiles,
  connectedFtpProfile,
  ftpCredentialsByProfile,
  onSaveFtpProfiles,
  onFtpConnect,
  onFtpDisconnect,
  onOpenRemoteFile,
  onNotify,
  workspaceName,
  workspaceKind,
  workspaceTree,
  savedLocalWorkspaces,
  workspaceBusy,
  onCreateWorkspace,
  onOpenWorkspace,
  onOpenLocalWorkspace,
  onDeleteLocalWorkspace,
  onCloseWorkspace,
  onRefreshWorkspace,
  onOpenWorkspaceFile,
  onWorkspaceCreateFile,
  onWorkspaceCreateFolder,
  onWorkspaceRenameEntry,
  onWorkspaceDeleteEntry,
  templates,
  onUseTemplate,
  onCreateTemplate,
  onEditTemplate,
  onDuplicateTemplate,
  onDeleteTemplate,
  onExportTemplates,
  onImportTemplates,
}) => {
  const { t, fmt } = useI18n();
  const [filterText, setFilterText] = useState('');

  const filteredTabs = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return tabs;
    return tabs.filter((t) => t.name.toLowerCase().includes(q));
  }, [tabs, filterText]);

  const bookmarkEntries = useMemo(() => {
    const lines = activeTab.content.split(/\r?\n/);
    return [...activeTab.bookmarks]
      .filter((l) => l >= 1 && l <= lines.length)
      .sort((a, b) => a - b)
      .map((line) => ({
        line,
        preview: lines[line - 1]?.trim() || t.sidebar.emptyLine,
      }));
  }, [activeTab.bookmarks, activeTab.content, t.sidebar.emptyLine]);

  const groupedMatches = useMemo(() => {
    const map = new Map<string, { tabId: string; tabName: string; items: SearchMatch[] }>();
    for (const m of searchMatches) {
      const existing = map.get(m.tabId);
      if (existing) existing.items.push(m);
      else map.set(m.tabId, { tabId: m.tabId, tabName: m.tabName, items: [m] });
    }
    return Array.from(map.values());
  }, [searchMatches]);

  const railButtons: Array<{ id: SidebarTab; title: string; icon: React.ReactNode; count?: number; connected?: boolean }> = [
    { id: 'files', title: t.sidebar.filesRail, icon: <Files className="h-4 w-4" /> },
    { id: 'workspace', title: t.sidebar.workspaceRail, icon: <FolderTree className="h-4 w-4" />, connected: Boolean(workspaceName) },
    { id: 'templates', title: t.sidebar.templatesRail, icon: <LayoutTemplate className="h-4 w-4" /> },
    { id: 'ftp', title: t.sidebar.ftpRail, icon: <Server className="h-4 w-4" />, connected: Boolean(connectedFtpProfile) },
    { id: 'functions', title: t.sidebar.functionsRail, icon: <Braces className="h-4 w-4" />, count: functions.length || undefined },
    { id: 'bookmarks', title: t.sidebar.bookmarksRail, icon: <Bookmark className="h-4 w-4" />, count: bookmarkEntries.length || undefined },
    { id: 'search', title: t.sidebar.searchRail, icon: <Search className="h-4 w-4" />, count: searchMatches.length || undefined },
  ];

  const panelTitle =
    activePanel === 'files'
      ? t.sidebar.filesTitle
      : activePanel === 'workspace'
        ? t.sidebar.workspaceTitle
        : activePanel === 'templates'
          ? t.sidebar.templatesTitle
          : activePanel === 'ftp'
            ? t.sidebar.ftpTitle
            : activePanel === 'functions'
              ? t.sidebar.functionsTitle
              : activePanel === 'bookmarks'
                ? t.sidebar.bookmarksTitle
                : t.sidebar.searchTitle;

  return (
    <aside
      className="flex h-full shrink-0 border-r"
      style={{
        backgroundColor: 'var(--npp-surface)',
        borderColor: 'var(--npp-border)',
      }}
    >
      {/* Slim vertical icon rail */}
      <div
        className="flex w-10 shrink-0 flex-col items-center gap-1 border-r py-2"
        style={{
          backgroundColor: 'var(--npp-chrome)',
          borderColor: 'var(--npp-border-subtle)',
        }}
      >
        {railButtons.map((btn) => {
          const active = isOpen && activePanel === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              title={active ? `${t.sidebar.hidePrefix} ${btn.title}` : btn.title}
              aria-label={btn.title}
              aria-pressed={active}
              onClick={() => onChangePanel(btn.id)}
              className="relative flex h-8 w-8 items-center justify-center rounded transition-colors duration-100"
              style={{
                backgroundColor: active ? 'var(--npp-accent-soft)' : 'transparent',
                color: active ? 'var(--npp-accent)' : 'var(--npp-text-muted)',
              }}
            >
              {btn.icon}
              {btn.connected && (
                <span
                  className="absolute right-1 top-1 h-2 w-2 rounded-full"
                  style={{ backgroundColor: 'var(--npp-accent)' }}
                  title={t.sidebar.connectedTooltip}
                />
              )}
              {btn.count !== undefined && !btn.connected && (
                <span
                  className="absolute right-0.5 top-0.5 flex h-3 min-w-3 items-center justify-center rounded-full px-0.5 font-mono text-[8px] font-semibold tabular-nums text-white"
                  style={{ backgroundColor: 'var(--npp-accent)' }}
                >
                  {btn.count > 99 ? '99+' : btn.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Panel body (shown only when an icon is active) */}
      {isOpen && (
      <div className="flex w-56 flex-col overflow-hidden">
        <div
          className="flex h-8 shrink-0 items-center justify-between border-b px-3 text-[11px] font-semibold"
          style={{
            borderColor: 'var(--npp-border-subtle)',
            color: 'var(--npp-text-muted)',
          }}
        >
          <span className="truncate">{panelTitle}</span>
          <button
            type="button"
            onClick={onCloseSidebar}
            aria-label={t.sidebar.hidePanelAria}
            className="flex h-5 w-5 items-center justify-center rounded opacity-70 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 text-xs">
          {activePanel === 'files' && (
            <div className="space-y-2">
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={onNewTab}
                  className="flex flex-1 items-center justify-center gap-1 rounded border py-1 text-[11px] font-medium transition-colors"
                  style={{
                    borderColor: 'var(--npp-border)',
                    backgroundColor: 'var(--npp-chrome)',
                  }}
                >
                  <FilePlus2 className="h-3 w-3" />
                  {t.sidebar.newBtn}
                </button>
                <button
                  type="button"
                  onClick={onOpenFiles}
                  className="flex flex-1 items-center justify-center gap-1 rounded border py-1 text-[11px] font-medium transition-colors"
                  style={{
                    borderColor: 'var(--npp-border)',
                    backgroundColor: 'var(--npp-chrome)',
                  }}
                >
                  <FolderOpen className="h-3 w-3" />
                  {t.sidebar.openBtn}
                </button>
              </div>

              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder={t.sidebar.filterPlaceholder}
                className="w-full rounded border px-2 py-1 text-[11px] outline-none"
                style={{
                  backgroundColor: 'var(--npp-bg)',
                  borderColor: 'var(--npp-border-subtle)',
                  color: 'var(--npp-text)',
                }}
              />

              <div className="space-y-0.5">
                {filteredTabs.map((tab) => {
                  const active = tab.id === activeTab.id;
                  const dirty = tab.content !== tab.savedContent;
                  const meta = getLanguageMeta(tab.language);
                  return (
                    <div
                      key={tab.id}
                      onClick={() => onSelectTab(tab.id)}
                      className="group flex cursor-pointer items-center justify-between gap-1.5 rounded px-2 py-1.5 transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--npp-accent-soft)' : 'transparent',
                        color: active ? 'var(--npp-text)' : 'var(--npp-text-muted)',
                      }}
                    >
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span
                          className="w-7 shrink-0 font-mono text-[9px] font-semibold"
                          style={{ color: dirty ? 'var(--npp-dirty)' : 'var(--npp-accent)' }}
                        >
                          {meta.shortLabel}
                        </span>
                        <span className="truncate font-medium">{tab.name}</span>
                        {dirty && (
                          <span style={{ color: 'var(--npp-dirty)' }}>•</span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onCloseTab(tab.id);
                        }}
                        aria-label={fmt(t.tabs.closeTabAria, { name: tab.name })}
                        className="rounded p-0.5 opacity-0 transition-opacity group-hover:opacity-75 hover:!opacity-100"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })}
                {filteredTabs.length === 0 && (
                  <p className="px-2 py-3 text-[11px]" style={{ color: 'var(--npp-text-subtle)' }}>
                    {t.sidebar.noTabsFound}
                  </p>
                )}
              </div>

              {recentNames.length > 0 && (
                <div
                  className="border-t pt-2"
                  style={{ borderColor: 'var(--npp-border-subtle)' }}
                >
                  <div
                    className="mb-1 px-1 text-[10px] font-medium"
                    style={{ color: 'var(--npp-text-subtle)' }}
                  >
                    {t.sidebar.recentOpened}
                  </div>
                  <div className="space-y-0.5">
                    {recentNames.slice(0, 6).map((name) => (
                      <div
                        key={name}
                        className="truncate px-2 py-0.5 font-mono text-[10px]"
                        style={{ color: 'var(--npp-text-subtle)' }}
                      >
                        {name}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activePanel === 'functions' && (
            <div className="space-y-0.5">
              <div
                className="mb-1.5 truncate px-1 text-[11px]"
                style={{ color: 'var(--npp-text-subtle)' }}
              >
                {fmt(functions.length === 1 ? t.sidebar.symbolCountOne : t.sidebar.symbolCountMany, {
                  name: activeTab.name,
                  count: functions.length,
                })}
              </div>
              {functions.map((sym, idx) => (
                <button
                  key={`${sym.name}-${sym.line}-${idx}`}
                  type="button"
                  onClick={() => onJumpToLine(activeTab.id, sym.line)}
                  className="flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left transition-colors"
                  style={{ color: 'var(--npp-text)' }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--npp-accent-soft)')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <div className="min-w-0">
                    <div className="truncate font-mono text-[11px] font-medium">{sym.name}</div>
                    <div className="text-[10px]" style={{ color: 'var(--npp-text-subtle)' }}>
                      {t.symbolKinds[sym.kind]}
                    </div>
                  </div>
                  <span
                    className="shrink-0 font-mono text-[10px] tabular-nums"
                    style={{ color: 'var(--npp-text-subtle)' }}
                  >
                    :{sym.line}
                  </span>
                </button>
              ))}
              {functions.length === 0 && (
                <p className="px-2 py-4 text-[11px] leading-relaxed" style={{ color: 'var(--npp-text-subtle)' }}>
                  {t.sidebar.noSymbols}
                </p>
              )}
            </div>
          )}

          {activePanel === 'bookmarks' && (
            <div className="space-y-1">
              <div className="mb-1.5 flex items-center justify-between px-1">
                <span className="truncate text-[11px]" style={{ color: 'var(--npp-text-subtle)' }}>
                  {fmt(bookmarkEntries.length === 1 ? t.sidebar.bookmarkCountOne : t.sidebar.bookmarkCountMany, {
                    count: bookmarkEntries.length,
                  })}
                </span>
                {bookmarkEntries.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearBookmarks}
                    className="flex items-center gap-1 text-[10px] hover:underline"
                    style={{ color: 'var(--npp-dirty)' }}
                  >
                    <Trash2 className="h-3 w-3" />
                    {t.common.clear}
                  </button>
                )}
              </div>
              {bookmarkEntries.map((bm) => (
                <div
                  key={bm.line}
                  onClick={() => onJumpToLine(activeTab.id, bm.line)}
                  className="group flex cursor-pointer items-center justify-between gap-2 rounded px-2 py-1.5 transition-colors"
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--npp-accent-soft)')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] font-semibold tabular-nums" style={{ color: '#3584e4' }}>
                      {fmt(t.sidebar.linePrefix, { line: bm.line })}
                    </div>
                    <div className="truncate font-mono text-[10px]" style={{ color: 'var(--npp-text-muted)' }}>
                      {bm.preview}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveBookmark(bm.line);
                    }}
                    aria-label={fmt(t.sidebar.removeBookmarkAria, { line: bm.line })}
                    className="rounded p-0.5 opacity-0 group-hover:opacity-75 hover:!opacity-100"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
              {bookmarkEntries.length === 0 && (
                <p className="px-2 py-4 text-[11px] leading-relaxed" style={{ color: 'var(--npp-text-subtle)' }}>
                  {t.sidebar.noBookmarksHint}
                </p>
              )}
            </div>
          )}

          {activePanel === 'workspace' && (
            <WorkspacePanel
              workspaceName={workspaceName}
              workspaceKind={workspaceKind}
              tree={workspaceTree}
              activeTabWorkspacePath={activeTab.workspace?.path ?? null}
              savedLocalWorkspaces={savedLocalWorkspaces}
              busy={workspaceBusy}
              onCreateWorkspace={onCreateWorkspace}
              onOpenWorkspace={onOpenWorkspace}
              onOpenLocalWorkspace={onOpenLocalWorkspace}
              onDeleteLocalWorkspace={onDeleteLocalWorkspace}
              onCloseWorkspace={onCloseWorkspace}
              onRefresh={onRefreshWorkspace}
              onOpenFile={onOpenWorkspaceFile}
              onCreateFile={onWorkspaceCreateFile}
              onCreateFolder={onWorkspaceCreateFolder}
              onRenameEntry={onWorkspaceRenameEntry}
              onDeleteEntry={onWorkspaceDeleteEntry}
            />
          )}

          {activePanel === 'templates' && (
            <TemplatesPanel
              templates={templates}
              onUseTemplate={onUseTemplate}
              onCreateTemplate={onCreateTemplate}
              onEditTemplate={onEditTemplate}
              onDuplicateTemplate={onDuplicateTemplate}
              onDeleteTemplate={onDeleteTemplate}
              onExportTemplates={onExportTemplates}
              onImportTemplates={onImportTemplates}
            />
          )}

          {activePanel === 'ftp' && (
            <FtpPanel
              profiles={ftpProfiles}
              connectedProfile={connectedFtpProfile}
              credentialsByProfile={ftpCredentialsByProfile}
              onSaveProfiles={onSaveFtpProfiles}
              onConnect={onFtpConnect}
              onDisconnect={onFtpDisconnect}
              onOpenRemoteFile={onOpenRemoteFile}
              onNotify={onNotify}
            />
          )}

          {activePanel === 'search' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="truncate text-[11px]" style={{ color: 'var(--npp-text-subtle)' }}>
                  {lastSearchQuery
                    ? `"${lastSearchQuery}" · ${searchMatches.length}`
                    : t.sidebar.noActiveSearch}
                </span>
                {searchMatches.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearSearch}
                    className="text-[10px] hover:underline"
                    style={{ color: 'var(--npp-text-muted)' }}
                  >
                    {t.common.clear}
                  </button>
                )}
              </div>

              {groupedMatches.map((group) => (
                <div key={group.tabId} className="space-y-0.5">
                  <div
                    className="flex items-center justify-between px-1 pt-1 text-[11px] font-semibold"
                    style={{ color: 'var(--npp-accent)' }}
                  >
                    <span className="truncate">{group.tabName}</span>
                    <span className="font-mono text-[10px] tabular-nums opacity-75">
                      {group.items.length}
                    </span>
                  </div>
                  {group.items.map((m, idx) => (
                    <button
                      key={`${m.tabId}-${m.line}-${m.column}-${idx}`}
                      type="button"
                      onClick={() => onJumpToLine(m.tabId, m.line)}
                      className="block w-full rounded px-2 py-1 text-left transition-colors"
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--npp-accent-soft)')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                      <span
                        className="mr-1.5 font-mono text-[10px] font-semibold tabular-nums"
                        style={{ color: 'var(--npp-text-subtle)' }}
                      >
                        L{m.line}:
                      </span>
                      <span className="font-mono text-[10px]" style={{ color: 'var(--npp-text-muted)' }}>
                        {m.preview}
                      </span>
                    </button>
                  ))}
                </div>
              ))}

              {searchMatches.length === 0 && (
                <p className="px-2 py-4 text-[11px] leading-relaxed" style={{ color: 'var(--npp-text-subtle)' }}>
                  {t.sidebar.noSearchHint}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
      )}
    </aside>
  );
};
