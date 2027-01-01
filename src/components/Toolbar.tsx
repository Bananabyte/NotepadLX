import React from 'react';
import {
  Bookmark,
  Columns2,
  FilePlus2,
  FolderOpen,
  FolderTree,
  GitCompareArrows,
  Map as MapIcon,
  Moon,
  PanelLeft,
  Pilcrow,
  Play,
  Redo2,
  Replace,
  Save,
  SaveAll,
  Search,
  Server,
  Square,
  Sun,
  Undo2,
  WrapText,
  X,
  ZoomIn,
  ZoomOut,
  CircleDot,
} from 'lucide-react';
import { EditorSettings } from '../types/editor';
import { isSchemeDark } from '../utils/themes';
import { useI18n } from '../i18n/I18nContext';

interface ToolbarProps {
  settings: EditorSettings;
  splitView: boolean;
  isRecordingMacro: boolean;
  hasMacro: boolean;
  dirtyCount: number;
  onNewTab: () => void;
  onOpenFiles: () => void;
  onSave: () => void;
  onSaveAll: () => void;
  onCloseTab: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onOpenFind: () => void;
  onOpenReplace: () => void;
  onToggleWordWrap: () => void;
  onToggleWhitespace: () => void;
  onToggleSidebar: () => void;
  onToggleWorkspace: () => void;
  onToggleFtp: () => void;
  onToggleMinimap: () => void;
  onToggleSplit: () => void;
  onOpenDiff: () => void;
  onToggleBookmark: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onToggleMacroRecord: () => void;
  onPlayMacro: () => void;
  onQuickToggleTheme: () => void;
}

interface ToolBtnProps {
  title: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  danger?: boolean;
  badge?: number;
  children: React.ReactNode;
}

const ToolBtn: React.FC<ToolBtnProps> = ({
  title,
  onClick,
  active,
  disabled,
  danger,
  badge,
  children,
}) => (
  <button
    type="button"
    title={title}
    aria-label={title}
    disabled={disabled}
    onClick={onClick}
    className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded transition-colors duration-100 disabled:cursor-not-allowed disabled:opacity-35"
    style={{
      backgroundColor: active
        ? 'var(--npp-accent-soft)'
        : danger
          ? 'rgba(224, 108, 117, 0.16)'
          : 'transparent',
      color: active
        ? 'var(--npp-accent)'
        : danger
          ? 'var(--npp-dirty)'
          : 'var(--npp-text-muted)',
    }}
    onMouseEnter={(e) => {
      if (!disabled && !active && !danger) {
        e.currentTarget.style.backgroundColor = 'var(--npp-surface-alt)';
        e.currentTarget.style.color = 'var(--npp-text)';
      }
    }}
    onMouseLeave={(e) => {
      if (!active && !danger) {
        e.currentTarget.style.backgroundColor = 'transparent';
        e.currentTarget.style.color = 'var(--npp-text-muted)';
      }
    }}
  >
    {children}
    {typeof badge === 'number' && badge > 0 && (
      <span
        className="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full px-0.5 font-mono text-[9px] font-semibold tabular-nums text-white"
        style={{ backgroundColor: 'var(--npp-dirty)' }}
      >
        {badge}
      </span>
    )}
  </button>
);

const Divider = () => (
  <span
    className="mx-1 h-4 w-px shrink-0"
    style={{ backgroundColor: 'var(--npp-border)' }}
  />
);

export const Toolbar: React.FC<ToolbarProps> = ({
  settings,
  splitView,
  isRecordingMacro,
  hasMacro,
  dirtyCount,
  onNewTab,
  onOpenFiles,
  onSave,
  onSaveAll,
  onCloseTab,
  onUndo,
  onRedo,
  onOpenFind,
  onOpenReplace,
  onToggleWordWrap,
  onToggleWhitespace,
  onToggleSidebar,
  onToggleWorkspace,
  onToggleFtp,
  onToggleMinimap,
  onToggleSplit,
  onOpenDiff,
  onToggleBookmark,
  onZoomIn,
  onZoomOut,
  onToggleMacroRecord,
  onPlayMacro,
  onQuickToggleTheme,
}) => {
  const { t } = useI18n();
  const dark = isSchemeDark(settings.colorScheme);

  return (
    <div
      className="flex h-9 shrink-0 items-center gap-0.5 overflow-x-auto border-b px-2"
      style={{
        backgroundColor: 'var(--npp-chrome)',
        borderColor: 'var(--npp-border)',
      }}
    >
      <ToolBtn title={t.toolbar.newFile} onClick={onNewTab}>
        <FilePlus2 className="h-4 w-4" />
      </ToolBtn>
      <ToolBtn title={t.toolbar.openFile} onClick={onOpenFiles}>
        <FolderOpen className="h-4 w-4" />
      </ToolBtn>
      <ToolBtn
        title={t.toolbar.workspace}
        active={settings.showSidebar && settings.sidebarTab === 'workspace'}
        onClick={onToggleWorkspace}
      >
        <FolderTree className="h-4 w-4" />
      </ToolBtn>
      <ToolBtn title={t.toolbar.saveTab} onClick={onSave}>
        <Save className="h-4 w-4" />
      </ToolBtn>
      <ToolBtn title={t.toolbar.saveAll} onClick={onSaveAll} badge={dirtyCount}>
        <SaveAll className="h-4 w-4" />
      </ToolBtn>
      <ToolBtn title={t.toolbar.closeTab} onClick={onCloseTab}>
        <X className="h-4 w-4" />
      </ToolBtn>

      <Divider />

      <ToolBtn title={t.toolbar.undo} onClick={onUndo}>
        <Undo2 className="h-4 w-4" />
      </ToolBtn>
      <ToolBtn title={t.toolbar.redo} onClick={onRedo}>
        <Redo2 className="h-4 w-4" />
      </ToolBtn>

      <Divider />

      <ToolBtn title={t.toolbar.find} onClick={onOpenFind}>
        <Search className="h-4 w-4" />
      </ToolBtn>
      <ToolBtn title={t.toolbar.replace} onClick={onOpenReplace}>
        <Replace className="h-4 w-4" />
      </ToolBtn>
      <ToolBtn title={t.toolbar.bookmark} onClick={onToggleBookmark}>
        <Bookmark className="h-4 w-4" />
      </ToolBtn>

      <Divider />

      <ToolBtn
        title={t.toolbar.wordWrap}
        active={settings.wordWrap}
        onClick={onToggleWordWrap}
      >
        <WrapText className="h-4 w-4" />
      </ToolBtn>
      <ToolBtn
        title={t.toolbar.whitespace}
        active={settings.showWhitespace}
        onClick={onToggleWhitespace}
      >
        <Pilcrow className="h-4 w-4" />
      </ToolBtn>
      <ToolBtn
        title={t.toolbar.sidebar}
        active={settings.showSidebar}
        onClick={onToggleSidebar}
      >
        <PanelLeft className="h-4 w-4" />
      </ToolBtn>
      <ToolBtn
        title={t.toolbar.ftp}
        active={settings.showSidebar && settings.sidebarTab === 'ftp'}
        onClick={onToggleFtp}
      >
        <Server className="h-4 w-4" />
      </ToolBtn>
      <ToolBtn
        title={t.toolbar.minimap}
        active={settings.showMinimap}
        onClick={onToggleMinimap}
      >
        <MapIcon className="h-4 w-4" />
      </ToolBtn>

      <Divider />

      <ToolBtn
        title={t.toolbar.splitView}
        active={splitView}
        onClick={onToggleSplit}
      >
        <Columns2 className="h-4 w-4" />
      </ToolBtn>
      <ToolBtn title={t.toolbar.diff} onClick={onOpenDiff}>
        <GitCompareArrows className="h-4 w-4" />
      </ToolBtn>

      <Divider />

      <ToolBtn title={t.toolbar.zoomOut} onClick={onZoomOut}>
        <ZoomOut className="h-4 w-4" />
      </ToolBtn>
      <ToolBtn title={t.toolbar.zoomIn} onClick={onZoomIn}>
        <ZoomIn className="h-4 w-4" />
      </ToolBtn>

      <Divider />

      <ToolBtn
        title={isRecordingMacro ? t.toolbar.stopMacro : t.toolbar.recordMacro}
        danger={isRecordingMacro}
        onClick={onToggleMacroRecord}
      >
        {isRecordingMacro ? <Square className="h-3.5 w-3.5 fill-current" /> : <CircleDot className="h-4 w-4" />}
      </ToolBtn>
      <ToolBtn
        title={t.toolbar.playMacro}
        disabled={!hasMacro || isRecordingMacro}
        onClick={onPlayMacro}
      >
        <Play className="h-3.5 w-3.5" />
      </ToolBtn>

      <div className="flex-1" />

      <ToolBtn
        title={dark ? t.toolbar.switchToLight : t.toolbar.switchToDark}
        onClick={onQuickToggleTheme}
      >
        {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </ToolBtn>
    </div>
  );
};
