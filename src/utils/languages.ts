import { Extension } from '@codemirror/state';
import { StreamLanguage } from '@codemirror/language';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { json } from '@codemirror/lang-json';
import { xml } from '@codemirror/lang-xml';
import { sql } from '@codemirror/lang-sql';
import { markdown } from '@codemirror/lang-markdown';
import { cpp } from '@codemirror/lang-cpp';
import { rust } from '@codemirror/lang-rust';
import { php } from '@codemirror/lang-php';
import { yaml } from '@codemirror/lang-yaml';
import { shell } from '@codemirror/legacy-modes/mode/shell';
import { go } from '@codemirror/legacy-modes/mode/go';
import { properties } from '@codemirror/legacy-modes/mode/properties';
import { dockerFile } from '@codemirror/legacy-modes/mode/dockerfile';
import { FunctionSymbol, LanguageId } from '../types/editor';

export interface LanguageMeta {
  id: LanguageId;
  label: string;
  shortLabel: string;
  extensions: string[];
  commentPrefix: string;
  defaultExt: string;
}

export const LANGUAGES: LanguageMeta[] = [
  { id: 'plaintext', label: 'Texto simples', shortLabel: 'TXT', extensions: ['txt', 'log', 'text'], commentPrefix: '# ', defaultExt: 'txt' },
  { id: 'bash', label: 'Bash / Shell', shortLabel: 'SH', extensions: ['sh', 'bash', 'zsh', 'fish', 'bashrc', 'profile'], commentPrefix: '# ', defaultExt: 'sh' },
  { id: 'javascript', label: 'JavaScript', shortLabel: 'JS', extensions: ['js', 'mjs', 'cjs', 'jsx'], commentPrefix: '// ', defaultExt: 'js' },
  { id: 'typescript', label: 'TypeScript', shortLabel: 'TS', extensions: ['ts', 'mts', 'cts', 'tsx'], commentPrefix: '// ', defaultExt: 'ts' },
  { id: 'python', label: 'Python', shortLabel: 'PY', extensions: ['py', 'pyw', 'pyi'], commentPrefix: '# ', defaultExt: 'py' },
  { id: 'cpp', label: 'C / C++', shortLabel: 'C++', extensions: ['c', 'h', 'cpp', 'cc', 'cxx', 'hpp', 'hh'], commentPrefix: '// ', defaultExt: 'cpp' },
  { id: 'rust', label: 'Rust', shortLabel: 'RS', extensions: ['rs'], commentPrefix: '// ', defaultExt: 'rs' },
  { id: 'go', label: 'Go', shortLabel: 'GO', extensions: ['go'], commentPrefix: '// ', defaultExt: 'go' },
  { id: 'php', label: 'PHP', shortLabel: 'PHP', extensions: ['php', 'phtml'], commentPrefix: '// ', defaultExt: 'php' },
  { id: 'html', label: 'HTML', shortLabel: 'HTML', extensions: ['html', 'htm', 'svelte', 'vue'], commentPrefix: '', defaultExt: 'html' },
  { id: 'css', label: 'CSS', shortLabel: 'CSS', extensions: ['css', 'scss', 'less'], commentPrefix: '', defaultExt: 'css' },
  { id: 'json', label: 'JSON', shortLabel: 'JSON', extensions: ['json', 'jsonc', 'geojson'], commentPrefix: '// ', defaultExt: 'json' },
  { id: 'yaml', label: 'YAML', shortLabel: 'YAML', extensions: ['yaml', 'yml'], commentPrefix: '# ', defaultExt: 'yml' },
  { id: 'xml', label: 'XML / SVG', shortLabel: 'XML', extensions: ['xml', 'svg', 'plist', 'csproj'], commentPrefix: '', defaultExt: 'xml' },
  { id: 'sql', label: 'SQL', shortLabel: 'SQL', extensions: ['sql', 'psql'], commentPrefix: '-- ', defaultExt: 'sql' },
  { id: 'markdown', label: 'Markdown', shortLabel: 'MD', extensions: ['md', 'markdown', 'mdx'], commentPrefix: '', defaultExt: 'md' },
  { id: 'ini', label: 'INI / Conf / .env', shortLabel: 'INI', extensions: ['ini', 'conf', 'cfg', 'env', 'service', 'toml', 'properties'], commentPrefix: '# ', defaultExt: 'conf' },
  { id: 'dockerfile', label: 'Dockerfile', shortLabel: 'DKR', extensions: ['dockerfile'], commentPrefix: '# ', defaultExt: 'Dockerfile' },
];

export function getLanguageMeta(id: LanguageId): LanguageMeta {
  return LANGUAGES.find((l) => l.id === id) ?? LANGUAGES[0];
}

export function detectLanguageFromFile(fileName: string, content?: string): LanguageId {
  const lower = fileName.toLowerCase();
  if (lower === 'dockerfile' || lower.startsWith('dockerfile.')) return 'dockerfile';
  if (lower === '.bashrc' || lower === '.zshrc' || lower === '.profile') return 'bash';
  if (lower === '.env' || lower.startsWith('.env.') || lower.endsWith('.service')) return 'ini';

  const parts = lower.split('.');
  if (parts.length > 1) {
    const ext = parts[parts.length - 1];
    const match = LANGUAGES.find((l) => l.extensions.includes(ext));
    if (match) return match.id;
  }

  if (content) {
    const firstLine = content.split(/\r?\n/, 1)[0].trim();
    if (/^#!.*\b(bash|sh|zsh)\b/.test(firstLine)) return 'bash';
    if (/^#!.*\bpython\b/.test(firstLine)) return 'python';
    if (/^#!.*\bnode\b/.test(firstLine)) return 'javascript';
    if (/^<\?php\b/i.test(firstLine)) return 'php';
    if (/^<!doctype\s+html/i.test(firstLine)) return 'html';
    if (/^<\?xml\b/i.test(firstLine)) return 'xml';
  }

  return 'plaintext';
}

export function getLanguageExtension(lang: LanguageId): Extension {
  switch (lang) {
    case 'javascript':
      return javascript({ jsx: true });
    case 'typescript':
      return javascript({ jsx: true, typescript: true });
    case 'python':
      return python();
    case 'html':
      return html();
    case 'css':
      return css();
    case 'json':
      return json();
    case 'xml':
      return xml();
    case 'sql':
      return sql();
    case 'markdown':
      return markdown();
    case 'cpp':
      return cpp();
    case 'rust':
      return rust();
    case 'php':
      return php();
    case 'yaml':
      return yaml();
    case 'bash':
      return StreamLanguage.define(shell);
    case 'go':
      return StreamLanguage.define(go);
    case 'ini':
      return StreamLanguage.define(properties);
    case 'dockerfile':
      return StreamLanguage.define(dockerFile);
    case 'plaintext':
    default:
      return [];
  }
}

export function extractFunctionSymbols(content: string, lang: LanguageId): FunctionSymbol[] {
  const lines = content.split(/\r?\n/);
  const symbols: FunctionSymbol[] = [];
  const limit = 200;

  for (let i = 0; i < lines.length && symbols.length < limit; i++) {
    const line = lines[i];
    const lineNum = i + 1;

    if (lang === 'markdown') {
      const m = /^(#{1,4})\s+(.+?)\s*$/.exec(line);
      if (m) symbols.push({ name: m[2], kind: 'seção', line: lineNum });
    } else if (lang === 'bash') {
      const m1 = /^\s*(?:function\s+)?([a-zA-Z_][\w-]*)\s*\(\s*\)\s*\{?/.exec(line);
      const m2 = /^\s*function\s+([a-zA-Z_][\w-]*)\s*\{/.exec(line);
      const match = m1 || m2;
      if (match && !['if', 'for', 'while', 'case', 'select'].includes(match[1])) {
        symbols.push({ name: `${match[1]}()`, kind: 'função', line: lineNum });
      }
    } else if (lang === 'javascript' || lang === 'typescript') {
      const fn = /^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s+([a-zA-Z_$][\w$]*)\s*\(/.exec(line);
      const cls = /^\s*(?:export\s+)?(?:abstract\s+)?class\s+([a-zA-Z_$][\w$]*)/.exec(line);
      const arrow = /^\s*(?:export\s+)?(?:const|let|var)\s+([a-zA-Z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[a-zA-Z_$][\w$]*)\s*=>/.exec(line);
      if (fn) symbols.push({ name: `${fn[1]}()`, kind: 'função', line: lineNum });
      else if (cls) symbols.push({ name: cls[1], kind: 'classe', line: lineNum });
      else if (arrow) symbols.push({ name: `${arrow[1]}()`, kind: 'função', line: lineNum });
    } else if (lang === 'python') {
      const def = /^\s*(?:async\s+)?def\s+([a-zA-Z_]\w*)\s*\(/.exec(line);
      const cls = /^\s*class\s+([a-zA-Z_]\w*)/.exec(line);
      if (def) symbols.push({ name: `${def[1]}()`, kind: 'função', line: lineNum });
      else if (cls) symbols.push({ name: cls[1], kind: 'classe', line: lineNum });
    } else if (lang === 'rust') {
      const fn = /^\s*(?:pub(?:\([^)]*\))?\s+)?(?:async\s+)?fn\s+([a-zA-Z_]\w*)/.exec(line);
      const st = /^\s*(?:pub\s+)?(?:struct|enum|trait|impl)\s+([a-zA-Z_]\w*)/.exec(line);
      if (fn) symbols.push({ name: `${fn[1]}()`, kind: 'função', line: lineNum });
      else if (st) symbols.push({ name: st[1], kind: 'classe', line: lineNum });
    } else if (lang === 'go') {
      const fn = /^\s*func\s+(?:\([^)]*\)\s+)?([a-zA-Z_]\w*)\s*\(/.exec(line);
      const ty = /^\s*type\s+([a-zA-Z_]\w*)\s+(?:struct|interface)/.exec(line);
      if (fn) symbols.push({ name: `${fn[1]}()`, kind: 'função', line: lineNum });
      else if (ty) symbols.push({ name: ty[1], kind: 'classe', line: lineNum });
    } else if (lang === 'php') {
      const fn = /^\s*(?:(?:public|protected|private|static)\s+)*function\s+([a-zA-Z_]\w*)\s*\(/.exec(line);
      const cls = /^\s*(?:abstract\s+|final\s+)?class\s+([a-zA-Z_]\w*)/.exec(line);
      if (fn) symbols.push({ name: `${fn[1]}()`, kind: 'função', line: lineNum });
      else if (cls) symbols.push({ name: cls[1], kind: 'classe', line: lineNum });
    } else if (lang === 'cpp') {
      const cls = /^\s*(?:class|struct)\s+([a-zA-Z_]\w*)/.exec(line);
      const fn = /^(?:[\w:*&<>]+\s+)+([a-zA-Z_]\w*)\s*\([^;]*\)\s*(?:const\s*)?\{?\s*$/.exec(line);
      if (cls) symbols.push({ name: cls[1], kind: 'classe', line: lineNum });
      else if (fn && !['if', 'for', 'while', 'switch', 'return'].includes(fn[1])) {
        symbols.push({ name: `${fn[1]}()`, kind: 'função', line: lineNum });
      }
    } else if (lang === 'sql') {
      const tbl = /^\s*CREATE\s+(?:OR\s+REPLACE\s+)?(?:TABLE|VIEW|FUNCTION|PROCEDURE|INDEX)\s+(?:IF\s+NOT\s+EXISTS\s+)?([a-zA-Z_."][\w."]*)/i.exec(line);
      if (tbl) symbols.push({ name: tbl[1], kind: 'tabela', line: lineNum });
    } else if (lang === 'json') {
      const key = /^  "([^"]+)"\s*:/.exec(line);
      if (key) symbols.push({ name: key[1], kind: 'chave', line: lineNum });
    } else if (lang === 'yaml') {
      const key = /^([a-zA-Z_][\w-]*)\s*:/.exec(line);
      if (key) symbols.push({ name: key[1], kind: 'chave', line: lineNum });
    } else if (lang === 'ini') {
      const sec = /^\s*\[([^\]]+)\]\s*$/.exec(line);
      if (sec) symbols.push({ name: sec[1], kind: 'seção', line: lineNum });
    } else if (lang === 'css') {
      const sel = /^([.#a-zA-Z@][^{]+?)\s*\{/.exec(line);
      if (sel) symbols.push({ name: sel[1].trim(), kind: 'seletor', line: lineNum });
    } else if (lang === 'dockerfile') {
      const cmd = /^(FROM|WORKDIR|RUN|COPY|ADD|ENV|EXPOSE|CMD|ENTRYPOINT)\s+(.{1,32})/.exec(line);
      if (cmd) symbols.push({ name: `${cmd[1]} ${cmd[2].trim()}`, kind: 'seção', line: lineNum });
    }
  }

  return symbols;
}
