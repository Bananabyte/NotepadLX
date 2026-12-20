import React, { useEffect, useState } from 'react';
import {
  ArrowUp,
  File,
  FilePlus2,
  Folder,
  FolderPlus,
  Loader2,
  Pencil,
  Plug,
  PlugZap,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  FtpCredentials,
  FtpEntry,
  FtpProfile,
  FtpProtocol,
} from '../types/editor';
import {
  checkFtpBackend,
  formatBytes,
  ftpDelete,
  ftpList,
  ftpMkdir,
  ftpRead,
  ftpRename,
  ftpWrite,
  joinPosixPath,
  parentPosixPath,
} from '../utils/ftpClient';

interface FtpPanelProps {
  profiles: FtpProfile[];
  connectedProfile: FtpProfile | null;
  credentialsByProfile: Record<string, FtpCredentials>;
  onSaveProfiles: (next: FtpProfile[]) => void;
  onConnect: (profile: FtpProfile, creds: FtpCredentials) => void;
  onDisconnect: () => void;
  onOpenRemoteFile: (profile: FtpProfile, remotePath: string, content: string) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'warning' | 'error') => void;
}

export const FtpPanel: React.FC<FtpPanelProps> = ({
  profiles,
  connectedProfile,
  credentialsByProfile,
  onSaveProfiles,
  onConnect,
  onDisconnect,
  onOpenRemoteFile,
  onNotify,
}) => {
  const [backendOk, setBackendOk] = useState<boolean | null>(null);
  const [view, setView] = useState<'list' | 'form' | 'browser'>(
    connectedProfile ? 'browser' : 'list'
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(
    connectedProfile?.id ?? profiles[0]?.id ?? null
  );

  // Profile form state (password & key stay strictly in component memory)
  const [name, setName] = useState('');
  const [protocol, setProtocol] = useState<FtpProtocol>('sftp');
  const [host, setHost] = useState('');
  const [port, setPort] = useState('22');
  const [username, setUsername] = useState('');
  const [initialPath, setInitialPath] = useState('/');
  const [password, setPassword] = useState('');
  const [privateKey, setPrivateKey] = useState('');
  const [useKey, setUseKey] = useState(false);

  // Quick password prompt state when connecting to a saved profile
  const [promptProfile, setPromptProfile] = useState<FtpProfile | null>(null);
  const [promptPass, setPromptPass] = useState('');
  const [promptKey, setPromptKey] = useState('');
  const [promptUseKey, setPromptUseKey] = useState(false);

  // Remote browser state
  const [currentPath, setCurrentPath] = useState('/');
  const [entries, setEntries] = useState<FtpEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [inlineAction, setInlineAction] = useState<
    | null
    | { kind: 'newFile' }
    | { kind: 'newDir' }
    | { kind: 'rename'; entry: FtpEntry }
    | { kind: 'delete'; entry: FtpEntry }
  >(null);
  const [inlineInput, setInlineInput] = useState('');

  useEffect(() => {
    checkFtpBackend().then(setBackendOk);
  }, []);

  useEffect(() => {
    if (connectedProfile && view === 'list') {
      setView('browser');
    }
  }, [connectedProfile, view]);

  const loadDirectory = async (
    profile: FtpProfile,
    creds: FtpCredentials,
    targetPath: string
  ) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await ftpList(profile, creds, targetPath);
      setCurrentPath(res.path);
      setEntries(res.entries);
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao listar diretório.';
      setErrorMsg(msg);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleOpenForm = (existing?: FtpProfile) => {
    setErrorMsg(null);
    if (existing) {
      setEditingId(existing.id);
      setName(existing.name);
      setProtocol(existing.protocol);
      setHost(existing.host);
      setPort(String(existing.port));
      setUsername(existing.username);
      setInitialPath(existing.initialPath || '/');
      const cached = credentialsByProfile[existing.id];
      setPassword(cached?.password ?? '');
      setPrivateKey(cached?.privateKey ?? '');
      setUseKey(Boolean(cached?.privateKey));
    } else {
      setEditingId(null);
      setName('');
      setProtocol('sftp');
      setHost('');
      setPort('22');
      setUsername('');
      setInitialPath('/');
      setPassword('');
      setPrivateKey('');
      setUseKey(false);
    }
    setView('form');
  };

  const handleSaveProfile = async (e: React.FormEvent, connectAfter: boolean) => {
    e.preventDefault();
    const trimmedHost = host.trim();
    const trimmedUser = username.trim();
    const parsedPort = Number(port) || (protocol === 'sftp' ? 22 : 21);
    if (!trimmedHost || !trimmedUser) {
      setErrorMsg('Preencha host e usuário.');
      return;
    }

    const profile: FtpProfile = {
      id: editingId ?? `ftp-${Date.now()}`,
      name: name.trim() || `${trimmedUser}@${trimmedHost}`,
      protocol,
      host: trimmedHost,
      port: parsedPort,
      username: trimmedUser,
      initialPath: initialPath.trim() || '/',
    };

    const next = editingId
      ? profiles.map((p) => (p.id === editingId ? profile : p))
      : [...profiles, profile];
    onSaveProfiles(next);
    setSelectedProfileId(profile.id);

    const creds: FtpCredentials = {
      password: useKey ? '' : password,
      privateKey: useKey ? privateKey : undefined,
    };

    if (connectAfter) {
      const ok = await loadDirectory(profile, creds, profile.initialPath);
      if (ok) {
        onConnect(profile, creds);
        setView('browser');
        onNotify(`Conectado a ${profile.name} (${profile.protocol.toUpperCase()}).`, 'success');
      }
    } else {
      setView('list');
      onNotify(`Perfil "${profile.name}" salvo (sem armazenar senha).`, 'info');
    }
  };

  const startConnect = async (profile: FtpProfile) => {
    const cached = credentialsByProfile[profile.id];
    if (cached && (cached.password || cached.privateKey)) {
      const ok = await loadDirectory(profile, cached, profile.initialPath || '/');
      if (ok) {
        onConnect(profile, cached);
        setView('browser');
        onNotify(`Conectado a ${profile.name}.`, 'success');
      }
      return;
    }
    setErrorMsg(null);
    setPromptProfile(profile);
    setPromptPass('');
    setPromptKey('');
    setPromptUseKey(false);
  };

  const handleConfirmPromptConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptProfile) return;
    const creds: FtpCredentials = {
      password: promptUseKey ? '' : promptPass,
      privateKey: promptUseKey ? promptKey : undefined,
    };
    const ok = await loadDirectory(promptProfile, creds, promptProfile.initialPath || '/');
    if (ok) {
      onConnect(promptProfile, creds);
      setPromptProfile(null);
      setView('browser');
      onNotify(`Conectado a ${promptProfile.name}.`, 'success');
    }
  };

  const handleDeleteProfile = (id: string) => {
    const next = profiles.filter((p) => p.id !== id);
    onSaveProfiles(next);
    if (connectedProfile?.id === id) {
      onDisconnect();
      setEntries([]);
    }
    if (selectedProfileId === id) setSelectedProfileId(next[0]?.id ?? null);
  };

  const activeCreds = connectedProfile ? credentialsByProfile[connectedProfile.id] : undefined;

  const handleEntryClick = async (entry: FtpEntry) => {
    if (!connectedProfile || !activeCreds) return;
    if (entry.type === 'dir') {
      await loadDirectory(connectedProfile, activeCreds, entry.path);
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await ftpRead(connectedProfile, activeCreds, entry.path);
      onOpenRemoteFile(connectedProfile, res.path, res.content);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao abrir arquivo remoto.';
      setErrorMsg(msg);
      onNotify(msg, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitInline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inlineAction || !connectedProfile || !activeCreds) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      if (inlineAction.kind === 'newFile') {
        const nameTrim = inlineInput.trim();
        if (!nameTrim) return;
        const full = joinPosixPath(currentPath, nameTrim);
        await ftpWrite(connectedProfile, activeCreds, full, '');
        await loadDirectory(connectedProfile, activeCreds, currentPath);
        onOpenRemoteFile(connectedProfile, full, '');
        onNotify(`Arquivo remoto criado: ${nameTrim}`, 'success');
      } else if (inlineAction.kind === 'newDir') {
        const nameTrim = inlineInput.trim();
        if (!nameTrim) return;
        const full = joinPosixPath(currentPath, nameTrim);
        await ftpMkdir(connectedProfile, activeCreds, full);
        await loadDirectory(connectedProfile, activeCreds, currentPath);
        onNotify(`Pasta remota criada: ${nameTrim}`, 'success');
      } else if (inlineAction.kind === 'rename') {
        const nameTrim = inlineInput.trim();
        if (!nameTrim) return;
        const target = joinPosixPath(parentPosixPath(inlineAction.entry.path), nameTrim);
        await ftpRename(connectedProfile, activeCreds, inlineAction.entry.path, target);
        await loadDirectory(connectedProfile, activeCreds, currentPath);
        onNotify(`Renomeado para ${nameTrim}.`, 'success');
      } else if (inlineAction.kind === 'delete') {
        await ftpDelete(
          connectedProfile,
          activeCreds,
          inlineAction.entry.path,
          inlineAction.entry.type === 'dir'
        );
        await loadDirectory(connectedProfile, activeCreds, currentPath);
        onNotify(`Excluído: ${inlineAction.entry.name}`, 'info');
      }
      setInlineAction(null);
      setInlineInput('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Operação falhou.');
    } finally {
      setBusy(false);
    }
  };

  if (backendOk === false) {
    return (
      <div className="space-y-2 p-1 text-[11px] leading-relaxed" style={{ color: 'var(--npp-text-muted)' }}>
        <p className="font-semibold" style={{ color: 'var(--npp-text)' }}>
          Backend FTP/SFTP não detectado
        </p>
        <p>
          Navegadores não abrem conexões TCP (porta 21/22) diretamente. Para usar FTP/FTPS/SFTP em tempo real, execute o NotepadLX com o servidor Node.js (<span className="font-mono">npm run dev</span> ou <span className="font-mono">npm start</span>).
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-2 text-xs">
      {/* Header action bar */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => handleOpenForm()}
          className="flex flex-1 items-center justify-center gap-1 rounded border py-1 text-[11px] font-medium"
          style={{
            borderColor: 'var(--npp-border)',
            backgroundColor: 'var(--npp-chrome)',
          }}
        >
          <Plus className="h-3 w-3" />
          Novo perfil
        </button>
        {connectedProfile && view !== 'browser' && (
          <button
            type="button"
            onClick={() => setView('browser')}
            className="rounded border px-2 py-1 text-[11px] font-medium"
            style={{ borderColor: 'var(--npp-accent)', color: 'var(--npp-accent)' }}
          >
            Remoto
          </button>
        )}
        {connectedProfile && (
          <button
            type="button"
            title={`Desconectar de ${connectedProfile.name}`}
            onClick={() => {
              onDisconnect();
              setEntries([]);
              setView('list');
              onNotify('Desconectado do servidor remoto.', 'info');
            }}
            className="flex h-[26px] w-7 items-center justify-center rounded border"
            style={{ borderColor: 'var(--npp-dirty)', color: 'var(--npp-dirty)' }}
          >
            <PlugZap className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {errorMsg && (
        <div
          className="rounded border px-2 py-1.5 text-[11px] leading-snug"
          style={{
            borderColor: 'var(--npp-dirty)',
            backgroundColor: 'rgba(224, 108, 117, 0.12)',
            color: 'var(--npp-dirty)',
          }}
        >
          {errorMsg}
        </div>
      )}

      {/* Profile creation/edit form */}
      {view === 'form' && (
        <form onSubmit={(e) => handleSaveProfile(e, true)} className="space-y-2 text-[11px]">
          <input
            type="text"
            placeholder="Nome do perfil (ex.: VPS Produção)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded border px-2 py-1 outline-none"
            style={{
              backgroundColor: 'var(--npp-bg)',
              borderColor: 'var(--npp-border)',
              color: 'var(--npp-text)',
            }}
          />

          <div className="flex gap-1.5">
            <select
              value={protocol}
              onChange={(e) => {
                const p = e.target.value as FtpProtocol;
                setProtocol(p);
                setPort(p === 'sftp' ? '22' : '21');
              }}
              className="rounded border px-1.5 py-1 outline-none"
              style={{
                backgroundColor: 'var(--npp-bg)',
                borderColor: 'var(--npp-border)',
                color: 'var(--npp-text)',
              }}
            >
              <option value="sftp">SFTP</option>
              <option value="ftps">FTPS</option>
              <option value="ftp">FTP</option>
            </select>
            <input
              type="number"
              min={1}
              max={65535}
              placeholder="Porta"
              value={port}
              onChange={(e) => setPort(e.target.value)}
              className="w-16 rounded border px-2 py-1 font-mono outline-none tabular-nums"
              style={{
                backgroundColor: 'var(--npp-bg)',
                borderColor: 'var(--npp-border)',
                color: 'var(--npp-text)',
              }}
            />
          </div>

          <input
            type="text"
            required
            placeholder="Host (ex.: servidor.exemplo.com)"
            value={host}
            onChange={(e) => setHost(e.target.value)}
            className="w-full rounded border px-2 py-1 font-mono outline-none"
            style={{
              backgroundColor: 'var(--npp-bg)',
              borderColor: 'var(--npp-border)',
              color: 'var(--npp-text)',
            }}
          />

          <input
            type="text"
            required
            placeholder="Usuário"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full rounded border px-2 py-1 font-mono outline-none"
            style={{
              backgroundColor: 'var(--npp-bg)',
              borderColor: 'var(--npp-border)',
              color: 'var(--npp-text)',
            }}
          />

          {protocol === 'sftp' && (
            <label className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={useKey}
                onChange={(e) => setUseKey(e.target.checked)}
                className="accent-[#2ec27e]"
              />
              <span style={{ color: 'var(--npp-text-muted)' }}>Usar chave privada SSH</span>
            </label>
          )}

          {useKey && protocol === 'sftp' ? (
            <textarea
              rows={3}
              placeholder="Cole a chave privada PEM/OpenSSH (apenas em memória)"
              value={privateKey}
              onChange={(e) => setPrivateKey(e.target.value)}
              className="w-full rounded border px-2 py-1 font-mono text-[10px] outline-none"
              style={{
                backgroundColor: 'var(--npp-bg)',
                borderColor: 'var(--npp-border)',
                color: 'var(--npp-text)',
              }}
            />
          ) : (
            <input
              type="password"
              placeholder="Senha (mantida apenas na sessão)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded border px-2 py-1 outline-none"
              style={{
                backgroundColor: 'var(--npp-bg)',
                borderColor: 'var(--npp-border)',
                color: 'var(--npp-text)',
              }}
            />
          )}

          <input
            type="text"
            placeholder="Pasta inicial (/)"
            value={initialPath}
            onChange={(e) => setInitialPath(e.target.value)}
            className="w-full rounded border px-2 py-1 font-mono outline-none"
            style={{
              backgroundColor: 'var(--npp-bg)',
              borderColor: 'var(--npp-border)',
              color: 'var(--npp-text)',
            }}
          />

          <p className="text-[10px]" style={{ color: 'var(--npp-text-subtle)' }}>
            Senhas e chaves SSH nunca são salvas no navegador ou em disco.
          </p>

          <div className="flex gap-1.5 pt-1">
            <button
              type="submit"
              disabled={busy}
              className="flex flex-1 items-center justify-center gap-1 rounded py-1.5 font-medium text-white disabled:opacity-50"
              style={{ backgroundColor: 'var(--npp-accent)' }}
            >
              {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plug className="h-3 w-3" />}
              Conectar
            </button>
            <button
              type="button"
              onClick={(e) => handleSaveProfile(e, false)}
              className="rounded border px-2 py-1.5 font-medium"
              style={{ borderColor: 'var(--npp-border)' }}
            >
              Salvar
            </button>
            <button
              type="button"
              onClick={() => setView(connectedProfile ? 'browser' : 'list')}
              className="rounded border px-2 py-1.5"
              style={{ borderColor: 'var(--npp-border)' }}
            >
              Voltar
            </button>
          </div>
        </form>
      )}

      {/* Password prompt for saved profile */}
      {promptProfile && view === 'list' && (
        <form
          onSubmit={handleConfirmPromptConnect}
          className="space-y-2 rounded border p-2 text-[11px]"
          style={{
            backgroundColor: 'var(--npp-chrome)',
            borderColor: 'var(--npp-accent)',
          }}
        >
          <div className="font-semibold">
            Conectar em {promptProfile.name}
          </div>
          <div className="truncate font-mono text-[10px]" style={{ color: 'var(--npp-text-subtle)' }}>
            {promptProfile.protocol.toUpperCase()} · {promptProfile.username}@{promptProfile.host}:{promptProfile.port}
          </div>
          {promptProfile.protocol === 'sftp' && (
            <label className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={promptUseKey}
                onChange={(e) => setPromptUseKey(e.target.checked)}
                className="accent-[#2ec27e]"
              />
              <span style={{ color: 'var(--npp-text-muted)' }}>Chave privada SSH</span>
            </label>
          )}
          {promptUseKey && promptProfile.protocol === 'sftp' ? (
            <textarea
              autoFocus
              rows={3}
              placeholder="Cole sua chave privada..."
              value={promptKey}
              onChange={(e) => setPromptKey(e.target.value)}
              className="w-full rounded border px-2 py-1 font-mono text-[10px] outline-none"
              style={{
                backgroundColor: 'var(--npp-bg)',
                borderColor: 'var(--npp-border)',
                color: 'var(--npp-text)',
              }}
            />
          ) : (
            <input
              autoFocus
              type="password"
              placeholder="Senha da sessão"
              value={promptPass}
              onChange={(e) => setPromptPass(e.target.value)}
              className="w-full rounded border px-2 py-1 outline-none"
              style={{
                backgroundColor: 'var(--npp-bg)',
                borderColor: 'var(--npp-border)',
                color: 'var(--npp-text)',
              }}
            />
          )}
          <div className="flex gap-1.5">
            <button
              type="submit"
              disabled={busy}
              className="flex flex-1 items-center justify-center gap-1 rounded py-1 font-medium text-white"
              style={{ backgroundColor: 'var(--npp-accent)' }}
            >
              {busy && <Loader2 className="h-3 w-3 animate-spin" />}
              Entrar
            </button>
            <button
              type="button"
              onClick={() => setPromptProfile(null)}
              className="rounded border px-2 py-1"
              style={{ borderColor: 'var(--npp-border)' }}
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {/* Saved profiles list */}
      {view === 'list' && (
        <div className="space-y-1 overflow-y-auto">
          {profiles.map((p) => (
            <div
              key={p.id}
              onClick={() => setSelectedProfileId(p.id)}
              className="group rounded border p-2 transition-colors"
              style={{
                borderColor:
                  selectedProfileId === p.id ? 'var(--npp-accent)' : 'var(--npp-border-subtle)',
                backgroundColor:
                  connectedProfile?.id === p.id ? 'var(--npp-accent-soft)' : 'transparent',
              }}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="truncate font-semibold">{p.name}</span>
                <span
                  className="shrink-0 font-mono text-[9px] font-semibold uppercase"
                  style={{ color: 'var(--npp-accent)' }}
                >
                  {p.protocol}
                </span>
              </div>
              <div
                className="truncate font-mono text-[10px]"
                style={{ color: 'var(--npp-text-subtle)' }}
              >
                {p.username}@{p.host}:{p.port}
              </div>
              <div className="mt-1.5 flex items-center gap-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    startConnect(p);
                  }}
                  className="flex flex-1 items-center justify-center gap-1 rounded px-2 py-1 text-[10px] font-medium text-white"
                  style={{ backgroundColor: 'var(--npp-accent)' }}
                >
                  <Plug className="h-3 w-3" />
                  Conectar
                </button>
                <button
                  type="button"
                  title="Editar perfil"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenForm(p);
                  }}
                  className="rounded border p-1"
                  style={{ borderColor: 'var(--npp-border)' }}
                >
                  <Pencil className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  title="Remover perfil"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteProfile(p.id);
                  }}
                  className="rounded border p-1"
                  style={{ borderColor: 'var(--npp-border)', color: 'var(--npp-dirty)' }}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}

          {profiles.length === 0 && (
            <p className="px-1 py-4 text-[11px] leading-relaxed" style={{ color: 'var(--npp-text-subtle)' }}>
              Adicione um perfil SFTP, FTPS ou FTP para navegar, abrir e salvar arquivos diretamente em servidores remotos (como no plugin NppFTP).
            </p>
          )}
        </div>
      )}

      {/* Remote file browser */}
      {view === 'browser' && connectedProfile && activeCreds && (
        <div className="flex min-h-0 flex-1 flex-col gap-1.5">
          <div className="flex items-center justify-between gap-1 text-[10px]">
            <button
              type="button"
              onClick={() => setView('list')}
              className="truncate font-semibold hover:underline"
              style={{ color: 'var(--npp-accent)' }}
              title="Trocar de perfil"
            >
              {connectedProfile.protocol.toUpperCase()} · {connectedProfile.name}
            </button>
            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                title="Pasta acima"
                onClick={() =>
                  loadDirectory(connectedProfile, activeCreds, parentPosixPath(currentPath))
                }
                className="rounded p-1 hover:opacity-100"
                style={{ color: 'var(--npp-text-muted)' }}
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Novo arquivo remoto"
                onClick={() => {
                  setInlineAction({ kind: 'newFile' });
                  setInlineInput('');
                }}
                className="rounded p-1"
                style={{ color: 'var(--npp-text-muted)' }}
              >
                <FilePlus2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Nova pasta remota"
                onClick={() => {
                  setInlineAction({ kind: 'newDir' });
                  setInlineInput('');
                }}
                className="rounded p-1"
                style={{ color: 'var(--npp-text-muted)' }}
              >
                <FolderPlus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Atualizar diretório"
                onClick={() => loadDirectory(connectedProfile, activeCreds, currentPath)}
                className="rounded p-1"
                style={{ color: 'var(--npp-text-muted)' }}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          <div
            className="truncate rounded border px-2 py-1 font-mono text-[10px]"
            style={{
              backgroundColor: 'var(--npp-bg)',
              borderColor: 'var(--npp-border-subtle)',
              color: 'var(--npp-text-muted)',
            }}
            title={currentPath}
          >
            {currentPath}
          </div>

          {inlineAction && (
            <form
              onSubmit={handleSubmitInline}
              className="space-y-1.5 rounded border p-2 text-[11px]"
              style={{
                backgroundColor: 'var(--npp-chrome)',
                borderColor: 'var(--npp-border)',
              }}
            >
              <div className="font-medium">
                {inlineAction.kind === 'newFile'
                  ? 'Novo arquivo remoto'
                  : inlineAction.kind === 'newDir'
                    ? 'Nova pasta remota'
                    : inlineAction.kind === 'rename'
                      ? `Renomear ${inlineAction.entry.name}`
                      : `Excluir ${inlineAction.entry.name}?`}
              </div>
              {inlineAction.kind !== 'delete' && (
                <input
                  autoFocus
                  type="text"
                  value={inlineInput}
                  onChange={(e) => setInlineInput(e.target.value)}
                  className="w-full rounded border px-2 py-1 font-mono text-[11px] outline-none"
                  style={{
                    backgroundColor: 'var(--npp-bg)',
                    borderColor: 'var(--npp-border)',
                    color: 'var(--npp-text)',
                  }}
                />
              )}
              <div className="flex gap-1">
                <button
                  type="submit"
                  className="flex-1 rounded py-1 text-[10px] font-medium text-white"
                  style={{
                    backgroundColor:
                      inlineAction.kind === 'delete' ? 'var(--npp-dirty)' : 'var(--npp-accent)',
                  }}
                >
                  {inlineAction.kind === 'delete' ? 'Excluir' : 'Confirmar'}
                </button>
                <button
                  type="button"
                  onClick={() => setInlineAction(null)}
                  className="rounded border px-2 py-1 text-[10px]"
                  style={{ borderColor: 'var(--npp-border)' }}
                >
                  Cancelar
                </button>
              </div>
            </form>
          )}

          <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto">
            {entries.map((entry) => (
              <div
                key={entry.path}
                onClick={() => handleEntryClick(entry)}
                className="group flex cursor-pointer items-center justify-between gap-1 rounded px-1.5 py-1 transition-colors"
                onMouseEnter={(e) =>
                  (e.currentTarget.style.backgroundColor = 'var(--npp-accent-soft)')
                }
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
              >
                <div className="flex min-w-0 items-center gap-1.5">
                  {entry.type === 'dir' ? (
                    <Folder className="h-3.5 w-3.5 shrink-0" style={{ color: '#e5c07b' }} />
                  ) : (
                    <File className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--npp-text-subtle)' }} />
                  )}
                  <span className="truncate font-mono text-[11px]">{entry.name}</span>
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                  {entry.type !== 'dir' && (
                    <span
                      className="font-mono text-[9px] tabular-nums group-hover:hidden"
                      style={{ color: 'var(--npp-text-subtle)' }}
                    >
                      {formatBytes(entry.size)}
                    </span>
                  )}
                  <button
                    type="button"
                    title="Renomear"
                    onClick={(e) => {
                      e.stopPropagation();
                      setInlineAction({ kind: 'rename', entry });
                      setInlineInput(entry.name);
                    }}
                    className="hidden rounded p-0.5 group-hover:block"
                    style={{ color: 'var(--npp-text-muted)' }}
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    title="Excluir"
                    onClick={(e) => {
                      e.stopPropagation();
                      setInlineAction({ kind: 'delete', entry });
                    }}
                    className="hidden rounded p-0.5 group-hover:block"
                    style={{ color: 'var(--npp-dirty)' }}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
            {!busy && entries.length === 0 && (
              <p className="px-2 py-3 text-[11px]" style={{ color: 'var(--npp-text-subtle)' }}>
                Pasta vazia.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
