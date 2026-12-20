import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  Hash,
  Replace,
  Search,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

export interface FindOptions {
  caseSensitive: boolean;
  wholeWord: boolean;
  regexp: boolean;
}

interface FindReplaceModalProps {
  mode: 'find' | 'replace' | 'findInFiles' | 'gotoLine';
  initialQuery: string;
  onChangeMode: (mode: 'find' | 'replace' | 'findInFiles' | 'gotoLine') => void;
  onClose: () => void;
  onFind: (query: string, opts: FindOptions, direction: 'next' | 'prev') => void;
  onCount: (query: string, opts: FindOptions) => number;
  onReplaceOne: (query: string, replaceWith: string, opts: FindOptions) => void;
  onReplaceAll: (query: string, replaceWith: string, opts: FindOptions) => void;
  onMarkAll: (query: string, opts: FindOptions) => void;
  onFindInAllTabs: (query: string, opts: FindOptions) => void;
  onGotoLine: (line: number) => void;
  totalLines: number;
  currentLine: number;
}

export const FindReplaceModal: React.FC<FindReplaceModalProps> = ({
  mode,
  initialQuery,
  onChangeMode,
  onClose,
  onFind,
  onCount,
  onReplaceOne,
  onReplaceAll,
  onMarkAll,
  onFindInAllTabs,
  onGotoLine,
  totalLines,
  currentLine,
}) => {
  const { t, fmt, numberLocale } = useI18n();
  const [query, setQuery] = useState(initialQuery);
  const [replacement, setReplacement] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [regexp, setRegexp] = useState(false);
  const [lineInput, setLineInput] = useState(String(currentLine));
  const [feedback, setFeedback] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialQuery) setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    setLineInput(String(currentLine));
  }, [currentLine, mode]);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [mode]);

  const opts: FindOptions = { caseSensitive, wholeWord, regexp };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (mode === 'gotoLine') {
        const num = parseInt(lineInput, 10);
        if (!Number.isNaN(num)) {
          onGotoLine(num);
          onClose();
        }
      } else if (mode === 'findInFiles') {
        onFindInAllTabs(query, opts);
      } else {
        onFind(query, opts, e.shiftKey ? 'prev' : 'next');
      }
    }
  };

  return (
    <div
      onKeyDown={handleKeyDown}
      className="animate-npp-pop fixed right-5 top-20 z-40 w-[390px] max-w-[calc(100vw-2rem)] rounded-lg border shadow-2xl"
      style={{
        backgroundColor: 'var(--npp-chrome)',
        borderColor: 'var(--npp-border)',
        color: 'var(--npp-text)',
      }}
    >
      {/* Header tabs */}
      <div
        className="flex items-center justify-between border-b px-2 pt-1.5"
        style={{ borderColor: 'var(--npp-border-subtle)' }}
      >
        <div className="flex items-center gap-0.5 text-xs">
          {(
            [
              { id: 'find', label: t.find.tabFind },
              { id: 'replace', label: t.find.tabReplace },
              { id: 'findInFiles', label: t.find.tabInTabs },
              { id: 'gotoLine', label: t.find.tabGoto },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                onChangeMode(tab.id);
                setFeedback(null);
              }}
              className="rounded-t border-b-2 px-2.5 py-1.5 font-medium whitespace-nowrap transition-colors"
              style={{
                borderBottomColor: mode === tab.id ? 'var(--npp-accent)' : 'transparent',
                color: mode === tab.id ? 'var(--npp-text)' : 'var(--npp-text-muted)',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={t.find.closeAria}
          className="mb-1 flex h-6 w-6 items-center justify-center rounded transition-colors"
          style={{ color: 'var(--npp-text-subtle)' }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--npp-surface-alt)')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Body */}
      <div className="space-y-3 p-3.5 text-xs">
        {mode === 'gotoLine' ? (
          <div className="space-y-2.5">
            <label className="block text-[11px] font-medium" style={{ color: 'var(--npp-text-muted)' }}>
              {fmt(t.find.lineLabel, { total: totalLines.toLocaleString(numberLocale) })}
            </label>
            <div className="flex gap-2">
              <input
                ref={inputRef}
                type="number"
                min={1}
                max={totalLines}
                value={lineInput}
                onChange={(e) => setLineInput(e.target.value)}
                className="flex-1 rounded border px-2.5 py-1.5 font-mono text-xs outline-none focus:ring-1"
                style={{
                  backgroundColor: 'var(--npp-bg)',
                  borderColor: 'var(--npp-border)',
                  color: 'var(--npp-text)',
                }}
              />
              <button
                type="button"
                onClick={() => {
                  const num = parseInt(lineInput, 10);
                  if (!Number.isNaN(num)) {
                    onGotoLine(num);
                    onClose();
                  }
                }}
                className="flex items-center gap-1.5 rounded px-3.5 py-1.5 font-medium text-white transition-opacity hover:opacity-90"
                style={{ backgroundColor: 'var(--npp-accent)' }}
              >
                <Hash className="h-3.5 w-3.5" />
                {t.find.go}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <label className="w-20 shrink-0 text-[11px]" style={{ color: 'var(--npp-text-muted)' }}>
                  {t.find.findLabel}
                </label>
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t.find.findPlaceholder}
                  className="flex-1 rounded border px-2.5 py-1.5 font-mono text-xs outline-none"
                  style={{
                    backgroundColor: 'var(--npp-bg)',
                    borderColor: 'var(--npp-border)',
                    color: 'var(--npp-text)',
                  }}
                />
              </div>

              {mode === 'replace' && (
                <div className="flex items-center gap-2">
                  <label className="w-20 shrink-0 text-[11px]" style={{ color: 'var(--npp-text-muted)' }}>
                    {t.find.replaceLabel}
                  </label>
                  <input
                    type="text"
                    value={replacement}
                    onChange={(e) => setReplacement(e.target.value)}
                    placeholder={t.find.replacePlaceholder}
                    className="flex-1 rounded border px-2.5 py-1.5 font-mono text-xs outline-none"
                    style={{
                      backgroundColor: 'var(--npp-bg)',
                      borderColor: 'var(--npp-border)',
                      color: 'var(--npp-text)',
                    }}
                  />
                </div>
              )}
            </div>

            {/* Option toggles */}
            <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[11px]">
              {[
                { label: t.find.caseSensitive, checked: caseSensitive, set: setCaseSensitive },
                { label: t.find.wholeWord, checked: wholeWord, set: setWholeWord },
                { label: t.find.regexp, checked: regexp, set: setRegexp },
              ].map((opt) => (
                <label key={opt.label} className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={opt.checked}
                    onChange={(e) => opt.set(e.target.checked)}
                    className="accent-[#2ec27e]"
                  />
                  <span style={{ color: 'var(--npp-text-muted)' }}>{opt.label}</span>
                </label>
              ))}
            </div>

            {/* Action buttons */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {mode === 'findInFiles' ? (
                <button
                  type="button"
                  onClick={() => onFindInAllTabs(query, opts)}
                  disabled={!query}
                  className="flex items-center gap-1.5 rounded px-3.5 py-1.5 font-medium text-white disabled:opacity-40"
                  style={{ backgroundColor: 'var(--npp-accent)' }}
                >
                  <Search className="h-3.5 w-3.5" />
                  {t.find.searchAllTabs}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={!query}
                    onClick={() => onFind(query, opts, 'next')}
                    className="flex items-center gap-1 rounded px-3 py-1.5 font-medium text-white disabled:opacity-40"
                    style={{ backgroundColor: 'var(--npp-accent)' }}
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                    {t.find.next}
                  </button>
                  <button
                    type="button"
                    disabled={!query}
                    onClick={() => onFind(query, opts, 'prev')}
                    className="flex items-center gap-1 rounded border px-2.5 py-1.5 font-medium disabled:opacity-40"
                    style={{
                      borderColor: 'var(--npp-border)',
                      backgroundColor: 'var(--npp-surface-alt)',
                    }}
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                    {t.find.prev}
                  </button>

                  {mode === 'replace' && (
                    <>
                      <button
                        type="button"
                        disabled={!query}
                        onClick={() => onReplaceOne(query, replacement, opts)}
                        className="flex items-center gap-1 rounded border px-2.5 py-1.5 font-medium disabled:opacity-40"
                        style={{ borderColor: 'var(--npp-border)' }}
                      >
                        <Replace className="h-3.5 w-3.5" />
                        {t.find.replace}
                      </button>
                      <button
                        type="button"
                        disabled={!query}
                        onClick={() => onReplaceAll(query, replacement, opts)}
                        className="rounded border px-2.5 py-1.5 font-medium disabled:opacity-40"
                        style={{ borderColor: 'var(--npp-border)' }}
                      >
                        {t.find.replaceAll}
                      </button>
                    </>
                  )}

                  {mode === 'find' && (
                    <>
                      <button
                        type="button"
                        disabled={!query}
                        onClick={() => {
                          const total = onCount(query, opts);
                          setFeedback(
                            total === 0
                              ? t.find.noMatches
                              : fmt(total === 1 ? t.find.matchCountOne : t.find.matchCountMany, { count: total })
                          );
                        }}
                        className="rounded border px-2.5 py-1.5 font-medium disabled:opacity-40"
                        style={{ borderColor: 'var(--npp-border)' }}
                      >
                        {t.find.count}
                      </button>
                      <button
                        type="button"
                        disabled={!query}
                        onClick={() => onMarkAll(query, opts)}
                        className="flex items-center gap-1 rounded border px-2.5 py-1.5 font-medium disabled:opacity-40"
                        style={{ borderColor: 'var(--npp-border)' }}
                        title={t.find.markTitle}
                      >
                        <Bookmark className="h-3 w-3" />
                        {t.find.mark}
                      </button>
                    </>
                  )}
                </>
              )}
            </div>

            {feedback && (
              <div
                className="font-mono text-[11px] tabular-nums"
                style={{ color: 'var(--npp-accent)' }}
              >
                {feedback}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
