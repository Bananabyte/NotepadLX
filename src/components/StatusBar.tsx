import React, { useEffect, useRef, useState } from 'react';
import {
  CursorStats,
  EncodingType,
  EolType,
  LanguageId,
} from '../types/editor';
import { LANGUAGES, getLanguageMeta } from '../utils/languages';
import { useI18n } from '../i18n/I18nContext';

interface StatusBarProps {
  language: LanguageId;
  eol: EolType;
  encoding: EncodingType;
  stats: CursorStats;
  fontSize: number;
  tabSize: number;
  useTabs: boolean;
  onSetLanguage: (lang: LanguageId) => void;
  onConvertEol: (eol: EolType) => void;
  onSetEncoding: (enc: EncodingType) => void;
  onChangeIndent: (useTabs: boolean, tabSize: number) => void;
  onZoomReset: () => void;
  onOpenGotoLine: () => void;
}

type PopoverId = 'lang' | 'eol' | 'enc' | 'indent' | null;

export const StatusBar: React.FC<StatusBarProps> = ({
  language,
  eol,
  encoding,
  stats,
  fontSize,
  tabSize,
  useTabs,
  onSetLanguage,
  onConvertEol,
  onSetEncoding,
  onChangeIndent,
  onZoomReset,
  onOpenGotoLine,
}) => {
  const { t, numberLocale } = useI18n();
  const [openPop, setOpenPop] = useState<PopoverId>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const outside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpenPop(null);
      }
    };
    document.addEventListener('mousedown', outside);
    return () => document.removeEventListener('mousedown', outside);
  }, []);

  const langMeta = getLanguageMeta(language);
  const langLabel = langMeta.id === 'plaintext' ? t.languages.plaintext : langMeta.label;
  const zoomPercent = Math.round((fontSize / 13.5) * 100);
  const eolLabel = eol === 'LF' ? t.status.eolUnix : eol === 'CRLF' ? t.status.eolWindows : t.status.eolMac;

  return (
    <div
      ref={rootRef}
      className="flex h-6 shrink-0 items-center justify-between border-t px-2 font-mono text-[11px] tabular-nums"
      style={{
        backgroundColor: 'var(--npp-chrome)',
        borderColor: 'var(--npp-border)',
        color: 'var(--npp-text-muted)',
      }}
    >
      {/* Left group: Language & length */}
      <div className="flex min-w-0 items-center gap-3">
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenPop(openPop === 'lang' ? null : 'lang')}
            className="rounded px-1.5 py-0.5 font-sans font-medium whitespace-nowrap transition-colors hover:opacity-100"
            style={{ color: 'var(--npp-text)' }}
            title={t.status.changeLang}
          >
            {langLabel}
          </button>
          {openPop === 'lang' && (
            <div
              className="animate-npp-pop absolute bottom-7 left-0 z-50 max-h-72 w-48 overflow-y-auto rounded-md border py-1 font-sans text-xs shadow-xl"
              style={{
                backgroundColor: 'var(--npp-chrome)',
                borderColor: 'var(--npp-border)',
                color: 'var(--npp-text)',
              }}
            >
              {LANGUAGES.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => {
                    onSetLanguage(l.id);
                    setOpenPop(null);
                  }}
                  className="flex w-full items-center justify-between px-2.5 py-1.5 text-left transition-colors"
                  style={{
                    backgroundColor: l.id === language ? 'var(--npp-accent-soft)' : 'transparent',
                    color: l.id === language ? 'var(--npp-accent)' : 'var(--npp-text)',
                  }}
                >
                  <span>{l.id === 'plaintext' ? t.languages.plaintext : l.label}</span>
                  <span className="font-mono text-[10px] opacity-65">{l.shortLabel}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <span className="hidden whitespace-nowrap sm:inline" style={{ color: 'var(--npp-text-subtle)' }}>
          {stats.totalChars.toLocaleString(numberLocale)} {t.status.chars} · {stats.totalLines.toLocaleString(numberLocale)} {t.status.lines} · {stats.totalWords.toLocaleString(numberLocale)} {t.status.words}
        </span>
      </div>

      {/* Right group: Cursor, Indent, EOL, Encoding, Mode, Zoom */}
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={onOpenGotoLine}
          className="rounded px-1.5 py-0.5 whitespace-nowrap hover:underline"
          style={{ color: 'var(--npp-text)' }}
          title={t.status.gotoLine}
        >
          {t.status.lineShort} {stats.line}, {t.status.colShort} {stats.column}
          {stats.selectionLength > 0 && ` · ${t.status.selShort} ${stats.selectionLength} (${stats.selectedLines}L)`}
        </button>

        <div className="relative hidden md:block">
          <button
            type="button"
            onClick={() => setOpenPop(openPop === 'indent' ? null : 'indent')}
            className="rounded px-1.5 py-0.5 whitespace-nowrap hover:underline"
            title={t.status.configureIndent}
          >
            {useTabs ? `${t.status.tabs}: ${tabSize}` : `${t.status.spaces}: ${tabSize}`}
          </button>
          {openPop === 'indent' && (
            <div
              className="animate-npp-pop absolute bottom-7 right-0 z-50 w-44 rounded-md border py-1 font-sans text-xs shadow-xl"
              style={{
                backgroundColor: 'var(--npp-chrome)',
                borderColor: 'var(--npp-border)',
                color: 'var(--npp-text)',
              }}
            >
              {[
                { label: `${t.status.spaces}: 2`, tabs: false, size: 2 },
                { label: `${t.status.spaces}: 4`, tabs: false, size: 4 },
                { label: `${t.status.spaces}: 8`, tabs: false, size: 8 },
                { label: `${t.status.tabulation}: 2`, tabs: true, size: 2 },
                { label: `${t.status.tabulation}: 4`, tabs: true, size: 4 },
              ].map((opt) => {
                const active = useTabs === opt.tabs && tabSize === opt.size;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => {
                      onChangeIndent(opt.tabs, opt.size);
                      setOpenPop(null);
                    }}
                    className="flex w-full px-3 py-1.5 text-left"
                    style={{
                      backgroundColor: active ? 'var(--npp-accent-soft)' : 'transparent',
                      color: active ? 'var(--npp-accent)' : 'var(--npp-text)',
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenPop(openPop === 'eol' ? null : 'eol')}
            className="rounded px-1.5 py-0.5 whitespace-nowrap hover:underline"
            title={t.status.convertEol}
          >
            {eolLabel}
          </button>
          {openPop === 'eol' && (
            <div
              className="animate-npp-pop absolute bottom-7 right-0 z-50 w-44 rounded-md border py-1 font-sans text-xs shadow-xl"
              style={{
                backgroundColor: 'var(--npp-chrome)',
                borderColor: 'var(--npp-border)',
                color: 'var(--npp-text)',
              }}
            >
              {(
                [
                  { id: 'LF', label: t.status.eolUnixLong },
                  { id: 'CRLF', label: t.status.eolWindows },
                  { id: 'CR', label: t.status.eolMacLong },
                ] as Array<{ id: EolType; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onConvertEol(opt.id);
                    setOpenPop(null);
                  }}
                  className="flex w-full px-3 py-1.5 text-left"
                  style={{
                    backgroundColor: eol === opt.id ? 'var(--npp-accent-soft)' : 'transparent',
                    color: eol === opt.id ? 'var(--npp-accent)' : 'var(--npp-text)',
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative hidden sm:block">
          <button
            type="button"
            onClick={() => setOpenPop(openPop === 'enc' ? null : 'enc')}
            className="rounded px-1.5 py-0.5 whitespace-nowrap hover:underline"
            title={t.status.changeEncoding}
          >
            {encoding}
          </button>
          {openPop === 'enc' && (
            <div
              className="animate-npp-pop absolute bottom-7 right-0 z-50 w-36 rounded-md border py-1 font-sans text-xs shadow-xl"
              style={{
                backgroundColor: 'var(--npp-chrome)',
                borderColor: 'var(--npp-border)',
                color: 'var(--npp-text)',
              }}
            >
              {(['UTF-8', 'UTF-8-BOM', 'ISO-8859-1', 'ASCII'] as EncodingType[]).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    onSetEncoding(opt);
                    setOpenPop(null);
                  }}
                  className="flex w-full px-3 py-1.5 text-left"
                  style={{
                    backgroundColor: encoding === opt ? 'var(--npp-accent-soft)' : 'transparent',
                    color: encoding === opt ? 'var(--npp-accent)' : 'var(--npp-text)',
                  }}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}
        </div>

        <span className="hidden whitespace-nowrap lg:inline" style={{ color: 'var(--npp-text-subtle)' }}>
          {stats.overwriteMode ? 'OVR' : 'INS'}
        </span>

        <button
          type="button"
          onClick={onZoomReset}
          className="hidden rounded px-1 py-0.5 whitespace-nowrap hover:underline sm:inline"
          title={t.status.resetZoom}
        >
          {zoomPercent}%
        </button>
      </div>
    </div>
  );
};
