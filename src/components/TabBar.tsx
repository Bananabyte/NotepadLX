import React, { useEffect, useState } from 'react';
import { Copy, GitCompareArrows, Pencil, Plus, X } from 'lucide-react';
import { EditorTab } from '../types/editor';
import { getLanguageMeta } from '../utils/languages';
import { useI18n } from '../i18n/I18nContext';

interface TabBarProps {
  tabs: EditorTab[];
  activeTabId: string;
  secondaryTabId?: string | null;
  compact?: boolean;
  onSelect: (id: string) => void;
  onClose: (id: string) => void;
  onCloseOthers: (id: string) => void;
  onCloseRight: (id: string) => void;
  onDuplicate: (id: string) => void;
  onRename: (id: string) => void;
  onCompareWith: (id: string) => void;
  onReorder: (fromId: string, toId: string) => void;
  onNewTab: () => void;
}

export const TabBar: React.FC<TabBarProps> = ({
  tabs,
  activeTabId,
  compact,
  onSelect,
  onClose,
  onCloseOthers,
  onCloseRight,
  onDuplicate,
  onRename,
  onCompareWith,
  onReorder,
  onNewTab,
}) => {
  const { t, fmt } = useI18n();
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; tabId: string } | null>(null);

  useEffect(() => {
    const close = () => setCtxMenu(null);
    if (ctxMenu) {
      document.addEventListener('click', close);
      document.addEventListener('contextmenu', close);
    }
    return () => {
      document.removeEventListener('click', close);
      document.removeEventListener('contextmenu', close);
    };
  }, [ctxMenu]);

  return (
    <div
      className="flex h-8 shrink-0 items-end overflow-x-auto border-b px-1"
      style={{
        backgroundColor: 'var(--npp-inactive-tab)',
        borderColor: 'var(--npp-border)',
      }}
    >
      <div className="flex h-full min-w-0 items-end gap-0.5">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTabId;
          const isDirty = tab.content !== tab.savedContent;
          const isDragOver = dragOverId === tab.id && dragId !== tab.id;
          const meta = getLanguageMeta(tab.language);

          return (
            <div
              key={tab.id}
              draggable={!compact}
              onDragStart={(e) => {
                setDragId(tab.id);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', tab.id);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragId && dragId !== tab.id) setDragOverId(tab.id);
              }}
              onDragLeave={() => {
                if (dragOverId === tab.id) setDragOverId(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                const from = dragId || e.dataTransfer.getData('text/plain');
                if (from && from !== tab.id) onReorder(from, tab.id);
                setDragId(null);
                setDragOverId(null);
              }}
              onDragEnd={() => {
                setDragId(null);
                setDragOverId(null);
              }}
              onClick={() => onSelect(tab.id)}
              onAuxClick={(e) => {
                if (e.button === 1) {
                  e.preventDefault();
                  onClose(tab.id);
                }
              }}
              onDoubleClick={() => onRename(tab.id)}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setCtxMenu({ x: e.clientX, y: e.clientY, tabId: tab.id });
              }}
              title={`${tab.name}${tab.remote ? ` (${tab.remote.protocol.toUpperCase()} ${tab.remote.host}:${tab.remote.remotePath})` : ''}${isDirty ? t.tabs.unsavedSuffix : ''} — ${meta.id === 'plaintext' ? t.languages.plaintext : meta.label}`}
              className="group relative flex h-[30px] max-w-[200px] shrink-0 cursor-pointer items-center gap-1.5 rounded-t border-x border-t px-2.5 text-xs transition-colors duration-100"
              style={{
                backgroundColor: isActive ? 'var(--npp-active-tab)' : 'transparent',
                borderColor: isActive ? 'var(--npp-border)' : 'transparent',
                borderTopColor: isActive ? 'var(--npp-accent)' : 'transparent',
                borderTopWidth: isActive ? '2px' : '1px',
                borderBottomColor: isActive ? 'var(--npp-active-tab)' : 'transparent',
                color: isActive ? 'var(--npp-text)' : 'var(--npp-text-muted)',
                marginBottom: isActive ? '-1px' : '0px',
                boxShadow: isDragOver ? 'inset 2px 0 0 var(--npp-accent)' : undefined,
              }}
            >
              <span
                className="shrink-0 font-mono text-[9px] font-semibold"
                style={{
                  color: isDirty ? 'var(--npp-dirty)' : isActive ? 'var(--npp-accent)' : 'var(--npp-text-subtle)',
                }}
              >
                {tab.remote ? tab.remote.protocol.toUpperCase() : meta.shortLabel}
              </span>
              <span className="truncate whitespace-nowrap font-medium">
                {tab.name}
              </span>
              {isDirty && (
                <span
                  className="shrink-0 text-xs font-bold leading-none"
                  style={{ color: 'var(--npp-dirty)' }}
                  title={t.tabs.unsavedChanges}
                >
                  •
                </span>
              )}
              {!compact && (
                <button
                  type="button"
                  aria-label={fmt(t.tabs.closeTabAria, { name: tab.name })}
                  onClick={(e) => {
                    e.stopPropagation();
                    onClose(tab.id);
                  }}
                  className="ml-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded opacity-60 transition-opacity hover:opacity-100"
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'var(--npp-surface-alt)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }}
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {!compact && (
        <button
          type="button"
          onClick={onNewTab}
          title={t.tabs.newTabTitle}
          aria-label={t.tabs.newTabAria}
          className="ml-1 mb-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded transition-colors"
          style={{ color: 'var(--npp-text-muted)' }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--npp-surface-alt)';
            e.currentTarget.style.color = 'var(--npp-text)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent';
            e.currentTarget.style.color = 'var(--npp-text-muted)';
          }}
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      )}

      {ctxMenu && (
        <div
          className="animate-npp-pop fixed z-50 w-52 rounded-md border py-1 text-xs shadow-xl"
          style={{
            left: Math.min(ctxMenu.x, window.innerWidth - 220),
            top: Math.min(ctxMenu.y, window.innerHeight - 240),
            backgroundColor: 'var(--npp-chrome)',
            borderColor: 'var(--npp-border)',
            color: 'var(--npp-text)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {[
            { label: t.tabs.renameTab, icon: <Pencil className="h-3.5 w-3.5" />, fn: () => onRename(ctxMenu.tabId) },
            { label: t.tabs.duplicateTab, icon: <Copy className="h-3.5 w-3.5" />, fn: () => onDuplicate(ctxMenu.tabId) },
            { label: t.tabs.compareWith, icon: <GitCompareArrows className="h-3.5 w-3.5" />, fn: () => onCompareWith(ctxMenu.tabId) },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                setCtxMenu(null);
                item.fn();
              }}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left transition-colors"
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--npp-accent-soft)')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
            >
              <span style={{ color: 'var(--npp-text-subtle)' }}>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
          <div className="my-1 border-t" style={{ borderColor: 'var(--npp-border-subtle)' }} />
          {[
            { label: t.tabs.closeTab, fn: () => onClose(ctxMenu.tabId) },
            { label: t.tabs.closeOthers, fn: () => onCloseOthers(ctxMenu.tabId) },
            { label: t.tabs.closeRight, fn: () => onCloseRight(ctxMenu.tabId) },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                setCtxMenu(null);
                item.fn();
              }}
              className="flex w-full items-center px-3 py-1.5 text-left transition-colors"
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--npp-accent-soft)')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
