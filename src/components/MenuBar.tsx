import React, { useEffect, useRef, useState } from 'react';
import { Check, Circle } from 'lucide-react';
import {
  ColorSchemeId,
  EditorSettings,
  EncodingType,
  EolType,
  LanguageId,
} from '../types/editor';
import { LANGUAGES } from '../utils/languages';
import { THEME_OPTIONS } from '../utils/themes';

export interface MenuBarActions {
  onNewTab: () => void;
  onOpenFiles: () => void;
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
  actions,
}) => {
  const [openMenu, setOpenMenu] = useState<{ id: string; left: number; top: number } | null>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    const handleResize = () => setOpenMenu(null);
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('resize', handleResize);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const menus: Array<{ id: string; label: string; items: MenuItem[]; wide?: boolean }> = [
    {
      id: 'arquivo',
      label: 'Arquivo',
      items: [
        { label: 'Novo', shortcut: 'Ctrl+N', onClick: actions.onNewTab },
        { label: 'Abrir arquivo...', shortcut: 'Ctrl+O', onClick: actions.onOpenFiles },
        { separator: true },
        { label: 'Salvar / Baixar', shortcut: 'Ctrl+S', onClick: actions.onSave },
        { label: 'Salvar como...', onClick: actions.onSaveAs },
        { label: 'Salvar tudo', shortcut: 'Ctrl+Shift+S', onClick: actions.onSaveAll },
        { label: 'Recarregar original', onClick: actions.onReloadTab },
        { separator: true },
        { label: 'Fechar aba', shortcut: 'Ctrl+W', onClick: actions.onCloseTab },
        { label: 'Fechar todas as abas', danger: true, onClick: actions.onCloseAllTabs },
        { separator: true },
        { label: 'Limpar lista de recentes', disabled: !hasRecent, onClick: actions.onClearRecent },
      ],
    },
    {
      id: 'editar',
      label: 'Editar',
      items: [
        { label: 'Desfazer', shortcut: 'Ctrl+Z', onClick: actions.onUndo },
        { label: 'Refazer', shortcut: 'Ctrl+Y', onClick: actions.onRedo },
        { label: 'Selecionar tudo', shortcut: 'Ctrl+A', onClick: actions.onSelectAll },
        { separator: true },
        { label: 'Duplicar linha', shortcut: 'Ctrl+Shift+D', onClick: actions.onDuplicateLine },
        { label: 'Remover linha', onClick: actions.onDeleteLine },
        { label: 'Mover linha acima', shortcut: 'Alt+↑', onClick: actions.onMoveLineUp },
        { label: 'Mover linha abaixo', shortcut: 'Alt+↓', onClick: actions.onMoveLineDown },
        { label: 'Comentar / descomentar', shortcut: 'Ctrl+/', onClick: actions.onToggleComment },
        { separator: true },
        { label: 'Juntar linhas', onClick: actions.onJoinLines },
        { label: 'Ordenar linhas (A → Z)', onClick: actions.onSortAsc },
        { label: 'Ordenar linhas (Z → A)', onClick: actions.onSortDesc },
        { label: 'Remover linhas duplicadas', onClick: actions.onRemoveDuplicates },
        { label: 'Remover linhas vazias', onClick: actions.onRemoveEmpty },
        { label: 'Aparar espaços à direita', onClick: actions.onTrimTrailing },
        { separator: true },
        { label: 'MAIÚSCULAS', onClick: actions.onToUpper },
        { label: 'minúsculas', onClick: actions.onToLower },
        { label: 'Primeira Letra Maiúscula', onClick: actions.onToTitle },
        { separator: true },
        { label: 'Converter TABs em espaços', onClick: actions.onTabsToSpaces },
        { label: 'Converter espaços em TABs', onClick: actions.onSpacesToTabs },
      ],
    },
    {
      id: 'localizar',
      label: 'Localizar',
      items: [
        { label: 'Localizar...', shortcut: 'Ctrl+F', onClick: actions.onOpenFind },
        { label: 'Substituir...', shortcut: 'Ctrl+H', onClick: actions.onOpenReplace },
        { label: 'Localizar em todas as abas...', shortcut: 'Ctrl+Shift+F', onClick: actions.onOpenFindInFiles },
        { label: 'Ir para linha...', shortcut: 'Ctrl+G', onClick: actions.onOpenGotoLine },
        { separator: true },
        { label: 'Alternar marcador na linha', shortcut: 'Ctrl+F2', onClick: actions.onToggleBookmark },
        { label: 'Próximo marcador', shortcut: 'F2', onClick: actions.onNextBookmark },
        { label: 'Limpar marcadores da aba', onClick: actions.onClearBookmarks },
      ],
    },
    {
      id: 'visualizar',
      label: 'Visualizar',
      wide: true,
      items: [
        { label: 'Painel lateral', checked: settings.showSidebar, onClick: () => actions.onToggleSetting('showSidebar') },
        { label: 'Barra de ferramentas', checked: settings.showToolbar, onClick: () => actions.onToggleSetting('showToolbar') },
        { label: 'Mapa do documento', checked: settings.showMinimap, onClick: () => actions.onToggleSetting('showMinimap') },
        { label: 'Barra de status', checked: settings.showStatusBar, onClick: () => actions.onToggleSetting('showStatusBar') },
        { separator: true },
        { label: 'Vista dividida', shortcut: 'Ctrl+\\', checked: splitView, onClick: actions.onToggleSplit },
        { label: 'Modo foco (tela cheia)', shortcut: 'F11', checked: focusMode, onClick: actions.onToggleFocus },
        { separator: true },
        { label: 'Quebra de linha automática', checked: settings.wordWrap, onClick: () => actions.onToggleSetting('wordWrap') },
        { label: 'Mostrar espaços e EOL (¶)', checked: settings.showWhitespace, onClick: () => actions.onToggleSetting('showWhitespace') },
        { label: 'Números de linha', checked: settings.showLineNumbers, onClick: () => actions.onToggleSetting('showLineNumbers') },
        { label: 'Dobramento de código', checked: settings.codeFolding, onClick: () => actions.onToggleSetting('codeFolding') },
        { label: 'Destacar linha ativa', checked: settings.highlightActiveLine, onClick: () => actions.onToggleSetting('highlightActiveLine') },
        { separator: true },
        { label: 'Aumentar zoom', shortcut: 'Ctrl++', onClick: actions.onZoomIn },
        { label: 'Diminuir zoom', shortcut: 'Ctrl+-', onClick: actions.onZoomOut },
        { label: 'Restaurar zoom (100%)', shortcut: 'Ctrl+0', onClick: actions.onZoomReset },
        { separator: true },
        ...THEME_OPTIONS.map((t) => ({
          label: `Tema: ${t.label}`,
          checked: settings.colorScheme === t.id,
          swatch: t.accent,
          onClick: () => actions.onSetTheme(t.id),
        })),
      ],
    },
    {
      id: 'linguagem',
      label: 'Linguagem',
      items: [
        { label: 'Auto-detectar pela extensão', onClick: actions.onAutoDetectLanguage },
        { separator: true },
        ...LANGUAGES.map((lang) => ({
          label: lang.label,
          checked: activeLanguage === lang.id,
          onClick: () => actions.onSetLanguage(lang.id),
        })),
      ],
    },
    {
      id: 'codificacao',
      label: 'Codificação',
      items: [
        ...(['UTF-8', 'UTF-8-BOM', 'ISO-8859-1', 'ASCII'] as EncodingType[]).map((enc) => ({
          label: enc,
          checked: activeEncoding === enc,
          onClick: () => actions.onSetEncoding(enc),
        })),
        { separator: true },
        { label: 'Converter para Unix (LF)', checked: activeEol === 'LF', onClick: () => actions.onConvertEol('LF') },
        { label: 'Converter para Windows (CRLF)', checked: activeEol === 'CRLF', onClick: () => actions.onConvertEol('CRLF') },
        { label: 'Converter para Mac (CR)', checked: activeEol === 'CR', onClick: () => actions.onConvertEol('CR') },
      ],
    },
    {
      id: 'ferramentas',
      label: 'Ferramentas',
      items: [
        { label: 'Formatar JSON', onClick: actions.onFormatJson },
        { label: 'Minificar JSON', onClick: actions.onMinifyJson },
        { separator: true },
        { label: 'Codificar Base64', onClick: actions.onBase64Encode },
        { label: 'Decodificar Base64', onClick: actions.onBase64Decode },
        { label: 'Codificar URL', onClick: actions.onUrlEncode },
        { label: 'Decodificar URL', onClick: actions.onUrlDecode },
        { separator: true },
        { label: 'Comparar duas abas (Diff)...', onClick: actions.onOpenDiff },
        { label: 'Estatísticas do documento...', onClick: actions.onOpenStats },
        { label: 'Gerador SHA-256 / UUID...', onClick: actions.onOpenHashUuid },
        { label: 'Exportar como HTML...', onClick: actions.onExportHtml },
        { separator: true },
        {
          label: isRecordingMacro ? 'Parar gravação de macro' : 'Gravar macro',
          onClick: actions.onToggleMacroRecord,
        },
        {
          label: 'Reproduzir última macro',
          disabled: !hasMacro || isRecordingMacro,
          onClick: actions.onPlayMacro,
        },
      ],
    },
    {
      id: 'ajuda',
      label: 'Ajuda',
      items: [
        { label: 'Atalhos de teclado...', onClick: actions.onOpenShortcuts },
        {
          label: 'Baixar pacote .deb (Linux)',
          onClick: () => {
            const link = document.createElement('a');
            link.href = '/downloads/notepadlx_1.0.0_all.deb';
            link.download = 'notepadlx_1.0.0_all.deb';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
          },
        },
        { separator: true },
        { label: 'Sobre e instalação no Linux...', onClick: actions.onOpenAbout },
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
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect x="3" y="3" width="18" height="18" rx="4" fill="var(--npp-accent)" />
            <path d="M8 8v8l4-5 4 5V8" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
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
                  setOpenMenu(
                    isOpen
                      ? null
                      : {
                          id: menu.id,
                          left: Math.min(rect.left, window.innerWidth - 268),
                          top: rect.bottom + 2,
                        }
                  );
                }}
                onMouseEnter={(e) => {
                  if (openMenu && openMenu.id !== menu.id) {
                    const rect = e.currentTarget.getBoundingClientRect();
                    setOpenMenu({
                      id: menu.id,
                      left: Math.min(rect.left, window.innerWidth - 268),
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
                    menu.wide ? 'w-64' : 'w-60'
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
          Gravando macro
        </button>
      )}
    </div>
  );
};
