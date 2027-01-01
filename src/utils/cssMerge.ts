interface CssBlockRange {
  start: number;
  openBrace: number;
  closeBrace: number;
  body: string;
}

/**
 * Finds the first top-level CSS block matching `selectorRegex` while skipping
 * matches that appear inside `/* ... *\/` comments.
 */
function findCssBlock(css: string, selectorRegex: RegExp): CssBlockRange | null {
  const commentRanges: Array<[number, number]> = [];
  const commentRe = /\/\*[\s\S]*?\*\//g;
  let cm: RegExpExecArray | null;
  while ((cm = commentRe.exec(css)) !== null) {
    commentRanges.push([cm.index, cm.index + cm[0].length]);
  }

  const inComment = (pos: number) =>
    commentRanges.some(([s, e]) => pos >= s && pos < e);

  const re = new RegExp(selectorRegex.source, selectorRegex.flags.includes('g') ? selectorRegex.flags : `${selectorRegex.flags}g`);
  let m: RegExpExecArray | null;
  while ((m = re.exec(css)) !== null) {
    if (inComment(m.index)) continue;
    const openBrace = css.indexOf('{', m.index);
    if (openBrace === -1) return null;
    const closeBrace = css.indexOf('}', openBrace + 1);
    if (closeBrace === -1) return null;
    return {
      start: m.index,
      openBrace,
      closeBrace,
      body: css.slice(openBrace + 1, closeBrace),
    };
  }
  return null;
}

function parseDeclarations(blockBody: string): Array<{ prop: string; value: string }> {
  const withoutComments = blockBody.replace(/\/\*[\s\S]*?\*\//g, '');
  const list: Array<{ prop: string; value: string }> = [];
  for (const rawPart of withoutComments.split(';')) {
    const part = rawPart.trim();
    if (!part) continue;
    const colon = part.indexOf(':');
    if (colon === -1) continue;
    const prop = part.slice(0, colon).trim();
    const value = part.slice(colon + 1).trim();
    if (prop && value) list.push({ prop, value });
  }
  return list;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function mergeDeclarationsIntoBlock(
  css: string,
  block: CssBlockRange,
  declarations: Array<{ prop: string; value: string }>
): { css: string; changed: boolean } {
  let body = block.body;
  let changed = false;

  // Detect indentation used inside existing block
  const indentMatch = body.match(/\n([ \t]+)\S/);
  const indent = indentMatch ? indentMatch[1] : '  ';
  const isMultiline = body.includes('\n');

  for (const { prop, value } of declarations) {
    const propRe = new RegExp(`(^|[;{]\\s*|\\n[ \\t]*)(${escapeRegExp(prop)})\\s*:\\s*([^;}]+)(;?)`, 'm');
    if (propRe.test(body)) {
      body = body.replace(propRe, (_all, prefix, p, _oldVal, semi) => {
        return `${prefix}${p}: ${value}${semi || ';'}`;
      });
      changed = true;
    } else {
      const trimmedEnd = body.trimEnd();
      const needsSemi = trimmedEnd.length > 0 && !trimmedEnd.endsWith(';') && !trimmedEnd.endsWith('*/');
      const line = `${indent}${prop}: ${value};`;
      if (!isMultiline && trimmedEnd.trim().length === 0) {
        body = `\n${line}\n`;
      } else if (trimmedEnd.length === 0) {
        body = `\n${line}\n`;
      } else if (isMultiline) {
        body = `${trimmedEnd}${needsSemi ? ';' : ''}\n${line}\n`;
      } else {
        body = `\n${indent}${trimmedEnd.trim()}${needsSemi ? ';' : ''}\n${line}\n`;
      }
      changed = true;
    }
  }

  return {
    css: css.slice(0, block.openBrace + 1) + body + css.slice(block.closeBrace),
    changed,
  };
}

export interface SmartCssMergeResult {
  merged: boolean;
  content: string;
  mergedRoot: boolean;
  mergedBody: boolean;
  addedImport: boolean;
}

/**
 * Smartly merges CSS template snippets into an existing stylesheet:
 * - Places `@import` rules at the top (skipping exact duplicates).
 * - Merges `:root { ... }` variables into the existing `:root` block instead of duplicating it.
 * - Merges `body { ... }` properties into the existing `body` block if present.
 */
export function smartMergeCssSnippet(
  existingCss: string,
  snippetCss: string
): SmartCssMergeResult {
  const existingHasRoot = Boolean(findCssBlock(existingCss, /(?:^|\s):root\s*\{/));
  const snippetRoot = findCssBlock(snippetCss, /(?:^|\s):root\s*\{/);

  if (!existingHasRoot || !snippetRoot) {
    return {
      merged: false,
      content: existingCss,
      mergedRoot: false,
      mergedBody: false,
      addedImport: false,
    };
  }

  let out = existingCss;
  let mergedRoot = false;
  let mergedBody = false;
  let addedImport = false;

  // 1) Merge @import rules to the very top of the stylesheet (CSS requires @import first)
  const importRe = /@import\s+url\([^)]+\)[^;]*;/g;
  const snippetImports = snippetCss.match(importRe) ?? [];
  const missingImports = snippetImports.filter((imp) => !out.includes(imp.trim()));

  // Preserve leading HTML <link> comment from Google Fonts template if present
  const leadingCommentMatch = snippetCss.match(/^\s*(\/\*[\s\S]*?\*\/)/);
  const leadingComment =
    leadingCommentMatch && !out.includes(leadingCommentMatch[1].trim())
      ? `${leadingCommentMatch[1].trim()}\n\n`
      : '';

  if (missingImports.length > 0 || leadingComment) {
    const headerParts: string[] = [];
    if (leadingComment) headerParts.push(leadingComment.trimEnd());
    if (missingImports.length > 0) headerParts.push(missingImports.join('\n'));
    const header = headerParts.join('\n\n');
    out = `${header}\n\n${out.replace(/^\s+/, '')}`;
    addedImport = missingImports.length > 0;
  }

  // 2) Merge :root declarations into the existing :root block (update existing var or append)
  const rootDecls = parseDeclarations(snippetRoot.body);
  const currentRootBlock = findCssBlock(out, /(?:^|\s):root\s*\{/);
  if (currentRootBlock && rootDecls.length > 0) {
    const res = mergeDeclarationsIntoBlock(out, currentRootBlock, rootDecls);
    out = res.css;
    mergedRoot = res.changed;
  }

  // 3) Merge body declarations if both snippet and destination contain a body { ... } block
  const snippetBody = findCssBlock(snippetCss, /(?:^|\s)body\s*\{/);
  if (snippetBody) {
    const bodyDecls = parseDeclarations(snippetBody.body);
    const currentBodyBlock = findCssBlock(out, /(?:^|\s)body\s*\{/);
    if (currentBodyBlock && bodyDecls.length > 0) {
      const res = mergeDeclarationsIntoBlock(out, currentBodyBlock, bodyDecls);
      out = res.css;
      mergedBody = res.changed;
    } else if (bodyDecls.length > 0) {
      const formattedBody = snippetCss.slice(snippetBody.start, snippetBody.closeBrace + 1).trim();
      out = `${out.trimEnd()}\n\n${formattedBody}\n`;
      mergedBody = true;
    }
  }

  // 4) Merge [data-theme="dark"] block if present in snippet (e.g. CSS color variables template)
  const snippetDark = findCssBlock(snippetCss, /(?:^|\s)\[data-theme=["']dark["']\]\s*\{/);
  if (snippetDark) {
    const darkDecls = parseDeclarations(snippetDark.body);
    const currentDarkBlock = findCssBlock(out, /(?:^|\s)\[data-theme=["']dark["']\]\s*\{/);
    if (currentDarkBlock && darkDecls.length > 0) {
      const res = mergeDeclarationsIntoBlock(out, currentDarkBlock, darkDecls);
      out = res.css;
      mergedRoot = mergedRoot || res.changed;
    } else if (darkDecls.length > 0) {
      const formattedDark = snippetCss.slice(snippetDark.start, snippetDark.closeBrace + 1).trim();
      out = `${out.trimEnd()}\n\n${formattedDark}\n`;
      mergedRoot = true;
    }
  }

  return {
    merged: mergedRoot || mergedBody || addedImport,
    content: out,
    mergedRoot,
    mergedBody,
    addedImport,
  };
}
