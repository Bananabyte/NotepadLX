import dns from 'node:dns/promises';
import net from 'node:net';
import path from 'node:path';
import fs from 'node:fs';
import { Readable, Writable } from 'node:stream';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import * as ftp from 'basic-ftp';
import SftpClient from 'ssh2-sftp-client';

const PORT = Number(process.env.NOTEPADLX_PORT || 38471);
const WEB_ROOT = process.env.NOTEPADLX_WEB_ROOT || path.join(__dirname, 'web');
const ALLOW_PRIVATE_HOSTS = process.env.ALLOW_PRIVATE_FTP_HOSTS !== 'false';
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const CONNECT_TIMEOUT_MS = 12_000;

type Protocol = 'ftp' | 'ftps' | 'sftp';

interface ConnectionParams {
  protocol: Protocol;
  host: string;
  port: number;
  username: string;
  password: string;
  privateKey?: string;
}

interface RemoteEntry {
  name: string;
  path: string;
  type: 'file' | 'dir' | 'link';
  size: number;
  modifyTime: number | null;
}

function isBlockedIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true;
  const [a, b] = parts;
  // Sempre bloqueia não-especificado, loopback, metadata/link-local e multicast
  if (a === 0 || a === 127 || a >= 224) return true;
  if (a === 169 && b === 254) return true;
  if (!ALLOW_PRIVATE_HOSTS) {
    if (a === 10) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }
  return false;
}

function isBlockedIpv6(ip: string): boolean {
  const lower = ip.toLowerCase();
  if (lower === '::' || lower === '::1') return true;
  if (lower.startsWith('fe80:') || lower.startsWith('ff')) return true;
  if (lower.startsWith('::ffff:')) return isBlockedIpv4(lower.slice(7));
  return false;
}

function isBlockedIp(ip: string): boolean {
  const ver = net.isIP(ip);
  if (ver === 4) return isBlockedIpv4(ip);
  if (ver === 6) return isBlockedIpv6(ip);
  return true;
}

async function assertSafeTargetHost(host: string): Promise<void> {
  const cleaned = host.trim();
  if (!cleaned || cleaned.length > 253 || /[\s/@\\?#]/.test(cleaned)) {
    throw new Error('Endereço de servidor inválido.');
  }
  if (net.isIP(cleaned) !== 0) {
    if (isBlockedIp(cleaned)) {
      throw new Error('Endereço IP reservado/loopback não permitido.');
    }
    return;
  }
  const resolved = await dns.lookup(cleaned, { all: true }).catch(() => []);
  if (!resolved.length) {
    throw new Error(`Não foi possível resolver o host "${cleaned}".`);
  }
  for (const r of resolved) {
    if (isBlockedIp(r.address)) {
      throw new Error('O domínio resolve para um endereço reservado/loopback não permitido.');
    }
  }
}

function validateRemotePath(raw: unknown, fallback = '/'): string {
  const input = typeof raw === 'string' && raw.trim() ? raw.trim() : fallback;
  if (input.includes('\0') || input.length > 1024) {
    throw new Error('Caminho remoto inválido.');
  }
  return path.posix.normalize(input.startsWith('/') ? input : `/${input}`) || '/';
}

function parseConnection(body: Record<string, unknown>): ConnectionParams {
  const protocolRaw = String(body.protocol ?? '').toLowerCase();
  if (protocolRaw !== 'ftp' && protocolRaw !== 'ftps' && protocolRaw !== 'sftp') {
    throw new Error('Protocolo inválido. Use sftp, ftps ou ftp.');
  }
  const host = typeof body.host === 'string' ? body.host.trim() : '';
  if (!host) throw new Error('Informe o endereço do servidor.');
  const defaultPort = protocolRaw === 'sftp' ? 22 : 21;
  const port = body.port === undefined || body.port === '' ? defaultPort : Number(body.port);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('Porta inválida (use um valor entre 1 e 65535).');
  }
  const username = typeof body.username === 'string' ? body.username.trim() : '';
  if (!username) throw new Error('Informe o usuário.');
  return {
    protocol: protocolRaw,
    host,
    port,
    username,
    password: typeof body.password === 'string' ? body.password : '',
    privateKey:
      typeof body.privateKey === 'string' && body.privateKey.trim().length > 0
        ? body.privateKey
        : undefined,
  };
}

function formatRemoteError(err: unknown): string {
  const msg = err instanceof Error ? err.message : 'Falha na conexão remota.';
  if (/ECONNREFUSED/i.test(msg)) return 'Conexão recusada pelo servidor (verifique host e porta).';
  if (/ETIMEDOUT|timeout/i.test(msg)) return 'Tempo limite excedido ao conectar ao servidor.';
  if (/authentication|530|login incorrect|permission denied/i.test(msg)) {
    return 'Falha de autenticação: usuário, senha ou chave SSH incorretos.';
  }
  if (/no such file|ENOENT|550/i.test(msg)) {
    return 'Arquivo ou pasta não encontrado no servidor remoto.';
  }
  return msg.slice(0, 220);
}

async function withSftp<T>(conn: ConnectionParams, fn: (client: SftpClient) => Promise<T>): Promise<T> {
  await assertSafeTargetHost(conn.host);
  const client = new SftpClient();
  try {
    await client.connect({
      host: conn.host,
      port: conn.port,
      username: conn.username,
      password: conn.privateKey ? undefined : conn.password,
      privateKey: conn.privateKey,
      readyTimeout: CONNECT_TIMEOUT_MS,
    });
    return await fn(client);
  } finally {
    await client.end().catch(() => undefined);
  }
}

async function withFtp<T>(conn: ConnectionParams, fn: (client: ftp.Client) => Promise<T>): Promise<T> {
  await assertSafeTargetHost(conn.host);
  const client = new ftp.Client(CONNECT_TIMEOUT_MS);
  try {
    await client.access({
      host: conn.host,
      port: conn.port,
      user: conn.username,
      password: conn.password,
      secure: conn.protocol === 'ftps',
      secureOptions: conn.protocol === 'ftps' ? { rejectUnauthorized: true } : undefined,
    });
    return await fn(client);
  } finally {
    client.close();
  }
}

function sameOriginGuard(req: Request, res: Response, next: NextFunction) {
  const origin = req.get('origin');
  if (!origin) return next();
  try {
    const originHost = new URL(origin).host;
    const host = req.get('host');
    if (host && originHost !== host) {
      res.status(403).json({ error: 'Origem não autorizada.' });
      return;
    }
  } catch {
    res.status(403).json({ error: 'Origem inválida.' });
    return;
  }
  next();
}

function sortEntries(entries: RemoteEntry[]): RemoteEntry[] {
  return entries.sort((a, b) => {
    const ad = a.type === 'dir' ? 0 : 1;
    const bd = b.type === 'dir' ? 0 : 1;
    if (ad !== bd) return ad - bd;
    return a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' });
  });
}

let initialFilesPayload = process.env.NOTEPADLX_INITIAL_FILES_JSON || '[]';
const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '6mb' }));

app.get('/api/ftp/health', (_req, res) => {
  res.json({ ok: true, protocols: ['sftp', 'ftps', 'ftp'], mode: 'desktop' });
});

app.use('/api/ftp', sameOriginGuard);

app.post('/api/ftp/list', async (req, res) => {
  try {
    const conn = parseConnection(req.body ?? {});
    const remotePath = validateRemotePath(req.body?.path, '/');
    const entries =
      conn.protocol === 'sftp'
        ? await withSftp(conn, async (sftp) => {
            const raw = await sftp.list(remotePath);
            return raw.map<RemoteEntry>((item) => ({
              name: item.name,
              path: path.posix.join(remotePath, item.name),
              type: item.type === 'd' ? 'dir' : item.type === 'l' ? 'link' : 'file',
              size: Number(item.size) || 0,
              modifyTime: typeof item.modifyTime === 'number' ? item.modifyTime : null,
            }));
          })
        : await withFtp(conn, async (client) => {
            const raw = await client.list(remotePath);
            return raw.map<RemoteEntry>((item) => ({
              name: item.name,
              path: path.posix.join(remotePath, item.name),
              type: item.isDirectory ? 'dir' : item.isSymbolicLink ? 'link' : 'file',
              size: Number(item.size) || 0,
              modifyTime: item.modifiedAt ? item.modifiedAt.getTime() : null,
            }));
          });
    res.json({ path: remotePath, entries: sortEntries(entries) });
  } catch (err) {
    res.status(400).json({ error: formatRemoteError(err) });
  }
});

app.post('/api/ftp/read', async (req, res) => {
  try {
    const conn = parseConnection(req.body ?? {});
    const remotePath = validateRemotePath(req.body?.path);
    const content =
      conn.protocol === 'sftp'
        ? await withSftp(conn, async (sftp) => {
            const stat = await sftp.stat(remotePath);
            if (stat.size > MAX_FILE_BYTES) {
              throw new Error('Arquivo excede o limite de 5 MB para edição.');
            }
            const data = await sftp.get(remotePath);
            return Buffer.isBuffer(data) ? data.toString('utf8') : String(data);
          })
        : await withFtp(conn, async (client) => {
            const chunks: Buffer[] = [];
            let total = 0;
            const sink = new Writable({
              write(chunk, _enc, cb) {
                const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
                total += buf.length;
                if (total > MAX_FILE_BYTES) {
                  cb(new Error('Arquivo excede o limite de 5 MB para edição.'));
                  return;
                }
                chunks.push(buf);
                cb();
              },
            });
            await client.downloadTo(sink, remotePath);
            return Buffer.concat(chunks).toString('utf8');
          });
    res.json({ path: remotePath, content });
  } catch (err) {
    res.status(400).json({ error: formatRemoteError(err) });
  }
});

app.post('/api/ftp/write', async (req, res) => {
  try {
    const conn = parseConnection(req.body ?? {});
    const remotePath = validateRemotePath(req.body?.path);
    const content = typeof req.body?.content === 'string' ? req.body.content : '';
    const buf = Buffer.from(content, 'utf8');
    if (buf.length > MAX_FILE_BYTES) {
      res.status(413).json({ error: 'Arquivo excede o limite de 5 MB.' });
      return;
    }
    if (conn.protocol === 'sftp') {
      await withSftp(conn, async (sftp) => {
        await sftp.put(buf, remotePath);
      });
    } else {
      await withFtp(conn, async (client) => {
        await client.uploadFrom(Readable.from(buf), remotePath);
      });
    }
    res.json({ ok: true, path: remotePath, size: buf.length });
  } catch (err) {
    res.status(400).json({ error: formatRemoteError(err) });
  }
});

app.post('/api/ftp/mkdir', async (req, res) => {
  try {
    const conn = parseConnection(req.body ?? {});
    const remotePath = validateRemotePath(req.body?.path);
    if (conn.protocol === 'sftp') {
      await withSftp(conn, async (sftp) => {
        await sftp.mkdir(remotePath, true);
      });
    } else {
      await withFtp(conn, async (client) => {
        await client.ensureDir(remotePath);
      });
    }
    res.json({ ok: true, path: remotePath });
  } catch (err) {
    res.status(400).json({ error: formatRemoteError(err) });
  }
});

app.post('/api/ftp/rename', async (req, res) => {
  try {
    const conn = parseConnection(req.body ?? {});
    const fromPath = validateRemotePath(req.body?.fromPath);
    const toPath = validateRemotePath(req.body?.toPath);
    if (conn.protocol === 'sftp') {
      await withSftp(conn, async (sftp) => {
        await sftp.rename(fromPath, toPath);
      });
    } else {
      await withFtp(conn, async (client) => {
        await client.rename(fromPath, toPath);
      });
    }
    res.json({ ok: true, path: toPath });
  } catch (err) {
    res.status(400).json({ error: formatRemoteError(err) });
  }
});

app.post('/api/ftp/delete', async (req, res) => {
  try {
    const conn = parseConnection(req.body ?? {});
    const remotePath = validateRemotePath(req.body?.path);
    const isDir = Boolean(req.body?.isDir);
    if (remotePath === '/') {
      throw new Error('Não é permitido excluir o diretório raiz.');
    }
    if (conn.protocol === 'sftp') {
      await withSftp(conn, async (sftp) => {
        if (isDir) await sftp.rmdir(remotePath, true);
        else await sftp.delete(remotePath);
      });
    } else {
      await withFtp(conn, async (client) => {
        if (isDir) await client.removeDir(remotePath);
        else await client.remove(remotePath);
      });
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: formatRemoteError(err) });
  }
});

function sendIndex(res: Response) {
  const indexPath = path.join(WEB_ROOT, 'index.html');
  if (!fs.existsSync(indexPath)) {
    res.status(404).send('index.html não encontrado');
    return;
  }
  let html = fs.readFileSync(indexPath, 'utf8');
  if (initialFilesPayload !== '[]') {
    const safeJson = initialFilesPayload.replace(/<\//g, '<\\/');
    html = html.replace(
      '</head>',
      `<script>window.__NOTEPADLX_INITIAL_FILES__=${safeJson};</script>\n</head>`
    );
    initialFilesPayload = '[]';
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.send(html);
}

app.get('/', (_req, res) => sendIndex(res));
app.get('/index.html', (_req, res) => sendIndex(res));
app.use(express.static(WEB_ROOT));
app.get('*', (_req, res) => sendIndex(res));

const server = app.listen(PORT, '127.0.0.1', () => {
  console.log(`NOTEPADLX_READY http://127.0.0.1:${PORT}/`);
});

let shuttingDown = false;
function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  if (typeof server.closeAllConnections === 'function') {
    server.closeAllConnections();
  }
  server.close(() => process.exit(0));
  const timer = setTimeout(() => process.exit(0), 500);
  timer.unref?.();
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
process.on('SIGHUP', shutdown);

// If the Python launcher is killed abruptly (SIGKILL), stop automatically so port 38471 is freed.
const parentPid = Number(process.env.NOTEPADLX_PARENT_PID || 0);
if (parentPid > 1) {
  const watchdog = setInterval(() => {
    try {
      process.kill(parentPid, 0);
    } catch {
      shutdown();
    }
  }, 2000);
  watchdog.unref?.();
}
