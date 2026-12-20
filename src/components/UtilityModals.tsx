import React, { useEffect, useState } from 'react';
import { Check, Copy, RefreshCw, X } from 'lucide-react';
import { EditorTab } from '../types/editor';
import { countWords, generateUuid, sha256Hex } from '../utils/textTransforms';
import { getLanguageMeta } from '../utils/languages';
import { downloadDebPackage } from '../utils/debDownload';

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
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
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
            aria-label="Fechar janela"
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
  const lines = tab.content.split(/\r?\n/);
  const blankLines = lines.filter((l) => l.trim() === '').length;
  const charsNoSpaces = tab.content.replace(/\s/g, '').length;
  const words = countWords(tab.content);
  const bytes = new Blob([tab.content]).size;
  const maxLineLen = lines.reduce((max, l) => Math.max(max, l.length), 0);
  const meta = getLanguageMeta(tab.language);

  const rows = [
    ['Arquivo', tab.name],
    ['Linguagem', meta.label],
    ['Codificação / EOL', `${tab.encoding} · ${tab.eol}`],
    ['Total de linhas', lines.length.toLocaleString('pt-BR')],
    ['Linhas vazias', blankLines.toLocaleString('pt-BR')],
    ['Maior linha', `${maxLineLen.toLocaleString('pt-BR')} caracteres`],
    ['Palavras', words.toLocaleString('pt-BR')],
    ['Caracteres (com espaços)', tab.content.length.toLocaleString('pt-BR')],
    ['Caracteres (sem espaços)', charsNoSpaces.toLocaleString('pt-BR')],
    ['Tamanho em disco (UTF-8)', `${bytes.toLocaleString('pt-BR')} bytes`],
    ['Marcadores ativos', tab.bookmarks.length.toLocaleString('pt-BR')],
  ];

  return (
    <ModalShell title="Estatísticas do documento" onClose={onClose} width="max-w-md">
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
    <ModalShell title="Gerador SHA-256 e UUID v4" onClose={onClose} width="max-w-lg">
      <div className="space-y-4">
        <div className="space-y-1.5">
          <label className="block font-medium" style={{ color: 'var(--npp-text-muted)' }}>
            Texto para gerar hash SHA-256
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
              Copiar
            </button>
          </div>
        </div>

        <div
          className="space-y-1.5 border-t pt-3"
          style={{ borderColor: 'var(--npp-border-subtle)' }}
        >
          <label className="block font-medium" style={{ color: 'var(--npp-text-muted)' }}>
            UUID v4 aleatório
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
              Gerar
            </button>
            <button
              type="button"
              onClick={() => copy(uuid, 'uuid')}
              className="flex shrink-0 items-center gap-1 rounded px-2.5 py-1.5 font-medium text-white"
              style={{ backgroundColor: 'var(--npp-accent)' }}
            >
              {copied === 'uuid' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              Copiar
            </button>
          </div>
        </div>
      </div>
    </ModalShell>
  );
};

export const ShortcutsModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const list = [
    ['Ctrl + N', 'Criar nova aba'],
    ['Ctrl + O', 'Abrir arquivo local do computador'],
    ['Ctrl + S', 'Salvar / baixar arquivo atual'],
    ['Ctrl + Shift + S', 'Salvar todas as abas alteradas'],
    ['Ctrl + W', 'Fechar aba atual'],
    ['Ctrl + F / Ctrl + H', 'Localizar / Substituir'],
    ['Ctrl + Shift + F', 'Localizar em todas as abas'],
    ['Ctrl + G', 'Ir para linha específica'],
    ['Ctrl + Espaço', 'Abrir sugestões de autocompletar'],
    ['Ctrl + D', 'Selecionar próxima ocorrência (multi-cursor)'],
    ['Alt + Clique', 'Adicionar múltiplos cursores'],
    ['Alt + Arrastar', 'Seleção retangular / em coluna'],
    ['Ctrl + /', 'Comentar ou descomentar linha'],
    ['Ctrl + Shift + D', 'Duplicar linha atual'],
    ['Alt + ↑ / ↓', 'Mover linha para cima ou para baixo'],
    ['Ctrl + F2 / F2', 'Alternar / ir para próximo marcador'],
    ['Ctrl + \\', 'Alternar vista dividida lado a lado'],
    ['Ctrl + + / - / 0', 'Zoom do editor'],
    ['F11', 'Modo foco (tela cheia do editor)'],
  ];

  return (
    <ModalShell title="Atalhos de teclado" onClose={onClose} width="max-w-md">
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
  const [dlState, setDlState] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle');
  const [dlMessage, setDlMessage] = useState<string>('');

  const handleDownload = async () => {
    setDlState('loading');
    setDlMessage('');
    const result = await downloadDebPackage();
    if (result.ok) {
      setDlState('ok');
      setDlMessage(`Download válido (${Math.round(result.sizeBytes / 1024)} KB · assinatura Debian verificada).`);
    } else {
      setDlState('error');
      setDlMessage(result.reason);
    }
  };

  return (
    <ModalShell title="Sobre o NotepadLX" onClose={onClose} width="max-w-md">
      <div className="space-y-3 leading-relaxed">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-lg text-white"
            style={{ backgroundColor: 'var(--npp-accent)' }}
          >
            <span className="font-mono text-base font-bold">LX</span>
          </div>
          <div>
            <div className="text-sm font-semibold">NotepadLX 1.2.1</div>
            <div className="text-[11px]" style={{ color: 'var(--npp-text-muted)' }}>
              Editor de código inspirado no Notepad++ para Linux (com FTP/SFTP e Autocompletar)
            </div>
          </div>
        </div>

        <p style={{ color: 'var(--npp-text-muted)' }}>
          Projetado para oferecer a mesma agilidade do Notepad++ em ambientes Linux (Ubuntu, Debian, Linux Mint, Pop!_OS, Fedora, Arch e derivados), com abas persistentes, conversão direta LF/CRLF, comparação de arquivos, lista de funções e suporte a macros.
        </p>

        <div
          className="space-y-2 rounded border p-3"
          style={{
            backgroundColor: 'var(--npp-surface)',
            borderColor: 'var(--npp-border-subtle)',
          }}
        >
          <div className="font-semibold">Instalar pacote .deb (Debian / Ubuntu)</div>
          <button
            type="button"
            disabled={dlState === 'loading'}
            onClick={handleDownload}
            className="inline-flex items-center gap-2 rounded px-3.5 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
            style={{ backgroundColor: 'var(--npp-accent)' }}
          >
            {dlState === 'loading' ? 'Verificando pacote...' : 'Baixar notepadlx_1.2.1_all.deb'}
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
            apt install /home/usuario/Downloads/notepadlx_1.2.1_all.deb
          </div>
          <p className="text-[11px]" style={{ color: 'var(--npp-text-muted)' }}>
            Já inclui o servidor local para FTP, FTPS e SFTP funcionando direto pelo menu de aplicativos ou com{' '}
            <span className="font-mono">notepadlx arquivo.sh</span>.
          </p>
        </div>

        <p className="text-[11px]" style={{ color: 'var(--npp-text-subtle)' }}>
          Todas as suas abas e configurações ficam salvas localmente. Nenhum texto é enviado para servidores externos.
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
  const [name, setName] = useState(initialName);

  return (
    <ModalShell title="Renomear aba" onClose={onClose} width="max-w-sm">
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
            Nome do arquivo (a linguagem será atualizada pela extensão)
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
            Cancelar
          </button>
          <button
            type="submit"
            className="rounded px-3.5 py-1.5 font-medium text-white"
            style={{ backgroundColor: 'var(--npp-accent)' }}
          >
            Renomear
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
}> = ({ tabName, onSaveAndClose, onDiscard, onClose }) => (
  <ModalShell title="Alterações não salvas" onClose={onClose} width="max-w-sm">
    <div className="space-y-4">
      <p style={{ color: 'var(--npp-text-muted)' }}>
        A aba <strong style={{ color: 'var(--npp-text)' }}>{tabName}</strong> possui alterações não salvas. Deseja baixar o arquivo antes de fechar?
      </p>
      <div className="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded border px-3 py-1.5 font-medium"
          style={{ borderColor: 'var(--npp-border)' }}
        >
          Cancelar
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
          Descartar
        </button>
        <button
          type="button"
          onClick={onSaveAndClose}
          className="rounded px-3.5 py-1.5 font-medium text-white"
          style={{ backgroundColor: 'var(--npp-accent)' }}
        >
          Salvar e fechar
        </button>
      </div>
    </div>
  </ModalShell>
);
