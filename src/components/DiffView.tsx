import React, { useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowLeftRight, X } from 'lucide-react';
import { EditorTab } from '../types/editor';
import { computeSideBySideDiff } from '../utils/textTransforms';
import { useI18n } from '../i18n/I18nContext';

interface DiffViewProps {
  tabs: EditorTab[];
  initialLeftId: string;
  onClose: () => void;
}

export const DiffView: React.FC<DiffViewProps> = ({
  tabs,
  initialLeftId,
  onClose,
}) => {
  const { t } = useI18n();
  const [leftId, setLeftId] = useState(initialLeftId);
  const [rightId, setRightId] = useState(() => {
    const other = tabs.find((t) => t.id !== initialLeftId);
    return other ? other.id : initialLeftId;
  });
  const [activeDiffIdx, setActiveDiffIdx] = useState(-1);
  const bodyRef = useRef<HTMLDivElement>(null);

  const leftTab = tabs.find((t) => t.id === leftId) ?? tabs[0];
  const rightTab = tabs.find((t) => t.id === rightId) ?? tabs[0];

  const rows = useMemo(
    () => computeSideBySideDiff(leftTab.content, rightTab.content),
    [leftTab.content, rightTab.content]
  );

  const stats = useMemo(() => {
    let added = 0;
    let removed = 0;
    let modified = 0;
    const diffIndices: number[] = [];
    rows.forEach((r, idx) => {
      if (r.type === 'added') {
        added++;
        diffIndices.push(idx);
      } else if (r.type === 'removed') {
        removed++;
        diffIndices.push(idx);
      } else if (r.type === 'modified') {
        modified++;
        diffIndices.push(idx);
      }
    });
    return { added, removed, modified, diffIndices };
  }, [rows]);

  const jumpNextDiff = () => {
    if (stats.diffIndices.length === 0) return;
    const nextPos = stats.diffIndices.findIndex((i) => i > activeDiffIdx);
    const targetRow = nextPos >= 0 ? stats.diffIndices[nextPos] : stats.diffIndices[0];
    setActiveDiffIdx(targetRow);
    const el = bodyRef.current?.querySelector(`[data-row="${targetRow}"]`);
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col"
      style={{
        backgroundColor: 'var(--npp-bg)',
        color: 'var(--npp-text)',
      }}
    >
      {/* Top bar */}
      <div
        className="flex h-12 shrink-0 items-center justify-between gap-4 border-b px-4 text-xs"
        style={{
          backgroundColor: 'var(--npp-chrome)',
          borderColor: 'var(--npp-border)',
        }}
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="font-semibold whitespace-nowrap">{t.diff.title}</span>
          <span className="hidden font-mono text-[11px] tabular-nums sm:inline" style={{ color: 'var(--npp-text-subtle)' }}>
            +{stats.added} · −{stats.removed} · ~{stats.modified}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={jumpNextDiff}
            disabled={stats.diffIndices.length === 0}
            className="flex items-center gap-1 rounded border px-2.5 py-1.5 font-medium whitespace-nowrap disabled:opacity-40"
            style={{
              borderColor: 'var(--npp-border)',
              backgroundColor: 'var(--npp-surface-alt)',
            }}
          >
            <ArrowDown className="h-3.5 w-3.5" />
            {t.diff.nextDiff}
          </button>
          <button
            type="button"
            onClick={() => {
              setLeftId(rightId);
              setRightId(leftId);
            }}
            className="flex items-center gap-1 rounded border px-2.5 py-1.5 font-medium whitespace-nowrap"
            style={{ borderColor: 'var(--npp-border)' }}
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            {t.diff.swap}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1 rounded px-3 py-1.5 font-medium text-white whitespace-nowrap"
            style={{ backgroundColor: 'var(--npp-accent)' }}
          >
            <X className="h-3.5 w-3.5" />
            {t.common.close}
          </button>
        </div>
      </div>

      {/* File selectors */}
      <div
        className="grid shrink-0 grid-cols-2 border-b text-xs"
        style={{
          backgroundColor: 'var(--npp-surface)',
          borderColor: 'var(--npp-border)',
        }}
      >
        <div
          className="flex items-center gap-2 border-r px-3 py-2"
          style={{ borderColor: 'var(--npp-border)' }}
        >
          <span className="shrink-0 text-[11px]" style={{ color: 'var(--npp-text-subtle)' }}>
            {t.diff.left}
          </span>
          <select
            value={leftId}
            onChange={(e) => setLeftId(e.target.value)}
            className="min-w-0 flex-1 rounded border px-2 py-1 text-xs outline-none"
            style={{
              backgroundColor: 'var(--npp-bg)',
              borderColor: 'var(--npp-border)',
              color: 'var(--npp-text)',
            }}
          >
            {tabs.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 px-3 py-2">
          <span className="shrink-0 text-[11px]" style={{ color: 'var(--npp-text-subtle)' }}>
            {t.diff.right}
          </span>
          <select
            value={rightId}
            onChange={(e) => setRightId(e.target.value)}
            className="min-w-0 flex-1 rounded border px-2 py-1 text-xs outline-none"
            style={{
              backgroundColor: 'var(--npp-bg)',
              borderColor: 'var(--npp-border)',
              color: 'var(--npp-text)',
            }}
          >
            {tabs.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Diff grid */}
      <div ref={bodyRef} className="flex-1 overflow-auto font-mono text-xs leading-5">
        {stats.diffIndices.length === 0 && (
          <div
            className="border-b px-4 py-2 text-center font-sans text-xs"
            style={{
              backgroundColor: 'var(--npp-accent-soft)',
              borderColor: 'var(--npp-border-subtle)',
              color: 'var(--npp-accent)',
            }}
          >
            {t.diff.identical}
          </div>
        )}

        <table className="w-full table-fixed border-collapse">
          <tbody>
            {rows.map((row, idx) => {
              const isSelected = idx === activeDiffIdx;
              const leftBg =
                row.type === 'removed'
                  ? 'rgba(224, 108, 117, 0.16)'
                  : row.type === 'modified'
                    ? 'rgba(229, 192, 123, 0.16)'
                    : 'transparent';
              const rightBg =
                row.type === 'added'
                  ? 'rgba(46, 194, 126, 0.16)'
                  : row.type === 'modified'
                    ? 'rgba(46, 194, 126, 0.16)'
                    : 'transparent';

              return (
                <tr
                  key={idx}
                  data-row={idx}
                  style={{
                    outline: isSelected ? '1px solid var(--npp-accent)' : undefined,
                  }}
                >
                  <td
                    className="w-11 select-none border-r px-2 text-right tabular-nums"
                    style={{
                      backgroundColor: 'var(--npp-surface)',
                      borderColor: 'var(--npp-border-subtle)',
                      color: 'var(--npp-text-subtle)',
                    }}
                  >
                    {row.leftLine ?? ''}
                  </td>
                  <td
                    className="w-[calc(50%-2.75rem)] border-r px-2 whitespace-pre-wrap break-all"
                    style={{
                      backgroundColor: leftBg,
                      borderColor: 'var(--npp-border)',
                    }}
                  >
                    {row.leftText}
                  </td>
                  <td
                    className="w-11 select-none border-r px-2 text-right tabular-nums"
                    style={{
                      backgroundColor: 'var(--npp-surface)',
                      borderColor: 'var(--npp-border-subtle)',
                      color: 'var(--npp-text-subtle)',
                    }}
                  >
                    {row.rightLine ?? ''}
                  </td>
                  <td
                    className="w-[calc(50%-2.75rem)] px-2 whitespace-pre-wrap break-all"
                    style={{ backgroundColor: rightBg }}
                  >
                    {row.rightText}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
