import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import {
  ensureGoogleFontLoaded,
  ensureGoogleFontsPreviewLoaded,
  getGoogleFontCategory,
  TOP_GOOGLE_FONTS,
} from '../utils/googleFonts';

interface GoogleFontPickerProps {
  value: string;
  onChange: (family: string) => void;
}

export const GoogleFontPicker: React.FC<GoogleFontPickerProps> = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    ensureGoogleFontsPreviewLoaded();
  }, []);

  useEffect(() => {
    if (value.trim()) ensureGoogleFontLoaded(value);
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey, true);
    requestAnimationFrame(() => inputRef.current?.focus());
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey, true);
    };
  }, [open]);

  const trimmedQuery = query.trim();
  const filtered = useMemo(() => {
    const q = trimmedQuery.toLowerCase();
    if (!q) return TOP_GOOGLE_FONTS;
    return TOP_GOOGLE_FONTS.filter(
      (f) => f.family.toLowerCase().includes(q) || f.category.toLowerCase().includes(q)
    );
  }, [trimmedQuery]);

  const exactExists = useMemo(
    () =>
      !trimmedQuery ||
      TOP_GOOGLE_FONTS.some((f) => f.family.toLowerCase() === trimmedQuery.toLowerCase()),
    [trimmedQuery]
  );

  const activeCategory = getGoogleFontCategory(value);

  const selectFont = (family: string) => {
    ensureGoogleFontLoaded(family);
    onChange(family);
    setOpen(false);
    setQuery('');
  };

  return (
    <div ref={containerRef} className="relative space-y-1.5">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 rounded border px-2.5 py-1.5 text-left outline-none transition-colors"
        style={{
          backgroundColor: 'var(--npp-bg)',
          borderColor: open ? 'var(--npp-accent)' : 'var(--npp-border)',
          color: 'var(--npp-text)',
        }}
      >
        <span
          className="truncate text-sm"
          style={{ fontFamily: `'${value}', ${activeCategory}` }}
        >
          {value || 'Inter'}
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          <span
            className="font-mono text-[9px]"
            style={{ color: 'var(--npp-text-subtle)' }}
          >
            {activeCategory}
          </span>
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`}
            style={{ color: 'var(--npp-text-muted)' }}
          />
        </span>
      </button>

      {/* Live visual preview of the selected font */}
      <div
        className="rounded border px-2.5 py-2"
        style={{
          borderColor: 'var(--npp-border-subtle)',
          backgroundColor: 'var(--npp-surface)',
          color: 'var(--npp-text)',
          fontFamily: `'${value}', ${activeCategory}`,
        }}
      >
        <div className="truncate text-[15px] leading-snug">
          Aa Bb Cc — Ágil raposa marrom 0123456789
        </div>
        <div
          className="mt-0.5 flex items-center justify-between text-[10px]"
          style={{ color: 'var(--npp-text-subtle)', fontFamily: 'inherit' }}
        >
          <span>{value}</span>
          <span className="font-mono" style={{ fontFamily: 'monospace' }}>
            50 Google Fonts
          </span>
        </div>
      </div>

      {open && (
        <div
          className="animate-npp-pop absolute left-0 right-0 top-[36px] z-50 overflow-hidden rounded-md border shadow-2xl"
          style={{
            backgroundColor: 'var(--npp-chrome)',
            borderColor: 'var(--npp-border)',
            color: 'var(--npp-text)',
          }}
        >
          <div
            className="flex items-center gap-1.5 border-b px-2 py-1.5"
            style={{ borderColor: 'var(--npp-border-subtle)' }}
          >
            <Search className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--npp-text-subtle)' }} />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (filtered.length > 0) selectFont(filtered[0].family);
                  else if (trimmedQuery) selectFont(trimmedQuery);
                }
              }}
              placeholder="Buscar ou digitar fonte..."
              className="w-full bg-transparent text-xs outline-none"
              style={{ color: 'var(--npp-text)' }}
            />
          </div>

          <div className="max-h-60 overflow-y-auto py-1">
            {!exactExists && (
              <button
                type="button"
                onClick={() => selectFont(trimmedQuery)}
                className="flex w-full items-center justify-between px-2.5 py-1.5 text-left text-xs transition-colors"
                style={{ color: 'var(--npp-accent)' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--npp-accent-soft)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <span className="truncate font-medium">Usar &ldquo;{trimmedQuery}&rdquo;</span>
                <span className="font-mono text-[9px] opacity-80">Google Fonts</span>
              </button>
            )}

            {filtered.map((font) => {
              const selected = font.family.toLowerCase() === value.trim().toLowerCase();
              return (
                <button
                  key={font.family}
                  type="button"
                  onClick={() => selectFont(font.family)}
                  className="flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left transition-colors"
                  style={{
                    backgroundColor: selected ? 'var(--npp-accent-soft)' : 'transparent',
                    color: 'var(--npp-text)',
                  }}
                  onMouseEnter={(e) => {
                    if (!selected) {
                      e.currentTarget.style.backgroundColor = 'var(--npp-surface-alt)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!selected) {
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }
                  }}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center">
                      {selected && (
                        <Check className="h-3.5 w-3.5" style={{ color: 'var(--npp-accent)' }} />
                      )}
                    </span>
                    <span
                      className="truncate text-[13px]"
                      style={{ fontFamily: `'${font.family}', ${font.category}` }}
                    >
                      {font.family}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className="text-[12px] opacity-75"
                      style={{ fontFamily: `'${font.family}', ${font.category}` }}
                    >
                      Aa Bb 123
                    </span>
                    <span
                      className="hidden font-mono text-[9px] sm:inline"
                      style={{ color: 'var(--npp-text-subtle)' }}
                    >
                      {font.category === 'sans-serif'
                        ? 'sans'
                        : font.category === 'monospace'
                          ? 'mono'
                          : font.category}
                    </span>
                  </div>
                </button>
              );
            })}

            {filtered.length === 0 && exactExists && (
              <div className="px-3 py-3 text-center text-[11px]" style={{ color: 'var(--npp-text-subtle)' }}>
                Nenhuma fonte encontrada
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
