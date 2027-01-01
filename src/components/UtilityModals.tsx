import React, { useEffect, useState } from 'react';
import { Check, Copy, RefreshCw, X } from 'lucide-react';
import { EditorTab } from '../types/editor';
import { countWords, generateUuid, sha256Hex } from '../utils/textTransforms';
import { getLanguageMeta } from '../utils/languages';
import { DEB_FILE_NAME, downloadDebPackage } from '../utils/debDownload';
import { useI18n } from '../i18n/I18nContext';

interface ModalShellProps {
  title: string;
  onClose: () => void;
  width?: string;
  children: React.ReactNode;
}

const ModalShell: React.FC<ModalShellProps> = ({
  title,
  onClose,
  width = 'max-w-lg',
  children,
}) => {
  const { t } = useI18n();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`animate-npp-pop w-full ${width} overflow-hidden rounded-lg border shadow-2xl`}
        style={{
          backgroundColor: 'var(--npp-chrome)',
          borderColor: 'var(--npp-border)',
          color: 'var(--npp-text)',
        }}
      >
        <div
          className="flex items-center justify-between border-b px-4 py-2.5"
          style={{ borderColor: 'var(--npp-border-subtle)' }}
        >
          <h2 className="text-sm font-semibold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.modals.closeAria}
            className="flex h-6 w-6 items-center justify-center rounded opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[75vh] overflow-y-auto p-4 text-xs">{children}</div>
      </div>
    </div>
  );
};

export const StatsModal: React.FC<{ tab: EditorTab; onClose: () => void }> = ({
  tab,
  onClose,
}) => {
  const { t, fmt, numberLocale } = useI18n();
  const lines = tab.content.split(/\r?\n/);
  const blankLines = lines.filter((l) => l.trim() === '').length;
  const charsNoSpaces = tab.content.replace(/\s/g, '').length;
  const words = countWords(tab.content);
  const bytes = new Blob([tab.content]).size;
  const maxLineLen = lines.reduce((max, l) => Math.max(max, l.length), 0);
  const meta = getLanguageMeta(tab.language);
  const langLabel = meta.id === 'plaintext' ? t.languages.plaintext : meta.label;

  const rows = [
    [t.modals.statsFile, tab.name],
    [t.modals.statsLanguage, langLabel],
    [t.modals.statsEncoding, `${tab.encoding} · ${tab.eol}`],
    [t.modals.statsTotalLines, lines.length.toLocaleString(numberLocale)],
    [t.modals.statsBlankLines, blankLines.toLocaleString(numberLocale)],
    [t.modals.statsLongestLine, fmt(t.modals.statsCharsUnit, { count: maxLineLen.toLocaleString(numberLocale) })],
    [t.modals.statsWords, words.toLocaleString(numberLocale)],
    [t.modals.statsCharsWithSpaces, tab.content.length.toLocaleString(numberLocale)],
    [t.modals.statsCharsNoSpaces, charsNoSpaces.toLocaleString(numberLocale)],
    [t.modals.statsDiskSize, fmt(t.modals.statsBytesUnit, { count: bytes.toLocaleString(numberLocale) })],
    [t.modals.statsBookmarks, tab.bookmarks.length.toLocaleString(numberLocale)],
  ];

  return (
    <ModalShell title={t.modals.statsTitle} onClose={onClose} width="max-w-md">
      <div className="divide-y" style={{ borderColor: 'var(--npp-border-subtle)' }}>
        {rows.map(([label, val]) => (
          <div
            key={label}
            className="flex items-center justify-between py-2"
            style={{ borderColor: 'var(--npp-border-subtle)' }}
          >
            <span style={{ color: 'var(--npp-text-muted)' }}>{label}</span>
            <span className="font-mono font-medium tabular-nums">{val}</span>
          </div>
        ))}
      </div>
    </ModalShell>
  );
};

export const HashUuidModal: React.FC<{ initialText: string; onClose: () => void }> = ({
  initialText,
  onClose,
}) => {
  const { t } = useI18n();
  const [text, setText] = useState(initialText);
  const [hash, setHash] = useState('');
  const [uuid, setUuid] = useState(() => generateUuid());
  const [copied, setCopied] = useState<'hash' | 'uuid' | null>(null);

  useEffect(() => {
    let active = true;
    sha256Hex(text).then((res) => {
      if (active) setHash(res);
    });
    return () => {
      active = false;
    };
  }, [text]);

  const copy = (val: string, kind: 'hash' | 'uuid') => {
    navigator.clipboard?.writeText(val);
    setCopied(kind);
    setTimeout(() => setCopied(null), 1500);
  };

  return (
    <ModalShell title={t.modals.hashTitle} onClose={onClose} width="max-w-lg">
      <div className="space-y-4">
        <div className="space-y-1.5">
          <label className="block font-medium" style={{ color: 'var(--npp-text-muted)' }}>
            {t.modals.hashInputLabel}
          </label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={4}
            className="w-full rounded border p-2.5 font-mono text-xs outline-none"
            style={{
              backgroundColor: 'var(--npp-bg)',
              borderColor: 'var(--npp-border)',
              color: 'var(--npp-text)',
            }}
          />
          <div className="flex items-center gap-2">
            <input
              readOnly
              value={hash}
              className="flex-1 rounded border px-2.5 py-1.5 font-mono text-[11px] outline-none"
              style={{
                backgroundColor: 'var(--npp-surface)',
                borderColor: 'var(--npp-border-subtle)',
              }}
            />
            <button
              type="button"
              onClick={() => copy(hash, 'hash')}
              className="flex shrink-0 items-center gap-1 rounded border px-2.5 py-1.5 font-medium"
              style={{ borderColor: 'var(--npp-border)' }}
            >
              {copied === 'hash' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {t.common.copy}
            </button>
          </div>
        </div>

        <div
          className="space-y-1.5 border-t pt-3"
          style={{ borderColor: 'var(--npp-border-subtle)' }}
        >
          <label className="block font-medium" style={{ color: 'var(--npp-text-muted)' }}>
            {t.modals.uuidLabel}
          </label>
          <div className="flex items-center gap-2">
            <input
              readOnly
              value={uuid}
              className="flex-1 rounded border px-2.5 py-1.5 font-mono text-xs outline-none"
              style={{
                backgroundColor: 'var(--npp-surface)',
                borderColor: 'var(--npp-border-subtle)',
              }}
            />
            <button
              type="button"
              onClick={() => setUuid(generateUuid())}
              className="flex shrink-0 items-center gap-1 rounded border px-2.5 py-1.5 font-medium"
              style={{ borderColor: 'var(--npp-border)' }}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {t.modals.generate}
            </button>
            <button
              type="button"
              onClick={() => copy(uuid, 'uuid')}
              className="flex shrink-0 items-center gap-1 rounded px-2.5 py-1.5 font-medium text-white"
              style={{ backgroundColor: 'var(--npp-accent)' }}
            >
              {copied === 'uuid' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {t.common.copy}
            </button>
          </div>
        </div>
      </div>
    </ModalShell>
  );
};

export const ShortcutsModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t } = useI18n();
  const s = t.modals.shortcutItems;
  const list = [
    ['Ctrl + N', s.newTab],
    ['Ctrl + O', s.openFile],
    ['Ctrl + S', s.saveFile],
    ['Ctrl + Shift + S', s.saveAll],
    ['Ctrl + W', s.closeTab],
    ['Ctrl + F / Ctrl + H', s.findReplace],
    ['Ctrl + Shift + F', s.findAll],
    ['Ctrl + G', s.gotoLine],
    [`Ctrl + ${t.common.space}`, s.autocomplete],
    ['Ctrl + D', s.multiSelect],
    ['Alt + Click', s.multiCursor],
    ['Alt + Drag', s.rectSelect],
    ['Ctrl + /', s.comment],
    ['Ctrl + Shift + D', s.duplicate],
    ['Alt + ↑ / ↓', s.moveLine],
    ['Ctrl + F2 / F2', s.bookmark],
    ['Ctrl + \\', s.split],
    ['Ctrl + + / - / 0', s.zoom],
    ['F11', s.focus],
  ];

  return (
    <ModalShell title={t.modals.shortcutsTitle} onClose={onClose} width="max-w-md">
      <div className="divide-y" style={{ borderColor: 'var(--npp-border-subtle)' }}>
        {list.map(([key, desc]) => (
          <div
            key={key}
            className="flex items-center justify-between gap-4 py-1.5"
            style={{ borderColor: 'var(--npp-border-subtle)' }}
          >
            <span style={{ color: 'var(--npp-text-muted)' }}>{desc}</span>
            <kbd
              className="shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium"
              style={{
                backgroundColor: 'var(--npp-surface)',
                borderColor: 'var(--npp-border)',
              }}
            >
              {key}
            </kbd>
          </div>
        ))}
      </div>
    </ModalShell>
  );
};

export const AboutModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t, fmt } = useI18n();
  const [dlState, setDlState] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle');
  const [dlMessage, setDlMessage] = useState<string>('');

  const handleDownload = async () => {
    setDlState('loading');
    setDlMessage('');
    const result = await downloadDebPackage();
    if (result.ok) {
      setDlState('ok');
      setDlMessage(fmt(t.modals.aboutDebValid, { size: Math.round(result.sizeBytes / 1024) }));
    } else {
      setDlState('error');
      setDlMessage(result.reason);
    }
  };

  return (
    <ModalShell title={t.modals.aboutTitle} onClose={onClose} width="max-w-md">
      <div className="space-y-3 leading-relaxed">
        <div className="flex items-center gap-3">
          <img
            src="/favicon.svg"
            alt="NotepadLX"
            className="h-10 w-10 shrink-0 object-contain"
          />
          <div>
            <div className="text-sm font-semibold">NotepadLX 1.3.0</div>
            <div className="text-[11px]" style={{ color: 'var(--npp-text-muted)' }}>
              {t.modals.aboutSubtitle}
            </div>
          </div>
        </div>

        <p style={{ color: 'var(--npp-text-muted)' }}>{t.modals.aboutDesc}</p>

        <div
          className="space-y-2 rounded border p-3"
          style={{
            backgroundColor: 'var(--npp-surface)',
            borderColor: 'var(--npp-border-subtle)',
          }}
        >
          <div className="font-semibold">{t.modals.aboutDebTitle}</div>
          <button
            type="button"
            disabled={dlState === 'loading'}
            onClick={handleDownload}
            className="inline-flex items-center gap-2 rounded px-3.5 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
            style={{ backgroundColor: 'var(--npp-accent)' }}
          >
            {dlState === 'loading'
              ? t.modals.aboutDebChecking
              : fmt(t.modals.aboutDebDownload, { file: DEB_FILE_NAME })}
          </button>
          {dlMessage && (
            <p
              className="text-[11px]"
              style={{ color: dlState === 'error' ? 'var(--npp-dirty)' : 'var(--npp-accent)' }}
            >
              {dlMessage}
            </p>
          )}
          <div
            className="rounded border px-2.5 py-1.5 font-mono text-[11px] select-text"
            style={{
              backgroundColor: 'var(--npp-bg)',
              borderColor: 'var(--npp-border)',
            }}
          >
            apt install /home/usuario/Downloads/{DEB_FILE_NAME}
          </div>
          <p className="text-[11px]" style={{ color: 'var(--npp-text-muted)' }}>
            {t.modals.aboutDebNote}{' '}
            <span className="font-mono">notepadlx arquivo.sh</span>.
          </p>
        </div>

        <p className="text-[11px]" style={{ color: 'var(--npp-text-subtle)' }}>
          {t.modals.aboutPrivacy}
        </p>
      </div>
    </ModalShell>
  );
};

export const RenameTabModal: React.FC<{
  initialName: string;
  onConfirm: (newName: string) => void;
  onClose: () => void;
}> = ({ initialName, onConfirm, onClose }) => {
  const { t } = useI18n();
  const [name, setName] = useState(initialName);

  return (
    <ModalShell title={t.modals.renameTitle} onClose={onClose} width="max-w-sm">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const trimmed = name.trim();
          if (trimmed) onConfirm(trimmed);
        }}
        className="space-y-3"
      >
        <div>
          <label className="mb-1 block text-[11px]" style={{ color: 'var(--npp-text-muted)' }}>
            {t.modals.renameLabel}
          </label>
          <input
            autoFocus
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded border px-2.5 py-1.5 font-mono text-xs outline-none"
            style={{
              backgroundColor: 'var(--npp-bg)',
              borderColor: 'var(--npp-border)',
              color: 'var(--npp-text)',
            }}
          />
        </div>
        <div className="flex justify-end gap-2">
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
            {t.common.rename}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

export const ConfirmCloseModal: React.FC<{
  tabName: string;
  onSaveAndClose: () => void;
  onDiscard: () => void;
  onClose: () => void;
}> = ({ tabName, onSaveAndClose, onDiscard, onClose }) => {
  const { t } = useI18n();
  return (
    <ModalShell title={t.modals.confirmCloseTitle} onClose={onClose} width="max-w-sm">
      <div className="space-y-4">
        <p style={{ color: 'var(--npp-text-muted)' }}>
          {t.modals.confirmCloseBodyBefore}
          <strong style={{ color: 'var(--npp-text)' }}>{tabName}</strong>
          {t.modals.confirmCloseBodyAfter}
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded border px-3 py-1.5 font-medium"
            style={{ borderColor: 'var(--npp-border)' }}
          >
            {t.common.cancel}
          </button>
          <button
            type="button"
            onClick={onDiscard}
            className="rounded border px-3 py-1.5 font-medium"
            style={{
              borderColor: 'var(--npp-dirty)',
              color: 'var(--npp-dirty)',
            }}
          >
            {t.modals.discard}
          </button>
          <button
            type="button"
            onClick={onSaveAndClose}
            className="rounded px-3.5 py-1.5 font-medium text-white"
            style={{ backgroundColor: 'var(--npp-accent)' }}
          >
            {t.modals.saveAndClose}
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

export const CreateWorkspaceModal: React.FC<{
  onCreate: (name: string, mode: 'auto' | 'local') => void;
  onClose: () => void;
}> = ({ onCreate, onClose }) => {
  const { t } = useI18n();
  const [name, setName] = useState('');

  return (
    <ModalShell title={t.workspace.createTitle} onClose={onClose} width="max-w-sm">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const trimmed = name.trim();
          if (trimmed) onCreate(trimmed, 'auto');
        }}
        className="space-y-3"
      >
        <div>
          <label className="mb-1 block text-[11px]" style={{ color: 'var(--npp-text-muted)' }}>
            {t.workspace.createLabel}
          </label>
          <input
            autoFocus
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.workspace.createPlaceholder}
            className="w-full rounded border px-2.5 py-1.5 font-mono text-xs outline-none"
            style={{
              backgroundColor: 'var(--npp-bg)',
              borderColor: 'var(--npp-border)',
              color: 'var(--npp-text)',
            }}
          />
          <p className="mt-1.5 text-[10px] leading-relaxed" style={{ color: 'var(--npp-text-subtle)' }}>
            {t.workspace.createHint}
          </p>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded border px-3 py-1.5 font-medium"
            style={{ borderColor: 'var(--npp-border)' }}
          >
            {t.common.cancel}
          </button>
          <button
            type="button"
            disabled={!name.trim()}
            onClick={() => {
              const trimmed = name.trim();
              if (trimmed) onCreate(trimmed, 'local');
            }}
            className="rounded border px-3 py-1.5 font-medium disabled:opacity-45"
            style={{ borderColor: 'var(--npp-border)' }}
          >
            {t.workspace.createLocalBtn}
          </button>
          <button
            type="submit"
            disabled={!name.trim()}
            className="rounded px-3.5 py-1.5 font-medium text-white disabled:opacity-45"
            style={{ backgroundColor: 'var(--npp-accent)' }}
          >
            {t.workspace.createConfirm}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

