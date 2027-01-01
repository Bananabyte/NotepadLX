import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, FilePlus2, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { LanguageId } from '../types/editor';
import { CodeTemplate, TemplateField, TemplateFieldType } from '../types/templates';
import { LANGUAGES } from '../utils/languages';
import {
  defaultValuesForTemplate,
  extractTemplateVariables,
  renderTemplateString,
} from '../utils/templates';
import { useI18n } from '../i18n/I18nContext';
import { GoogleFontPicker } from './GoogleFontPicker';
import { ColorVariablesEditor, DEFAULT_COLOR_VARIABLES } from './ColorVariablesEditor';

interface TemplateModalProps {
  mode: 'use' | 'create' | 'edit';
  template: CodeTemplate | null;
  onClose: () => void;
  onCreateTab: (filename: string, content: string, language: LanguageId, tplName: string) => void;
  onInsertIntoTab: (content: string) => void;
  onSaveTemplate: (tpl: CodeTemplate) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'warning' | 'error') => void;
}

const EMPTY_TEMPLATE: CodeTemplate = {
  id: '',
  name: '',
  description: '',
  language: 'html',
  suggestedFilename: '{{filename}}.html',
  body: `<!DOCTYPE html>\n<html lang="{{lang}}">\n<head>\n  <meta charset="{{charset}}" />\n  <title>{{title}}</title>\n</head>\n<body>\n  <h1>{{title}}</h1>\n</body>\n</html>\n`,
  fields: [
    { key: 'filename', label: 'Nome do arquivo', type: 'text', defaultValue: 'index' },
    { key: 'lang', label: 'lang', type: 'select', defaultValue: 'pt-BR', options: ['pt-BR', 'en', 'es'] },
    { key: 'charset', label: 'charset', type: 'select', defaultValue: 'UTF-8', options: ['UTF-8', 'ISO-8859-1'] },
    { key: 'title', label: 'title', type: 'text', defaultValue: 'Nova Página' },
  ],
  updatedAt: 0,
};

export const TemplateModal: React.FC<TemplateModalProps> = ({
  mode,
  template,
  onClose,
  onCreateTab,
  onInsertIntoTab,
  onSaveTemplate,
  onNotify,
}) => {
  const { t, fmt } = useI18n();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const initialTpl = template ?? EMPTY_TEMPLATE;

  // USE mode state
  const [values, setValues] = useState<Record<string, string>>(() =>
    defaultValuesForTemplate(initialTpl)
  );
  const [customFilename, setCustomFilename] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // CREATE / EDIT mode state
  const [editorTab, setEditorTab] = useState<'edit' | 'test'>('edit');
  const [draftName, setDraftName] = useState(initialTpl.name);
  const [draftDesc, setDraftDesc] = useState(initialTpl.description);
  const [draftLang, setDraftLang] = useState<LanguageId>(initialTpl.language);
  const [draftFile, setDraftFile] = useState(initialTpl.suggestedFilename);
  const [draftBody, setDraftBody] = useState(initialTpl.body);
  const [draftFields, setDraftFields] = useState<TemplateField[]>(() =>
    initialTpl.fields.map((f) => ({ ...f, options: f.options ? [...f.options] : undefined }))
  );

  // Keep draft test values aligned when switching to test tab
  const [testValues, setTestValues] = useState<Record<string, string>>(() =>
    defaultValuesForTemplate(initialTpl)
  );

  const activeTplForPreview: CodeTemplate = useMemo(
    () =>
      mode === 'use'
        ? initialTpl
        : {
            id: initialTpl.id || 'draft',
            name: draftName || 'Preview',
            description: draftDesc,
            language: draftLang,
            suggestedFilename: draftFile || 'arquivo.txt',
            body: draftBody,
            fields: draftFields,
            updatedAt: Date.now(),
          },
    [mode, initialTpl, draftName, draftDesc, draftLang, draftFile, draftBody, draftFields]
  );

  const activeValues = mode === 'use' ? values : testValues;
  const renderedCode = useMemo(
    () => renderTemplateString(activeTplForPreview.body, activeTplForPreview.fields, activeValues),
    [activeTplForPreview, activeValues]
  );
  const renderedSuggestedName = useMemo(
    () =>
      renderTemplateString(
        activeTplForPreview.suggestedFilename,
        activeTplForPreview.fields,
        activeValues
      ).trim() || 'template.txt',
    [activeTplForPreview, activeValues]
  );
  const effectiveFilename =
    customFilename !== null ? customFilename : renderedSuggestedName;

  const handleCopy = () => {
    navigator.clipboard?.writeText(renderedCode);
    setCopied(true);
    onNotify(t.templates.copiedToast, 'success');
    setTimeout(() => setCopied(false), 1500);
  };

  const handleDetectVariables = () => {
    const detected = extractTemplateVariables(draftBody, draftFile);
    if (detected.length === 0) return;
    setDraftFields((prev) => {
      const existingKeys = new Set(prev.map((f) => f.key));
      const added: TemplateField[] = detected
        .filter((d) => !existingKeys.has(d.key))
        .map((d) => ({
          key: d.key,
          label: d.key,
          type: d.isBoolean ? 'boolean' : 'text',
          defaultValue: d.isBoolean ? 'true' : '',
        }));
      return [...prev, ...added];
    });
  };

  const handleUpdateField = (index: number, patch: Partial<TemplateField>) => {
    setDraftFields((prev) =>
      prev.map((f, idx) => {
        if (idx !== index) return f;
        const next = { ...f, ...patch };
        if (patch.type === 'boolean' && next.defaultValue !== 'true' && next.defaultValue !== 'false') {
          next.defaultValue = 'true';
        }
        if (patch.type === 'select' && (!next.options || next.options.length === 0)) {
          next.options = ['opção-1', 'opção-2'];
          next.defaultValue = 'opção-1';
        }
        if (patch.type === 'colors' && !next.defaultValue.startsWith('[')) {
          next.defaultValue = JSON.stringify(DEFAULT_COLOR_VARIABLES);
        }
        return next;
      })
    );
  };

  const handleAddField = () => {
    const idx = draftFields.length + 1;
    setDraftFields((prev) => [
      ...prev,
      { key: `campo_${idx}`, label: `Campo ${idx}`, type: 'text', defaultValue: '' },
    ]);
  };

  const handleRemoveField = (index: number) => {
    setDraftFields((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const name = draftName.trim();
    if (!name || !draftBody.trim()) {
      onNotify(t.templates.nameRequired, 'warning');
      return;
    }
    const cleanFields = draftFields
      .map((f) => ({
        ...f,
        key: f.key.trim().replace(/[^a-zA-Z0-9_]/g, ''),
        label: f.label.trim() || f.key.trim(),
        options:
          f.type === 'select'
            ? (f.options ?? []).map((o) => o.trim()).filter(Boolean)
            : undefined,
      }))
      .filter((f) => f.key.length > 0);

    const saved: CodeTemplate = {
      id:
        mode === 'edit' && template?.id && !template.builtin
          ? template.id
          : `tpl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      description: draftDesc.trim(),
      language: draftLang,
      suggestedFilename: draftFile.trim() || 'template.txt',
      body: draftBody,
      fields: cleanFields,
      builtin: false,
      updatedAt: Date.now(),
    };
    onSaveTemplate(saved);
  };

  const renderFieldInputs = (
    fields: TemplateField[],
    valMap: Record<string, string>,
    setValMap: React.Dispatch<React.SetStateAction<Record<string, string>>>
  ) => (
    <div className="space-y-2.5">
      {fields.map((field) => {
        const val = valMap[field.key] ?? field.defaultValue ?? '';
        if (field.type === 'boolean') {
          const checked = val === 'true' || val === '1';
          return (
            <label
              key={field.key}
              className="flex cursor-pointer items-center justify-between gap-2 rounded border px-2.5 py-1.5"
              style={{
                borderColor: 'var(--npp-border-subtle)',
                backgroundColor: 'var(--npp-surface)',
              }}
            >
              <span className="text-[11px]" style={{ color: 'var(--npp-text)' }}>
                {field.label}
              </span>
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) =>
                  setValMap((prev) => ({
                    ...prev,
                    [field.key]: e.target.checked ? 'true' : 'false',
                  }))
                }
                className="h-3.5 w-3.5 accent-[#3584e4]"
              />
            </label>
          );
        }

        return (
          <div key={field.key}>
            <label
              className="mb-1 flex items-center justify-between text-[11px]"
              style={{ color: 'var(--npp-text-muted)' }}
            >
              <span>{field.label}</span>
              <span className="font-mono text-[9px] opacity-60">{`{{${field.key}}}`}</span>
            </label>
            {field.type === 'colors' ? (
              <ColorVariablesEditor
                value={val}
                onChange={(serialized) =>
                  setValMap((prev) => ({ ...prev, [field.key]: serialized }))
                }
              />
            ) : field.type === 'font' ? (
              <GoogleFontPicker
                value={val}
                onChange={(family) =>
                  setValMap((prev) => ({ ...prev, [field.key]: family }))
                }
              />
            ) : field.type === 'select' ? (
              <select
                value={val}
                onChange={(e) =>
                  setValMap((prev) => ({ ...prev, [field.key]: e.target.value }))
                }
                className="w-full rounded border px-2 py-1.5 text-xs outline-none"
                style={{
                  backgroundColor: 'var(--npp-bg)',
                  borderColor: 'var(--npp-border)',
                  color: 'var(--npp-text)',
                }}
              >
                {(field.options ?? []).map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type={field.type === 'number' ? 'number' : 'text'}
                value={val}
                placeholder={field.placeholder}
                onChange={(e) =>
                  setValMap((prev) => ({ ...prev, [field.key]: e.target.value }))
                }
                className="w-full rounded border px-2.5 py-1.5 font-mono text-xs outline-none"
                style={{
                  backgroundColor: 'var(--npp-bg)',
                  borderColor: 'var(--npp-border)',
                  color: 'var(--npp-text)',
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );

  const modalTitle =
    mode === 'use'
      ? fmt(t.templates.useTitle, { name: initialTpl.name })
      : mode === 'edit'
        ? t.templates.editTitle
        : t.templates.createTitle;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="animate-npp-pop flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border shadow-2xl"
        style={{
          backgroundColor: 'var(--npp-chrome)',
          borderColor: 'var(--npp-border)',
          color: 'var(--npp-text)',
        }}
      >
        {/* Header */}
        <div
          className="flex shrink-0 items-center justify-between border-b px-4 py-2.5"
          style={{ borderColor: 'var(--npp-border-subtle)' }}
        >
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="truncate text-sm font-semibold">{modalTitle}</h2>
            {mode !== 'use' && (
              <div
                className="ml-2 flex rounded border p-0.5 text-[10px]"
                style={{ borderColor: 'var(--npp-border)' }}
              >
                <button
                  type="button"
                  onClick={() => setEditorTab('edit')}
                  className="rounded px-2 py-0.5 font-medium"
                  style={{
                    backgroundColor: editorTab === 'edit' ? 'var(--npp-accent)' : 'transparent',
                    color: editorTab === 'edit' ? '#fff' : 'var(--npp-text-muted)',
                  }}
                >
                  {t.templates.editorTab}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTestValues((prev) => ({
                      ...defaultValuesForTemplate(activeTplForPreview),
                      ...prev,
                    }));
                    setEditorTab('test');
                  }}
                  className="rounded px-2 py-0.5 font-medium"
                  style={{
                    backgroundColor: editorTab === 'test' ? 'var(--npp-accent)' : 'transparent',
                    color: editorTab === 'test' ? '#fff' : 'var(--npp-text-muted)',
                  }}
                >
                  {t.templates.testPreview}
                </button>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.modals.closeAria}
            className="flex h-6 w-6 items-center justify-center rounded opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        {mode === 'use' || editorTab === 'test' ? (
          <>
            <div className="grid min-h-0 flex-1 grid-cols-1 divide-y overflow-hidden md:grid-cols-2 md:divide-x md:divide-y-0" style={{ borderColor: 'var(--npp-border-subtle)' }}>
              {/* Left: Dynamic Form */}
              <div className="overflow-y-auto p-4 text-xs" style={{ borderColor: 'var(--npp-border-subtle)' }}>
                {mode === 'use' && initialTpl.description && (
                  <p className="mb-3 text-[11px] leading-relaxed" style={{ color: 'var(--npp-text-muted)' }}>
                    {initialTpl.description}
                  </p>
                )}

                {mode === 'use' && (
                  <div className="mb-3 border-b pb-3" style={{ borderColor: 'var(--npp-border-subtle)' }}>
                    <label className="mb-1 block text-[11px] font-medium" style={{ color: 'var(--npp-text-muted)' }}>
                      {t.templates.filenameLabel}
                    </label>
                    <input
                      type="text"
                      value={effectiveFilename}
                      onChange={(e) => setCustomFilename(e.target.value)}
                      className="w-full rounded border px-2.5 py-1.5 font-mono text-xs outline-none"
                      style={{
                        backgroundColor: 'var(--npp-bg)',
                        borderColor: 'var(--npp-border)',
                        color: 'var(--npp-text)',
                      }}
                    />
                  </div>
                )}

                {renderFieldInputs(
                  activeTplForPreview.fields,
                  mode === 'use' ? values : testValues,
                  mode === 'use' ? setValues : setTestValues
                )}
              </div>

              {/* Right: Live Code Preview */}
              <div className="flex min-h-0 flex-col overflow-hidden" style={{ backgroundColor: 'var(--npp-bg)' }}>
                <div
                  className="flex shrink-0 items-center justify-between border-b px-3 py-1.5 text-[10px] font-medium"
                  style={{ borderColor: 'var(--npp-border-subtle)', color: 'var(--npp-text-muted)' }}
                >
                  <span>{t.templates.livePreview}</span>
                  <span className="font-mono">{effectiveFilename}</span>
                </div>
                <pre className="min-h-0 flex-1 overflow-auto p-3 font-mono text-[11px] leading-relaxed select-text" style={{ color: 'var(--npp-text)' }}>
                  {renderedCode}
                </pre>
              </div>
            </div>

            {mode === 'use' && (
              <div
                className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t px-4 py-2.5 text-xs"
                style={{ borderColor: 'var(--npp-border-subtle)' }}
              >
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 rounded border px-3 py-1.5 font-medium"
                  style={{ borderColor: 'var(--npp-border)' }}
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {t.templates.copyCode}
                </button>
                <button
                  type="button"
                  onClick={() => onInsertIntoTab(renderedCode)}
                  className="rounded border px-3 py-1.5 font-medium"
                  style={{ borderColor: 'var(--npp-border)' }}
                >
                  {t.templates.insertInTab}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onCreateTab(
                      effectiveFilename.trim() || 'template.txt',
                      renderedCode,
                      initialTpl.language,
                      initialTpl.name
                    )
                  }
                  className="flex items-center gap-1.5 rounded px-3.5 py-1.5 font-medium text-white"
                  style={{ backgroundColor: 'var(--npp-accent)' }}
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  {t.templates.createTab}
                </button>
              </div>
            )}
          </>
        ) : (
          <form onSubmit={handleSave} className="flex min-h-0 flex-1 flex-col overflow-hidden text-xs">
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
              {/* Metadata */}
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-4">
                <div className="md:col-span-2">
                  <label className="mb-1 block text-[11px]" style={{ color: 'var(--npp-text-muted)' }}>
                    {t.templates.nameLabel}
                  </label>
                  <input
                    autoFocus
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    placeholder={t.templates.namePlaceholder}
                    className="w-full rounded border px-2.5 py-1.5 text-xs outline-none"
                    style={{
                      backgroundColor: 'var(--npp-bg)',
                      borderColor: 'var(--npp-border)',
                      color: 'var(--npp-text)',
                    }}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px]" style={{ color: 'var(--npp-text-muted)' }}>
                    {t.templates.langLabel}
                  </label>
                  <select
                    value={draftLang}
                    onChange={(e) => setDraftLang(e.target.value as LanguageId)}
                    className="w-full rounded border px-2 py-1.5 text-xs outline-none"
                    style={{
                      backgroundColor: 'var(--npp-bg)',
                      borderColor: 'var(--npp-border)',
                      color: 'var(--npp-text)',
                    }}
                  >
                    {LANGUAGES.map((lang) => (
                      <option key={lang.id} value={lang.id}>
                        {lang.id === 'plaintext' ? t.languages.plaintext : lang.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px]" style={{ color: 'var(--npp-text-muted)' }}>
                    {t.templates.suggestedFileLabel}
                  </label>
                  <input
                    type="text"
                    value={draftFile}
                    onChange={(e) => setDraftFile(e.target.value)}
                    placeholder={t.templates.suggestedFilePlaceholder}
                    className="w-full rounded border px-2.5 py-1.5 font-mono text-xs outline-none"
                    style={{
                      backgroundColor: 'var(--npp-bg)',
                      borderColor: 'var(--npp-border)',
                      color: 'var(--npp-text)',
                    }}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px]" style={{ color: 'var(--npp-text-muted)' }}>
                  {t.templates.descLabel}
                </label>
                <input
                  type="text"
                  value={draftDesc}
                  onChange={(e) => setDraftDesc(e.target.value)}
                  placeholder={t.templates.descPlaceholder}
                  className="w-full rounded border px-2.5 py-1.5 text-xs outline-none"
                  style={{
                    backgroundColor: 'var(--npp-bg)',
                    borderColor: 'var(--npp-border)',
                    color: 'var(--npp-text)',
                  }}
                />
              </div>

              {/* Template Body */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-medium" style={{ color: 'var(--npp-text-muted)' }}>
                    {t.templates.bodyLabel}
                  </label>
                  <button
                    type="button"
                    onClick={handleDetectVariables}
                    className="flex items-center gap-1 rounded border px-2 py-1 text-[10px] font-medium"
                    style={{
                      borderColor: 'var(--npp-border)',
                      backgroundColor: 'var(--npp-surface)',
                      color: 'var(--npp-accent)',
                    }}
                  >
                    <Sparkles className="h-3 w-3" />
                    {t.templates.detectVars}
                  </button>
                </div>
                <textarea
                  value={draftBody}
                  onChange={(e) => setDraftBody(e.target.value)}
                  rows={8}
                  spellCheck={false}
                  className="w-full rounded border p-2.5 font-mono text-[11px] leading-relaxed outline-none"
                  style={{
                    backgroundColor: 'var(--npp-bg)',
                    borderColor: 'var(--npp-border)',
                    color: 'var(--npp-text)',
                  }}
                />
                <p className="text-[10px]" style={{ color: 'var(--npp-text-subtle)' }}>
                  {t.templates.bodyHint}
                </p>
              </div>

              {/* Field Builder */}
              <div className="space-y-2 border-t pt-3" style={{ borderColor: 'var(--npp-border-subtle)' }}>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold" style={{ color: 'var(--npp-text-muted)' }}>
                    {t.templates.fieldsTitle}
                  </span>
                  <button
                    type="button"
                    onClick={handleAddField}
                    className="flex items-center gap-1 rounded border px-2 py-1 text-[10px] font-medium"
                    style={{ borderColor: 'var(--npp-border)', backgroundColor: 'var(--npp-surface)' }}
                  >
                    <Plus className="h-3 w-3" />
                    {t.templates.addField}
                  </button>
                </div>

                {draftFields.length === 0 ? (
                  <p className="text-[11px]" style={{ color: 'var(--npp-text-subtle)' }}>
                    {t.templates.noFields}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {draftFields.map((field, idx) => (
                      <div
                        key={`field-${idx}`}
                        className="space-y-1.5 rounded border p-2"
                        style={{
                          borderColor: 'var(--npp-border-subtle)',
                          backgroundColor: 'var(--npp-surface)',
                        }}
                      >
                        <div className="grid grid-cols-12 gap-1.5">
                          <input
                            type="text"
                            value={field.key}
                            placeholder={t.templates.fieldKey}
                            onChange={(e) => handleUpdateField(idx, { key: e.target.value })}
                            className="col-span-3 rounded border px-2 py-1 font-mono text-[11px] outline-none"
                            style={{
                              backgroundColor: 'var(--npp-bg)',
                              borderColor: 'var(--npp-border)',
                              color: 'var(--npp-text)',
                            }}
                          />
                          <input
                            type="text"
                            value={field.label}
                            placeholder={t.templates.fieldLabel}
                            onChange={(e) => handleUpdateField(idx, { label: e.target.value })}
                            className="col-span-3 rounded border px-2 py-1 text-[11px] outline-none"
                            style={{
                              backgroundColor: 'var(--npp-bg)',
                              borderColor: 'var(--npp-border)',
                              color: 'var(--npp-text)',
                            }}
                          />
                          <select
                            value={field.type}
                            onChange={(e) =>
                              handleUpdateField(idx, { type: e.target.value as TemplateFieldType })
                            }
                            className="col-span-2 rounded border px-1.5 py-1 text-[11px] outline-none"
                            style={{
                              backgroundColor: 'var(--npp-bg)',
                              borderColor: 'var(--npp-border)',
                              color: 'var(--npp-text)',
                            }}
                          >
                            <option value="text">{t.templates.typeText}</option>
                            <option value="select">{t.templates.typeSelect}</option>
                            <option value="boolean">{t.templates.typeBoolean}</option>
                            <option value="number">{t.templates.typeNumber}</option>
                            <option value="font">Google Font</option>
                            <option value="colors">Variáveis de cores</option>
                          </select>
                          {field.type === 'boolean' ? (
                            <select
                              value={field.defaultValue === 'true' ? 'true' : 'false'}
                              onChange={(e) =>
                                handleUpdateField(idx, { defaultValue: e.target.value })
                              }
                              className="col-span-3 rounded border px-1.5 py-1 text-[11px] outline-none"
                              style={{
                                backgroundColor: 'var(--npp-bg)',
                                borderColor: 'var(--npp-border)',
                                color: 'var(--npp-text)',
                              }}
                            >
                              <option value="true">Sim / Yes</option>
                              <option value="false">Não / No</option>
                            </select>
                          ) : (
                            <input
                              type="text"
                              value={field.defaultValue}
                              placeholder={t.templates.fieldDefault}
                              onChange={(e) =>
                                handleUpdateField(idx, { defaultValue: e.target.value })
                              }
                              className="col-span-3 rounded border px-2 py-1 font-mono text-[11px] outline-none"
                              style={{
                                backgroundColor: 'var(--npp-bg)',
                                borderColor: 'var(--npp-border)',
                                color: 'var(--npp-text)',
                              }}
                            />
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveField(idx)}
                            aria-label={t.common.delete}
                            className="col-span-1 flex items-center justify-center rounded hover:opacity-100"
                            style={{ color: 'var(--npp-dirty)' }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {field.type === 'select' && (
                          <input
                            type="text"
                            value={(field.options ?? []).join(', ')}
                            placeholder={t.templates.fieldOptions}
                            onChange={(e) => {
                              const opts = e.target.value.split(',').map((s) => s.trim());
                              handleUpdateField(idx, { options: opts });
                            }}
                            className="w-full rounded border px-2 py-1 font-mono text-[10px] outline-none"
                            style={{
                              backgroundColor: 'var(--npp-bg)',
                              borderColor: 'var(--npp-border)',
                              color: 'var(--npp-text)',
                            }}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div
              className="flex shrink-0 justify-end gap-2 border-t px-4 py-2.5"
              style={{ borderColor: 'var(--npp-border-subtle)' }}
            >
              <button
                type="button"
                onClick={onClose}
                className="rounded border px-3 py-1.5 font-medium"
                style={{ borderColor: 'var(--npp-border)' }}
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                className="rounded px-3.5 py-1.5 font-medium text-white"
                style={{ backgroundColor: 'var(--npp-accent)' }}
              >
                {t.templates.saveTemplate}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
