import React, { useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, Copy, Download, Pencil, Play, Plus, Trash2, Upload } from 'lucide-react';
import { CodeTemplate, TemplateGroupId } from '../types/templates';
import { getLanguageMeta } from '../utils/languages';
import { useI18n } from '../i18n/I18nContext';

interface TemplatesPanelProps {
  templates: CodeTemplate[];
  onUseTemplate: (tpl: CodeTemplate) => void;
  onCreateTemplate: () => void;
  onEditTemplate: (tpl: CodeTemplate) => void;
  onDuplicateTemplate: (tpl: CodeTemplate) => void;
  onDeleteTemplate: (tpl: CodeTemplate) => void;
  onExportTemplates: () => void;
  onImportTemplates: (file: File) => void;
}

const GROUP_META: Array<{ id: TemplateGroupId; label: string }> = [
  { id: 'html', label: 'HTML' },
  { id: 'css', label: 'CSS' },
  { id: 'bootstrap', label: 'Bootstrap' },
  { id: 'code', label: 'Code' },
];

function getTemplateGroup(tpl: CodeTemplate): TemplateGroupId {
  if (tpl.group) return tpl.group;
  if (tpl.language === 'html' || tpl.language === 'xml') return 'html';
  if (tpl.language === 'css') return 'css';
  return 'code';
}

export const TemplatesPanel: React.FC<TemplatesPanelProps> = ({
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
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [openGroups, setOpenGroups] = useState<Record<TemplateGroupId, boolean>>({
    html: false,
    css: false,
    bootstrap: false,
    code: false,
  });
  const importRef = useRef<HTMLInputElement>(null);

  const isFiltering = filterText.trim().length > 0;

  const filtered = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return templates;
    return templates.filter(
      (tpl) =>
        tpl.name.toLowerCase().includes(q) ||
        tpl.description.toLowerCase().includes(q) ||
        tpl.language.toLowerCase().includes(q)
    );
  }, [templates, filterText]);

  const grouped = useMemo(() => {
    const buckets: Record<TemplateGroupId, CodeTemplate[]> = {
      html: [],
      css: [],
      bootstrap: [],
      code: [],
    };
    for (const tpl of filtered) {
      buckets[getTemplateGroup(tpl)].push(tpl);
    }
    return GROUP_META.map((meta) => ({
      ...meta,
      items: buckets[meta.id],
    })).filter((g) => g.items.length > 0);
  }, [filtered]);

  const toggleGroup = (id: TemplateGroupId) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="flex h-full flex-col gap-2">
      <input
        ref={importRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onImportTemplates(file);
          e.target.value = '';
        }}
      />

      <div className="flex gap-1">
        <button
          type="button"
          onClick={onCreateTemplate}
          className="flex flex-1 items-center justify-center gap-1 rounded border py-1 text-[11px] font-medium transition-colors"
          style={{
            borderColor: 'var(--npp-border)',
            backgroundColor: 'var(--npp-chrome)',
          }}
        >
          <Plus className="h-3 w-3" />
          {t.templates.newBtn}
        </button>
        <button
          type="button"
          title={t.templates.importBtn}
          aria-label={t.templates.importBtn}
          onClick={() => importRef.current?.click()}
          className="flex items-center justify-center rounded border px-2 py-1 text-[11px] transition-colors"
          style={{
            borderColor: 'var(--npp-border)',
            backgroundColor: 'var(--npp-chrome)',
            color: 'var(--npp-text-muted)',
          }}
        >
          <Upload className="h-3 w-3" />
        </button>
        <button
          type="button"
          title={t.templates.exportBtn}
          aria-label={t.templates.exportBtn}
          onClick={onExportTemplates}
          className="flex items-center justify-center rounded border px-2 py-1 text-[11px] transition-colors"
          style={{
            borderColor: 'var(--npp-border)',
            backgroundColor: 'var(--npp-chrome)',
            color: 'var(--npp-text-muted)',
          }}
        >
          <Download className="h-3 w-3" />
        </button>
      </div>

      <input
        type="text"
        value={filterText}
        onChange={(e) => setFilterText(e.target.value)}
        placeholder={t.templates.filterPlaceholder}
        className="w-full rounded border px-2 py-1 text-[11px] outline-none"
        style={{
          backgroundColor: 'var(--npp-bg)',
          borderColor: 'var(--npp-border-subtle)',
          color: 'var(--npp-text)',
        }}
      />

      <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto">
        {grouped.map((group) => {
          const isOpen = isFiltering || openGroups[group.id];
          return (
            <div
              key={group.id}
              className="overflow-hidden rounded border"
              style={{
                borderColor: 'var(--npp-border-subtle)',
                backgroundColor: 'var(--npp-chrome)',
              }}
            >
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                className="flex w-full items-center justify-between gap-2 px-2 py-1.5 text-left text-[11px] font-semibold transition-colors"
                style={{ color: 'var(--npp-text)' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--npp-surface-alt)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <span className="flex items-center gap-1.5">
                  {isOpen ? (
                    <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 opacity-70" />
                  )}
                  <span>{group.label}</span>
                </span>
                <span
                  className="font-mono text-[10px] font-normal tabular-nums"
                  style={{ color: 'var(--npp-text-subtle)' }}
                >
                  {group.items.length}
                </span>
              </button>

              {isOpen && (
                <div
                  className="space-y-1 border-t p-1.5"
                  style={{
                    borderColor: 'var(--npp-border-subtle)',
                    backgroundColor: 'var(--npp-surface)',
                  }}
                >
                  {group.items.map((tpl) => {
                    const meta = getLanguageMeta(tpl.language);
                    const isConfirming = confirmDeleteId === tpl.id;
                    return (
                      <div
                        key={tpl.id}
              onClick={() => {
                if (!isConfirming) onUseTemplate(tpl);
              }}
              className="group cursor-pointer rounded border px-2 py-1.5 transition-colors"
              style={{
                borderColor: 'var(--npp-border-subtle)',
                backgroundColor: 'var(--npp-bg)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--npp-accent)';
                e.currentTarget.style.backgroundColor = 'var(--npp-accent-soft)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--npp-border-subtle)';
                e.currentTarget.style.backgroundColor = 'var(--npp-bg)';
              }}
            >
              {isConfirming ? (
                <div className="space-y-1.5 text-[11px]" onClick={(e) => e.stopPropagation()}>
                  <div className="truncate font-medium">
                    {fmt(t.templates.deleteConfirm, { name: tpl.name })}
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDeleteId(null);
                        onDeleteTemplate(tpl);
                      }}
                      className="flex-1 rounded py-1 text-[10px] font-medium text-white"
                      style={{ backgroundColor: 'var(--npp-dirty)' }}
                    >
                      {t.common.delete}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded border px-2 py-1 text-[10px]"
                      style={{ borderColor: 'var(--npp-border)' }}
                    >
                      {t.common.cancel}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span
                        className="w-7 shrink-0 font-mono text-[9px] font-semibold"
                        style={{ color: 'var(--npp-accent)' }}
                      >
                        {meta.shortLabel}
                      </span>
                      <span className="truncate text-[11px] font-semibold" style={{ color: 'var(--npp-text)' }}>
                        {tpl.name}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                      <button
                        type="button"
                        title={t.templates.useAction}
                        onClick={(e) => {
                          e.stopPropagation();
                          onUseTemplate(tpl);
                        }}
                        className="rounded p-0.5"
                        style={{ color: 'var(--npp-accent)' }}
                      >
                        <Play className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        title={t.templates.duplicateAction}
                        onClick={(e) => {
                          e.stopPropagation();
                          onDuplicateTemplate(tpl);
                        }}
                        className="rounded p-0.5"
                        style={{ color: 'var(--npp-text-muted)' }}
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                      {!tpl.builtin && (
                        <>
                          <button
                            type="button"
                            title={t.templates.editAction}
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditTemplate(tpl);
                            }}
                            className="rounded p-0.5"
                            style={{ color: 'var(--npp-text-muted)' }}
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            title={t.templates.deleteAction}
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteId(tpl.id);
                            }}
                            className="rounded p-0.5"
                            style={{ color: 'var(--npp-dirty)' }}
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between gap-2 pl-8 text-[10px]" style={{ color: 'var(--npp-text-subtle)' }}>
                    <span className="truncate">
                      {fmt(
                        tpl.fields.length === 1
                          ? t.templates.fieldsCountOne
                          : t.templates.fieldsCountMany,
                        { count: tpl.fields.length }
                      )}
                    </span>
                    <span className="shrink-0 font-mono text-[9px] opacity-80">
                      {tpl.builtin ? t.templates.builtinBadge : t.templates.customBadge}
                    </span>
                  </div>
                </>
              )}
            </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {filtered.length === 0 && (
          <p className="px-2 py-4 text-[11px]" style={{ color: 'var(--npp-text-subtle)' }}>
            {t.templates.noMatches}
          </p>
        )}
      </div>
    </div>
  );
};
