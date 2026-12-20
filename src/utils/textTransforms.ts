import { EolType, EncodingType } from '../types/editor';

export function detectEol(raw: string): EolType {
  const crlfCount = (raw.match(/\r\n/g) || []).length;
  const lfOnlyCount = (raw.replace(/\r\n/g, '').match(/\n/g) || []).length;
  const crOnlyCount = (raw.replace(/\r\n/g, '').match(/\r/g) || []).length;
  if (crlfCount >= lfOnlyCount && crlfCount >= crOnlyCount && crlfCount > 0) return 'CRLF';
  if (crOnlyCount > lfOnlyCount && crOnlyCount > 0) return 'CR';
  return 'LF';
}

export function normalizeToLf(raw: string): string {
  return raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
}

export function applyEol(content: string, eol: EolType): string {
  const lf = normalizeToLf(content);
  if (eol === 'CRLF') return lf.replace(/\n/g, '\r\n');
  if (eol === 'CR') return lf.replace(/\n/g, '\r');
  return lf;
}

export function downloadTextFile(
  fileName: string,
  content: string,
  eol: EolType,
  encoding: EncodingType
) {
  const formatted = applyEol(content, eol);
  let parts: BlobPart[];
  if (encoding === 'UTF-8-BOM') {
    parts = [new Uint8Array([0xef, 0xbb, 0xbf]), formatted];
  } else {
    parts = [formatted];
  }
  const blob = new Blob(parts, { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportAsHtmlFile(fileName: string, content: string, dark: boolean) {
  const escaped = content
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const htmlDoc = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>${fileName}</title>
<style>
  body { margin: 0; padding: 24px; background: ${dark ? '#181a1d' : '#ffffff'}; color: ${dark ? '#e6e9ee' : '#1f2328'}; font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 13px; line-height: 1.6; }
  h1 { font-family: system-ui, sans-serif; font-size: 14px; opacity: 0.7; margin: 0 0 12px; }
  pre { margin: 0; white-space: pre-wrap; word-break: break-word; padding: 16px; border-radius: 6px; background: ${dark ? '#202327' : '#f6f8fa'}; border: 1px solid ${dark ? '#32373e' : '#d8dee4'}; }
</style>
</head>
<body>
<h1>${fileName}</h1>
<pre>${escaped}</pre>
</body>
</html>`;
  const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${fileName}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function trimTrailingSpaces(text: string): string {
  return text
    .split('\n')
    .map((l) => l.replace(/[ \t]+$/, ''))
    .join('\n');
}

export function removeEmptyLines(text: string): string {
  return text
    .split('\n')
    .filter((l) => l.trim().length > 0)
    .join('\n');
}

export function removeDuplicateLines(text: string): string {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const line of text.split('\n')) {
    if (!seen.has(line)) {
      seen.add(line);
      out.push(line);
    }
  }
  return out.join('\n');
}

export function sortLines(text: string, direction: 'asc' | 'desc'): string {
  const lines = text.split('\n');
  lines.sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));
  if (direction === 'desc') lines.reverse();
  return lines.join('\n');
}

export function joinLines(text: string): string {
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
    .join(' ');
}

export function toTitleCase(text: string): string {
  return text.toLowerCase().replace(/(^|\s|[^\p{L}])(\p{L})/gu, (_, sep, ch) => sep + ch.toUpperCase());
}

export function tabsToSpaces(text: string, tabSize: number): string {
  return text.replace(/\t/g, ' '.repeat(tabSize));
}

export function spacesToTabs(text: string, tabSize: number): string {
  const re = new RegExp(`^((?: {${tabSize}})+)`, 'gm');
  return text.replace(re, (match) => '\t'.repeat(match.length / tabSize));
}

export function formatJsonText(text: string, tabSize: number): { ok: true; value: string } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(text);
    return { ok: true, value: JSON.stringify(parsed, null, tabSize) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'JSON inválido' };
  }
}

export function minifyJsonText(text: string): { ok: true; value: string } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(text);
    return { ok: true, value: JSON.stringify(parsed) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'JSON inválido' };
  }
}

export function encodeBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
}

export function decodeBase64(text: string): { ok: true; value: string } | { ok: false; error: string } {
  try {
    const clean = text.trim();
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return { ok: true, value: new TextDecoder().decode(bytes) };
  } catch {
    return { ok: false, error: 'Base64 inválido' };
  }
}

export async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateUuid(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export interface DiffRow {
  type: 'same' | 'added' | 'removed' | 'modified';
  leftLine: number | null;
  leftText: string;
  rightLine: number | null;
  rightText: string;
}

/**
 * Computes a side-by-side line diff using Myers/LCS dynamic programming
 * with a fallback line alignment for very large files (>1200 lines).
 */
export function computeSideBySideDiff(leftRaw: string, rightRaw: string): DiffRow[] {
  const a = normalizeToLf(leftRaw).split('\n');
  const b = normalizeToLf(rightRaw).split('\n');
  const n = a.length;
  const m = b.length;

  // Guard for very large files so the browser stays snappy
  if (n * m > 400_000) {
    const rows: DiffRow[] = [];
    const maxLen = Math.max(n, m);
    for (let i = 0; i < maxLen; i++) {
      const hasL = i < n;
      const hasR = i < m;
      if (hasL && hasR) {
        rows.push({
          type: a[i] === b[i] ? 'same' : 'modified',
          leftLine: i + 1,
          leftText: a[i],
          rightLine: i + 1,
          rightText: b[i],
        });
      } else if (hasL) {
        rows.push({ type: 'removed', leftLine: i + 1, leftText: a[i], rightLine: null, rightText: '' });
      } else {
        rows.push({ type: 'added', leftLine: null, leftText: '', rightLine: i + 1, rightText: b[i] });
      }
    }
    return rows;
  }

  const dp: Int32Array[] = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      if (a[i] === b[j]) dp[i][j] = dp[i + 1][j + 1] + 1;
      else dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const rawOps: Array<{ kind: 'same' | 'removed' | 'added'; l?: number; r?: number; text: string }> = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      rawOps.push({ kind: 'same', l: i + 1, r: j + 1, text: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      rawOps.push({ kind: 'removed', l: i + 1, text: a[i] });
      i++;
    } else {
      rawOps.push({ kind: 'added', r: j + 1, text: b[j] });
      j++;
    }
  }
  while (i < n) {
    rawOps.push({ kind: 'removed', l: i + 1, text: a[i] });
    i++;
  }
  while (j < m) {
    rawOps.push({ kind: 'added', r: j + 1, text: b[j] });
    j++;
  }

  // Pair consecutive removed + added blocks as "modified" side-by-side
  const rows: DiffRow[] = [];
  let idx = 0;
  while (idx < rawOps.length) {
    if (rawOps[idx].kind === 'same') {
      rows.push({
        type: 'same',
        leftLine: rawOps[idx].l!,
        leftText: rawOps[idx].text,
        rightLine: rawOps[idx].r!,
        rightText: rawOps[idx].text,
      });
      idx++;
      continue;
    }
    const removed: typeof rawOps = [];
    const added: typeof rawOps = [];
    while (idx < rawOps.length && rawOps[idx].kind === 'removed') {
      removed.push(rawOps[idx++]);
    }
    while (idx < rawOps.length && rawOps[idx].kind === 'added') {
      added.push(rawOps[idx++]);
    }
    const pairs = Math.max(removed.length, added.length);
    for (let k = 0; k < pairs; k++) {
      const rem = removed[k];
      const add = added[k];
      if (rem && add) {
        rows.push({
          type: 'modified',
          leftLine: rem.l!,
          leftText: rem.text,
          rightLine: add.r!,
          rightText: add.text,
        });
      } else if (rem) {
        rows.push({
          type: 'removed',
          leftLine: rem.l!,
          leftText: rem.text,
          rightLine: null,
          rightText: '',
        });
      } else if (add) {
        rows.push({
          type: 'added',
          leftLine: null,
          leftText: '',
          rightLine: add.r!,
          rightText: add.text,
        });
      }
    }
  }
  return rows;
}
