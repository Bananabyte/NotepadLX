import React from 'react';
import { Plus, Trash2 } from 'lucide-react';

export interface ColorVariableEntry {
  name: string;
  value: string;
}

export const DEFAULT_COLOR_VARIABLES: ColorVariableEntry[] = [
  { name: '--color-primary', value: '#3584e4' },
  { name: '--color-secondary', value: '#6366f1' },
  { name: '--color-accent', value: '#10b981' },
  { name: '--color-bg', value: '#ffffff' },
  { name: '--color-surface', value: '#f3f4f6' },
  { name: '--color-text', value: '#1f2937' },
];

const EXTRA_COLORS = [
  '#f59e0b',
  '#ef4444',
  '#ec4899',
  '#14b8a6',
  '#8b5cf6',
  '#0ea5e9',
  '#84cc16',
  '#f97316',
];

export function parseColorVariables(raw: string): ColorVariableEntry[] {
  if (!raw || !raw.trim()) return DEFAULT_COLOR_VARIABLES;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_COLOR_VARIABLES;
    return parsed
      .filter(
        (item): item is ColorVariableEntry =>
          item && typeof item.name === 'string' && typeof item.value === 'string'
      )
      .map((item) => ({
        name: item.name,
        value: item.value,
      }));
  } catch {
    return DEFAULT_COLOR_VARIABLES;
  }
}

export function normalizeCssVarName(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleaned) return '--color';
  return cleaned.startsWith('--') ? cleaned : `--${cleaned}`;
}

export function formatColorVariablesCss(raw: string, indent = '  '): string {
  const entries = parseColorVariables(raw);
  if (entries.length === 0) return `${indent}/* Adicione suas variáveis de cor */`;
  return entries
    .map((entry) => {
      const name = normalizeCssVarName(entry.name);
      const val = entry.value.trim() || '#000000';
      return `${indent}${name}: ${val};`;
    })
    .join('\n');
}

function toSafeHex(val: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(val.trim()) ? val.trim() : '#3584e4';
}

interface ColorVariablesEditorProps {
  value: string;
  onChange: (serialized: string) => void;
}

export const ColorVariablesEditor: React.FC<ColorVariablesEditorProps> = ({
  value,
  onChange,
}) => {
  const entries = parseColorVariables(value);

  const commit = (next: ColorVariableEntry[]) => {
    onChange(JSON.stringify(next));
  };

  const handleUpdate = (index: number, patch: Partial<ColorVariableEntry>) => {
    commit(entries.map((entry, idx) => (idx === index ? { ...entry, ...patch } : entry)));
  };

  const handleAdd = () => {
    const color = EXTRA_COLORS[entries.length % EXTRA_COLORS.length];
    commit([
      ...entries,
      { name: `--color-${entries.length + 1}`, value: color },
    ]);
  };

  const handleRemove = (index: number) => {
    commit(entries.filter((_, idx) => idx !== index));
  };

  return (
    <div className="space-y-2">
      {/* Compact palette strip preview */}
      {entries.length > 0 && (
        <div
          className="flex h-5 overflow-hidden rounded border"
          style={{ borderColor: 'var(--npp-border)' }}
        >
          {entries.map((entry, idx) => (
            <div
              key={`swatch-${idx}`}
              title={`${normalizeCssVarName(entry.name)}: ${entry.value}`}
              className="h-full flex-1"
              style={{ backgroundColor: entry.value }}
            />
          ))}
        </div>
      )}

      <div className="space-y-1.5">
        {entries.map((entry, idx) => (
          <div key={`color-row-${idx}`} className="flex items-center gap-1.5">
            <label
              className="relative flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded border"
              style={{
                borderColor: 'var(--npp-border)',
                backgroundColor: entry.value,
              }}
              title="Escolher cor"
            >
              <input
                type="color"
                value={toSafeHex(entry.value)}
                onChange={(e) => handleUpdate(idx, { value: e.target.value })}
                className="h-10 w-10 cursor-pointer opacity-0"
              />
            </label>
            <input
              type="text"
              value={entry.name}
              placeholder="--color-primary"
              onChange={(e) => handleUpdate(idx, { name: e.target.value })}
              className="min-w-0 flex-1 rounded border px-2 py-1 font-mono text-[11px] outline-none"
              style={{
                backgroundColor: 'var(--npp-bg)',
                borderColor: 'var(--npp-border)',
                color: 'var(--npp-text)',
              }}
            />
            <input
              type="text"
              value={entry.value}
              placeholder="#3584e4"
              onChange={(e) => handleUpdate(idx, { value: e.target.value })}
              className="w-20 shrink-0 rounded border px-1.5 py-1 font-mono text-[11px] outline-none"
              style={{
                backgroundColor: 'var(--npp-bg)',
                borderColor: 'var(--npp-border)',
                color: 'var(--npp-text)',
              }}
            />
            <button
              type="button"
              onClick={() => handleRemove(idx)}
              aria-label="Remover cor"
              className="flex h-7 w-6 shrink-0 items-center justify-center rounded opacity-70 hover:opacity-100"
              style={{ color: 'var(--npp-dirty)' }}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={handleAdd}
        className="flex w-full items-center justify-center gap-1 rounded border border-dashed py-1.5 text-[11px] font-medium transition-colors"
        style={{
          borderColor: 'var(--npp-border)',
          backgroundColor: 'var(--npp-surface)',
          color: 'var(--npp-accent)',
        }}
      >
        <Plus className="h-3.5 w-3.5" />
        Adicionar variável de cor ({entries.length})
      </button>
    </div>
  );
};
