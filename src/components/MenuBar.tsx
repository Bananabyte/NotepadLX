import React, { useEffect, useRef, useState } from 'react';
import { Check, Circle, Globe } from 'lucide-react';
import {
  ColorSchemeId,
  EditorSettings,
  EncodingType,
  EolType,
  LanguageId,
} from '../types/editor';
import { LANGUAGES } from '../utils/languages';
import { THEME_OPTIONS } from '../utils/themes';
import { useI18n } from '../i18n/I18nContext';
import { LOCALE_OPTIONS, LocaleId } from '../i18n/types';

export interface MenuBarActions {
  onNewTab: () => void;
  onOpenFiles: () => void;
  onCreateWorkspace: () => void;
  onOpenWorkspace: () => void;
  onCloseWorkspace: () => void;
  onSave: () => void;
  onSaveAs: () => void;
  onSaveAll: () => void;
  onReloadTab: () => void;
  onCloseTab: () => void;
  onCloseAllTabs: () => void;
  onClearRecent: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onSelectAll: () => void;
  onDuplicateLine: () => void;
  onDeleteLine: () => void;
  onMoveLineUp: () => void;
  onMoveLineDown: () => void;
  onToggleComment: () => void;
  onJoinLines: () => void;
  onSortAsc: () => void;
  onSortDesc: () => void;
  onRemoveDuplicates: () => void;
  onRemoveEmpty: () => void;
  onTrimTrailing: () => void;
  onToUpper: () => void;
  onToLower: () => void;
  onToTitle: () => void;
  onTabsToSpaces: () => void;
  onSpacesToTabs: () => void;
  onOpenFind: () => void;
  onOpenReplace: () => void;
  onOpenFindInFiles: () => void;
  onOpenGotoLine: () => void;
  onToggleBookmark: () => void;
  onNextBookmark: () => void;
  onClearBookmarks: () => void;
  onToggleSetting: (key: keyof EditorSettings) => void;
  onSetTheme: (scheme: ColorSchemeId) => void;
  onSetLocale: (next: LocaleId) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
  onToggleSplit: () => void;
  onToggleFocus: () => void;
  onSetLanguage: (lang: LanguageId) => void;
  onAutoDetectLanguage: () => void;
  onSetEncoding: (enc: EncodingType) => void;
  onConvertEol: (eol: EolType) => void;
  onFormatJson: () => void;
  onMinifyJson: () => void;
  onBase64Encode: () => void;
  onBase64Decode: () => void;
  onUrlEncode: () => void;
  onUrlDecode: () => void;
  onOpenStats: () => void;
  onOpenDiff: () => void;
  onOpenHashUuid: () => void;
  onExportHtml: () => void;
  onToggleMacroRecord: () => void;
  onPlayMacro: () => void;
  onOpenFtp: () => void;
  onOpenTemplates: () => void;
  onDownloadDeb: () => void;
  onOpenShortcuts: () => void;
  onOpenAbout: () => void;
}

interface MenuItem {
  label?: string;
  shortcut?: string;
  checked?: boolean;
  disabled?: boolean;
  separator?: boolean;
  swatch?: string;
  danger?: boolean;
  onClick?: () => void;
}

interface MenuBarProps {
  settings: EditorSettings;
  activeLanguage: LanguageId;
  activeEncoding: EncodingType;
  activeEol: EolType;
  splitView: boolean;
  focusMode: boolean;
  isRecordingMacro: boolean;
  hasMacro: boolean;
  hasRecent: boolean;
  hasWorkspace: boolean;
  actions: MenuBarActions;
}

export const MenuBar: React.FC<MenuBarProps> = ({
  settings,
  activeLanguage,
  activeEncoding,
  activeEol,
  splitView,
  focusMode,
  isRecordingMacro,
  hasMacro,
  hasRecent,
  hasWorkspace,
  actions,
}) => {
  const { locale, t } = useI18n();
  const [openMenu, setOpenMenu] = useState<{ id: string; left: number; top: number } | null>(null);
  const [langMenuOpen, setLangMenuOpen] = useState<{ right: number; top: number } | null>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        setLangMenuOpen(null);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setLangMenuOpen(null);
      }
    };
    const handleResize = () => {
      setOpenMenu(null);
      setLangMenuOpen(null);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('resize', handleResize);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const currentLocaleMeta = LOCALE_OPTIONS.find((l) => l.id === locale) ?? LOCALE_OPTIONS[0];
  const spaceKey = t.common.space;

  const menus: Array<{ id: string; label: string; items: MenuItem[]; wide?: boolean }> = [
    {
      id: 'arquivo',
      label: t.menu.file,
      items: [
        { label: t.menu.newTab, shortcut: 'Ctrl+N', onClick: actions.onNewTab },
        { label: t.menu.newFromTemplate, onClick: actions.onOpenTemplates },
        { label: t.menu.openFile, shortcut: 'Ctrl+O', onClick: actions.onOpenFiles },
        { separator: true },
        { label: t.menu.createWorkspace, onClick: actions.onCreateWorkspace },
        { label: t.menu.openWorkspace, onClick: actions.onOpenWorkspace },
        { label: t.menu.closeWorkspace, disabled: !hasWorkspace, onClick: actions.onCloseWorkspace },
        { separator: true },
        { label: t.menu.saveDownload, shortcut: 'Ctrl+S', onClick: actions.onSave },
        { label: t.menu.saveAs, onClick: actions.onSaveAs },
        { label: t.menu.saveAll, shortcut: 'Ctrl+Shift+S', onClick: actions.onSaveAll },
        { label: t.menu.reloadOriginal, onClick: actions.onReloadTab },
        { separator: true },
        { label: t.menu.closeTab, shortcut: 'Ctrl+W', onClick: actions.onCloseTab },
        { label: t.menu.closeAllTabs, danger: true, onClick: actions.onCloseAllTabs },
        { separator: true },
        { label: t.menu.clearRecent, disabled: !hasRecent, onClick: actions.onClearRecent },
      ],
    },
    {
      id: 'editar',
      label: t.menu.edit,
      items: [
        { label: t.menu.undo, shortcut: 'Ctrl+Z', onClick: actions.onUndo },
        { label: t.menu.redo, shortcut: 'Ctrl+Y', onClick: actions.onRedo },
        { label: t.menu.selectAll, shortcut: 'Ctrl+A', onClick: actions.onSelectAll },
        { separator: true },
        { label: t.menu.duplicateLine, shortcut: 'Ctrl+Shift+D', onClick: actions.onDuplicateLine },
        { label: t.menu.deleteLine, onClick: actions.onDeleteLine },
        { label: t.menu.moveLineUp, shortcut: 'Alt+↑', onClick: actions.onMoveLineUp },
        { label: t.menu.moveLineDown, shortcut: 'Alt+↓', onClick: actions.onMoveLineDown },
        { label: t.menu.toggleComment, shortcut: 'Ctrl+/', onClick: actions.onToggleComment },
        { separator: true },
        { label: t.menu.joinLines, onClick: actions.onJoinLines },
        { label: t.menu.sortAsc, onClick: actions.onSortAsc },
        { label: t.menu.sortDesc, onClick: actions.onSortDesc },
        { label: t.menu.removeDuplicates, onClick: actions.onRemoveDuplicates },
        { label: t.menu.removeEmpty, onClick: actions.onRemoveEmpty },
        { label: t.menu.trimTrailing, onClick: actions.onTrimTrailing },
        { separator: true },
        { label: t.menu.toUpper, onClick: actions.onToUpper },
        { label: t.menu.toLower, onClick: actions.onToLower },
        { label: t.menu.toTitle, onClick: actions.onToTitle },
        { separator: true },
        { label: t.menu.tabsToSpaces, onClick: actions.onTabsToSpaces },
        { label: t.menu.spacesToTabs, onClick: actions.onSpacesToTabs },
      ],
    },
    {
      id: 'localizar',
      label: t.menu.search,
      items: [
        { label: t.menu.find, shortcut: 'Ctrl+F', onClick: actions.onOpenFind },
        { label: t.menu.replace, shortcut: 'Ctrl+H', onClick: actions.onOpenReplace },
        { label: t.menu.findInAllTabs, shortcut: 'Ctrl+Shift+F', onClick: actions.onOpenFindInFiles },
        { label: t.menu.gotoLine, shortcut: 'Ctrl+G', onClick: actions.onOpenGotoLine },
        { separator: true },
        { label: t.menu.toggleBookmark, shortcut: 'Ctrl+F2', onClick: actions.onToggleBookmark },
        { label: t.menu.nextBookmark, shortcut: 'F2', onClick: actions.onNextBookmark },
        { label: t.menu.clearBookmarks, onClick: actions.onClearBookmarks },
      ],
    },
    {
      id: 'visualizar',
      label: t.menu.view,
      wide: true,
      items: [
        { label: t.menu.sidebar, checked: settings.showSidebar, onClick: () => actions.onToggleSetting('showSidebar') },
        { label: t.menu.toolbar, checked: settings.showToolbar, onClick: () => actions.onToggleSetting('showToolbar') },
        { label: t.menu.minimap, checked: settings.showMinimap, onClick: () => actions.onToggleSetting('showMinimap') },
        { label: t.menu.statusBar, checked: settings.showStatusBar, onClick: () => actions.onToggleSetting('showStatusBar') },
        { separator: true },
        { label: t.menu.splitView, shortcut: 'Ctrl+\\', checked: splitView, onClick: actions.onToggleSplit },
        { label: t.menu.focusMode, shortcut: 'F11', checked: focusMode, onClick: actions.onToggleFocus },
        { separator: true },
        { label: t.menu.wordWrap, checked: settings.wordWrap, onClick: () => actions.onToggleSetting('wordWrap') },
        { label: t.menu.showWhitespace, checked: settings.showWhitespace, onClick: () => actions.onToggleSetting('showWhitespace') },
        { label: t.menu.lineNumbers, checked: settings.showLineNumbers, onClick: () => actions.onToggleSetting('showLineNumbers') },
        { label: t.menu.codeFolding, checked: settings.codeFolding, onClick: () => actions.onToggleSetting('codeFolding') },
        { label: t.menu.autocomplete, shortcut: `Ctrl+${spaceKey}`, checked: settings.autocomplete, onClick: () => actions.onToggleSetting('autocomplete') },
        { label: t.menu.highlightActiveLine, checked: settings.highlightActiveLine, onClick: () => actions.onToggleSetting('highlightActiveLine') },
        { separator: true },
        { label: t.menu.zoomIn, shortcut: 'Ctrl++', onClick: actions.onZoomIn },
        { label: t.menu.zoomOut, shortcut: 'Ctrl+-', onClick: actions.onZoomOut },
        { label: t.menu.zoomReset, shortcut: 'Ctrl+0', onClick: actions.onZoomReset },
        { separator: true },
        ...THEME_OPTIONS.map((th) => ({
          label: `${t.menu.themePrefix}: ${t.themes[th.id]}`,
          checked: settings.colorScheme === th.id,
          swatch: th.accent,
          onClick: () => actions.onSetTheme(th.id),
        })),
        { separator: true },
        ...LOCALE_OPTIONS.map((loc) => ({
          label: `${t.menu.uiLanguage}: ${loc.label}`,
          checked: locale === loc.id,
          onClick: () => actions.onSetLocale(loc.id),
        })),
      ],
    },
    {
      id: 'linguagem',
      label: t.menu.language,
      items: [
        { label: t.menu.autoDetectLang, onClick: actions.onAutoDetectLanguage },
        { separator: true },
        ...LANGUAGES.map((lang) => ({
          label: lang.id === 'plaintext' ? t.languages.plaintext : lang.label,
          checked: activeLanguage === lang.id,
          onClick: () => actions.onSetLanguage(lang.id),
        })),
      ],
    },
    {
      id: 'codificacao',
      label: t.menu.encoding,
      items: [
        ...(['UTF-8', 'UTF-8-BOM', 'ISO-8859-1', 'ASCII'] as EncodingType[]).map((enc) => ({
          label: enc,
          checked: activeEncoding === enc,
          onClick: () => actions.onSetEncoding(enc),
        })),
        { separator: true },
        { label: t.menu.convertLF, checked: activeEol === 'LF', onClick: () => actions.onConvertEol('LF') },
        { label: t.menu.convertCRLF, checked: activeEol === 'CRLF', onClick: () => actions.onConvertEol('CRLF') },
        { label: t.menu.convertCR, checked: activeEol === 'CR', onClick: () => actions.onConvertEol('CR') },
      ],
    },
    {
      id: 'ferramentas',
      label: t.menu.tools,
      items: [
        { label: t.menu.formatJson, onClick: actions.onFormatJson },
        { label: t.menu.minifyJson, onClick: actions.onMinifyJson },
        { separator: true },
        { label: t.menu.base64Encode, onClick: actions.onBase64Encode },
        { label: t.menu.base64Decode, onClick: actions.onBase64Decode },
        { label: t.menu.urlEncode, onClick: actions.onUrlEncode },
        { label: t.menu.urlDecode, onClick: actions.onUrlDecode },
        { separator: true },
        { label: t.menu.diffTabs, onClick: actions.onOpenDiff },
        { label: t.menu.ftpPanel, onClick: actions.onOpenFtp },
        { label: t.menu.templatesPanel, onClick: actions.onOpenTemplates },
        { label: t.menu.stats, onClick: actions.onOpenStats },
        { label: t.menu.hashUuid, onClick: actions.onOpenHashUuid },
        { label: t.menu.exportHtml, onClick: actions.onExportHtml },
        { separator: true },
        {
          label: isRecordingMacro ? t.menu.stopMacro : t.menu.recordMacro,
          onClick: actions.onToggleMacroRecord,
        },
        {
          label: t.menu.playMacro,
          disabled: !hasMacro || isRecordingMacro,
          onClick: actions.onPlayMacro,
        },
      ],
    },
    {
      id: 'ajuda',
      label: t.menu.help,
      items: [
        { label: t.menu.shortcuts, onClick: actions.onOpenShortcuts },
        { label: t.menu.downloadDeb, onClick: actions.onDownloadDeb },
        { separator: true },
        { label: t.menu.about, onClick: actions.onOpenAbout },
      ],
    },
  ];

  return (
    <div
      ref={barRef}
      className="flex h-8 shrink-0 items-center justify-between border-b px-2 text-xs"
      style={{
        backgroundColor: 'var(--npp-chrome)',
        borderColor: 'var(--npp-border-subtle)',
        color: 'var(--npp-text)',
      }}
    >
      <div className="flex min-w-0 items-center gap-0.5 overflow-x-auto">
        <div
          className="mr-2 flex shrink-0 items-center gap-1.5 pr-2 font-semibold tracking-tight whitespace-nowrap"
          style={{ borderRight: '1px solid var(--npp-border)' }}
        >
          <img
            src="/favicon.svg"
            alt=""
            width={18}
            height={16}
            aria-hidden="true"
            className="shrink-0 object-contain"
          />
          <span>NotepadLX</span>
        </div>

        {menus.map((menu) => {
          const isOpen = openMenu?.id === menu.id;
          return (
            <div key={menu.id} className="relative shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  setLangMenuOpen(null);
                  setOpenMenu(
                    isOpen
                      ? null
                      : {
                          id: menu.id,
                          left: Math.min(rect.left, window.innerWidth - 280),
                          top: rect.bottom + 2,
                        }
                  );
                }}
                onMouseEnter={(e) => {
                  if (openMenu && openMenu.id !== menu.id) {
                    const rect = e.currentTarget.getBoundingClientRect();
                    setOpenMenu({
                      id: menu.id,
                      left: Math.min(rect.left, window.innerWidth - 280),
                      top: rect.bottom + 2,
                    });
                  }
                }}
                className="rounded px-2 py-1 font-medium whitespace-nowrap transition-colors duration-100"
                style={{
                  backgroundColor: isOpen ? 'var(--npp-surface-alt)' : 'transparent',
                  color: isOpen ? 'var(--npp-text)' : 'var(--npp-text-muted)',
                }}
              >
                {menu.label}
              </button>

              {isOpen && openMenu && (
                <div
                  className={`animate-npp-pop fixed z-50 max-h-[75vh] overflow-y-auto rounded-md border py-1 shadow-xl ${
                    menu.wide ? 'w-72' : 'w-64'
                  }`}
                  style={{
                    left: `${Math.max(8, openMenu.left)}px`,
                    top: `${openMenu.top}px`,
                    backgroundColor: 'var(--npp-chrome)',
                    borderColor: 'var(--npp-border)',
                    color: 'var(--npp-text)',
                  }}
                >
                  {menu.items.map((item, idx) =>
                    item.separator ? (
                      <div
                        key={`sep-${idx}`}
                        className="my-1 border-t"
                        style={{ borderColor: 'var(--npp-border-subtle)' }}
                      />
                    ) : (
                      <button
                        key={`${menu.id}-${item.label}-${idx}`}
                        type="button"
                        disabled={item.disabled}
                        onClick={() => {
                          if (item.disabled) return;
                          setOpenMenu(null);
                          item.onClick?.();
                        }}
                        className="flex w-full items-center justify-between gap-4 px-2.5 py-1.5 text-left text-xs transition-colors duration-100 disabled:cursor-not-allowed disabled:opacity-40"
                        style={{
                          color: item.danger ? 'var(--npp-dirty)' : 'var(--npp-text)',
                        }}
                        onMouseEnter={(e) => {
                          if (!item.disabled) {
                            e.currentTarget.style.backgroundColor = 'var(--npp-accent-soft)';
                          }
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'transparent';
                        }}
                      >
                        <span className="flex min-w-0 items-center gap-2 truncate">
                          <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center">
                            {item.checked ? (
                              <Check className="h-3.5 w-3.5" style={{ color: 'var(--npp-accent)' }} />
                            ) : item.swatch ? (
                              <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: item.swatch }}
                              />
                            ) : null}
                          </span>
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.shortcut && (
                          <span
                            className="shrink-0 font-mono text-[10px] tabular-nums"
                            style={{ color: 'var(--npp-text-subtle)' }}
                          >
                            {item.shortcut}
                          </span>
                        )}
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {isRecordingMacro && (
          <button
            type="button"
            onClick={actions.onToggleMacroRecord}
            className="flex shrink-0 items-center gap-1.5 rounded px-2 py-0.5 text-[11px] font-medium whitespace-nowrap"
            style={{
              backgroundColor: 'rgba(224, 108, 117, 0.16)',
              color: 'var(--npp-dirty)',
            }}
          >
            <Circle className="h-2.5 w-2.5 fill-current" />
            {t.menu.recordingMacroBadge}
          </button>
        )}

        <div className="relative shrink-0">
          <button
            type="button"
            title={t.menu.uiLanguage}
            aria-label={t.menu.uiLanguage}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              setOpenMenu(null);
              setLangMenuOpen(
                langMenuOpen
                  ? null
                  : {
                      right: Math.max(8, window.innerWidth - rect.right),
                      top: rect.bottom + 2,
                    }
              );
            }}
            className="flex items-center gap-1 rounded px-1.5 py-1 font-mono text-[11px] font-medium whitespace-nowrap transition-colors duration-100"
            style={{
              backgroundColor: langMenuOpen ? 'var(--npp-surface-alt)' : 'transparent',
              color: langMenuOpen ? 'var(--npp-text)' : 'var(--npp-text-muted)',
            }}
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{currentLocaleMeta.shortLabel}</span>
          </button>

          {langMenuOpen && (
            <div
              className="animate-npp-pop fixed z-50 w-44 rounded-md border py-1 shadow-xl"
              style={{
                right: `${langMenuOpen.right}px`,
                top: `${langMenuOpen.top}px`,
                backgroundColor: 'var(--npp-chrome)',
                borderColor: 'var(--npp-border)',
                color: 'var(--npp-text)',
              }}
            >
              {LOCALE_OPTIONS.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => {
                    setLangMenuOpen(null);
                    actions.onSetLocale(loc.id);
                  }}
                  className="flex w-full items-center justify-between px-2.5 py-1.5 text-left text-xs transition-colors"
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'var(--npp-accent-soft)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }}
                >
                  <span className="flex items-center gap-2">
                    <span className="flex h-3.5 w-3.5 items-center justify-center">
                      {locale === loc.id && (
                        <Check className="h-3.5 w-3.5" style={{ color: 'var(--npp-accent)' }} />
                      )}
                    </span>
                    <span>{loc.label}</span>
                  </span>
                  <span
                    className="font-mono text-[10px]"
                    style={{ color: 'var(--npp-text-subtle)' }}
                  >
                    {loc.shortLabel}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
