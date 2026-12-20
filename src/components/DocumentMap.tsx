import React, { useMemo, useRef } from 'react';
import { useI18n } from '../i18n/I18nContext';

interface DocumentMapProps {
  content: string;
  bookmarks: number[];
  scrollFraction: number;
  viewportFraction: number;
  onJump: (fraction: number) => void;
}

export const DocumentMap: React.FC<DocumentMapProps> = ({
  content,
  bookmarks,
  scrollFraction,
  viewportFraction,
  onJump,
}) => {
  const { t } = useI18n();
  const containerRef = useRef<HTMLDivElement>(null);

  const previewLines = useMemo(() => {
    const lines = content.split(/\r?\n/);
    return lines.slice(0, 260);
  }, [content]);

  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);
  const totalLines = Math.max(1, previewLines.length);

  const handlePointer = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const ratio = (e.clientY - rect.top) / Math.max(1, rect.height);
    onJump(Math.max(0, Math.min(1, ratio)));
  };

  const indicatorHeightPct = Math.max(12, Math.min(100, viewportFraction * 100));
  const indicatorTopPct = scrollFraction * (100 - indicatorHeightPct);

  return (
    <div
      ref={containerRef}
      onClick={handlePointer}
      onMouseMove={(e) => {
        if (e.buttons === 1) handlePointer(e);
      }}
      title={t.documentMap.title}
      className="relative hidden w-24 shrink-0 cursor-pointer overflow-hidden border-l select-none xl:block"
      style={{
        backgroundColor: 'var(--npp-surface)',
        borderColor: 'var(--npp-border)',
      }}
    >
      {/* Viewport frame */}
      <div
        className="pointer-events-none absolute left-0 right-0 z-10 border-y"
        style={{
          top: `${indicatorTopPct}%`,
          height: `${indicatorHeightPct}%`,
          backgroundColor: 'var(--npp-accent-soft)',
          borderColor: 'var(--npp-accent)',
          opacity: 0.7,
        }}
      />

      <div className="flex flex-col gap-[2px] px-2 py-2">
        {previewLines.map((line, idx) => {
          const lineNum = idx + 1;
          const trimmed = line.trim();
          const leadingSpaces = line.length - line.trimStart().length;
          const indentPct = Math.min(36, leadingSpaces * 2.5);
          const widthPct = Math.min(100 - indentPct, (trimmed.length / 80) * 100);
          const isBookmarked = bookmarkSet.has(lineNum);
          const isHeading = /^#{1,4}\s/.test(trimmed) || /^(function|class|def|CREATE|SELECT)\b/.test(trimmed);

          return (
            <div key={lineNum} className="relative h-[2.5px] w-full">
              {isBookmarked && (
                <span
                  className="absolute -left-1.5 top-0 h-[3px] w-1 rounded-full"
                  style={{ backgroundColor: '#3584e4' }}
                />
              )}
              {trimmed.length > 0 && (
                <div
                  className="h-full rounded-[1px]"
                  style={{
                    marginLeft: `${indentPct}%`,
                    width: `${Math.max(8, widthPct)}%`,
                    backgroundColor: isHeading ? 'var(--npp-accent)' : 'var(--npp-text-subtle)',
                    opacity: isHeading ? 0.65 : totalLines > 120 ? 0.28 : 0.36,
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
