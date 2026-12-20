import { Completion, CompletionContext, CompletionResult } from '@codemirror/autocomplete';
import { LanguageId } from '../types/editor';

const LANGUAGE_SNIPPETS: Partial<Record<LanguageId, Completion[]>> = {
  bash: [
    { label: 'if', type: 'keyword', detail: 'Bloco condicional', apply: 'if [[ ${condicao} ]]; then\n    \nfi' },
    { label: 'for', type: 'keyword', detail: 'Loop for', apply: 'for item in "${lista[@]}"; do\n    \ndone' },
    { label: 'while', type: 'keyword', detail: 'Loop while', apply: 'while read -r linha; do\n    \ndone' },
    { label: 'function', type: 'keyword', detail: 'Declarar função', apply: 'minha_funcao() {\n    \n}' },
    { label: 'echo', type: 'function', detail: 'Imprimir texto' },
    { label: 'printf', type: 'function', detail: 'Imprimir formatado' },
    { label: 'systemctl', type: 'keyword', detail: 'Gerenciar serviços systemd' },
    { label: 'journalctl', type: 'keyword', detail: 'Consultar logs do systemd' },
    { label: 'grep', type: 'function', detail: 'Buscar padrão em texto' },
    { label: 'awk', type: 'function', detail: 'Processar colunas/texto' },
    { label: 'sed', type: 'function', detail: 'Substituir em fluxo' },
    { label: 'curl', type: 'function', detail: 'Requisição HTTP' },
    { label: 'chmod', type: 'function', detail: 'Alterar permissões' },
    { label: 'chown', type: 'function', detail: 'Alterar proprietário' },
    { label: 'mkdir', type: 'function', detail: 'Criar diretório' },
    { label: 'tar', type: 'function', detail: 'Compactar / extrair' },
    { label: 'set -euo pipefail', type: 'snippet', detail: 'Modo estrito seguro' },
    { label: '#!/usr/bin/env bash', type: 'snippet', detail: 'Shebang Bash' },
    { label: 'export', type: 'keyword', detail: 'Exportar variável' },
    { label: 'local', type: 'keyword', detail: 'Variável local' },
    { label: 'return', type: 'keyword', detail: 'Retornar código' },
    { label: 'exit', type: 'keyword', detail: 'Encerrar script' },
  ],
  sql: [
    { label: 'SELECT', type: 'keyword' },
    { label: 'FROM', type: 'keyword' },
    { label: 'WHERE', type: 'keyword' },
    { label: 'INNER JOIN', type: 'keyword' },
    { label: 'LEFT JOIN', type: 'keyword' },
    { label: 'RIGHT JOIN', type: 'keyword' },
    { label: 'GROUP BY', type: 'keyword' },
    { label: 'ORDER BY', type: 'keyword' },
    { label: 'HAVING', type: 'keyword' },
    { label: 'LIMIT', type: 'keyword' },
    { label: 'INSERT INTO', type: 'keyword' },
    { label: 'UPDATE', type: 'keyword' },
    { label: 'DELETE FROM', type: 'keyword' },
    { label: 'CREATE TABLE IF NOT EXISTS', type: 'snippet' },
    { label: 'ALTER TABLE', type: 'keyword' },
    { label: 'COUNT', type: 'function' },
    { label: 'SUM', type: 'function' },
    { label: 'AVG', type: 'function' },
    { label: 'ROUND', type: 'function' },
    { label: 'COALESCE', type: 'function' },
    { label: 'DATE_TRUNC', type: 'function' },
    { label: 'DISTINCT', type: 'keyword' },
    { label: 'PRIMARY KEY', type: 'keyword' },
    { label: 'REFERENCES', type: 'keyword' },
    { label: 'NOT NULL', type: 'keyword' },
    { label: 'DEFAULT', type: 'keyword' },
  ],
  python: [
    { label: 'def', type: 'keyword', detail: 'Definir função', apply: 'def nome():\n    ' },
    { label: 'class', type: 'keyword', detail: 'Definir classe', apply: 'class Nome:\n    def __init__(self):\n        ' },
    { label: 'import', type: 'keyword' },
    { label: 'from', type: 'keyword' },
    { label: 'return', type: 'keyword' },
    { label: 'print', type: 'function' },
    { label: 'range', type: 'function' },
    { label: 'enumerate', type: 'function' },
    { label: 'isinstance', type: 'function' },
    { label: 'async', type: 'keyword' },
    { label: 'await', type: 'keyword' },
    { label: 'try', type: 'keyword', apply: 'try:\n    \nexcept Exception as e:\n    ' },
    { label: 'with', type: 'keyword', apply: 'with open("arquivo", "r", encoding="utf-8") as f:\n    ' },
    { label: 'lambda', type: 'keyword' },
    { label: 'if __name__ == "__main__":', type: 'snippet' },
  ],
  javascript: [
    { label: 'function', type: 'keyword' },
    { label: 'const', type: 'keyword' },
    { label: 'let', type: 'keyword' },
    { label: 'return', type: 'keyword' },
    { label: 'async', type: 'keyword' },
    { label: 'await', type: 'keyword' },
    { label: 'export', type: 'keyword' },
    { label: 'import', type: 'keyword' },
    { label: 'console.log', type: 'function' },
    { label: 'console.error', type: 'function' },
    { label: 'JSON.parse', type: 'function' },
    { label: 'JSON.stringify', type: 'function' },
    { label: 'fetch', type: 'function' },
    { label: 'Promise.all', type: 'function' },
    { label: 'try', type: 'keyword', apply: 'try {\n  \n} catch (err) {\n  \n}' },
  ],
  typescript: [
    { label: 'interface', type: 'keyword' },
    { label: 'type', type: 'keyword' },
    { label: 'function', type: 'keyword' },
    { label: 'const', type: 'keyword' },
    { label: 'return', type: 'keyword' },
    { label: 'async', type: 'keyword' },
    { label: 'await', type: 'keyword' },
    { label: 'export', type: 'keyword' },
    { label: 'import', type: 'keyword' },
    { label: 'Record', type: 'type' },
    { label: 'Partial', type: 'type' },
    { label: 'Promise', type: 'type' },
    { label: 'console.log', type: 'function' },
  ],
  dockerfile: [
    { label: 'FROM', type: 'keyword' },
    { label: 'WORKDIR', type: 'keyword' },
    { label: 'COPY', type: 'keyword' },
    { label: 'ADD', type: 'keyword' },
    { label: 'RUN', type: 'keyword' },
    { label: 'ENV', type: 'keyword' },
    { label: 'ARG', type: 'keyword' },
    { label: 'EXPOSE', type: 'keyword' },
    { label: 'VOLUME', type: 'keyword' },
    { label: 'USER', type: 'keyword' },
    { label: 'CMD', type: 'keyword' },
    { label: 'ENTRYPOINT', type: 'keyword' },
    { label: 'HEALTHCHECK', type: 'keyword' },
  ],
  ini: [
    { label: '[Unit]', type: 'keyword', detail: 'Seção systemd' },
    { label: '[Service]', type: 'keyword', detail: 'Seção systemd' },
    { label: '[Install]', type: 'keyword', detail: 'Seção systemd' },
    { label: 'Description=', type: 'property' },
    { label: 'After=network.target', type: 'property' },
    { label: 'ExecStart=', type: 'property' },
    { label: 'Restart=always', type: 'property' },
    { label: 'WorkingDirectory=', type: 'property' },
    { label: 'Environment=', type: 'property' },
    { label: 'WantedBy=multi-user.target', type: 'property' },
  ],
  go: [
    { label: 'package', type: 'keyword' },
    { label: 'import', type: 'keyword' },
    { label: 'func', type: 'keyword' },
    { label: 'struct', type: 'keyword' },
    { label: 'interface', type: 'keyword' },
    { label: 'return', type: 'keyword' },
    { label: 'defer', type: 'keyword' },
    { label: 'fmt.Println', type: 'function' },
    { label: 'if err != nil', type: 'snippet', apply: 'if err != nil {\n\treturn err\n}' },
  ],
  rust: [
    { label: 'fn', type: 'keyword' },
    { label: 'let mut', type: 'keyword' },
    { label: 'pub', type: 'keyword' },
    { label: 'struct', type: 'keyword' },
    { label: 'enum', type: 'keyword' },
    { label: 'impl', type: 'keyword' },
    { label: 'match', type: 'keyword' },
    { label: 'println!', type: 'function' },
    { label: 'Result', type: 'type' },
    { label: 'Option', type: 'type' },
  ],
  cpp: [
    { label: '#include', type: 'keyword' },
    { label: 'int main()', type: 'snippet', apply: 'int main(int argc, char** argv) {\n    \n    return 0;\n}' },
    { label: 'std::cout', type: 'function' },
    { label: 'std::string', type: 'type' },
    { label: 'std::vector', type: 'type' },
    { label: 'return', type: 'keyword' },
    { label: 'struct', type: 'keyword' },
    { label: 'class', type: 'keyword' },
    { label: 'const', type: 'keyword' },
  ],
  php: [
    { label: '<?php', type: 'snippet' },
    { label: 'function', type: 'keyword' },
    { label: 'class', type: 'keyword' },
    { label: 'public', type: 'keyword' },
    { label: 'private', type: 'keyword' },
    { label: 'return', type: 'keyword' },
    { label: 'foreach', type: 'keyword' },
    { label: 'echo', type: 'function' },
    { label: 'array_map', type: 'function' },
    { label: 'json_encode', type: 'function' },
    { label: 'json_decode', type: 'function' },
  ],
  css: [
    { label: 'font-size', type: 'property', detail: 'CSS', apply: 'font-size: ' },
    { label: 'font-family', type: 'property', detail: 'CSS', apply: 'font-family: ' },
    { label: 'font-weight', type: 'property', detail: 'CSS', apply: 'font-weight: ' },
    { label: 'font-style', type: 'property', detail: 'CSS', apply: 'font-style: ' },
    { label: 'font-variant', type: 'property', detail: 'CSS', apply: 'font-variant: ' },
    { label: 'font', type: 'property', detail: 'CSS', apply: 'font: ' },
    { label: 'color', type: 'property', detail: 'CSS', apply: 'color: ' },
    { label: 'background', type: 'property', detail: 'CSS', apply: 'background: ' },
    { label: 'background-color', type: 'property', detail: 'CSS', apply: 'background-color: ' },
    { label: 'background-image', type: 'property', detail: 'CSS', apply: 'background-image: ' },
    { label: 'display', type: 'property', detail: 'CSS', apply: 'display: ' },
    { label: 'position', type: 'property', detail: 'CSS', apply: 'position: ' },
    { label: 'flex', type: 'property', detail: 'CSS', apply: 'flex: ' },
    { label: 'flex-direction', type: 'property', detail: 'CSS', apply: 'flex-direction: ' },
    { label: 'justify-content', type: 'property', detail: 'CSS', apply: 'justify-content: ' },
    { label: 'align-items', type: 'property', detail: 'CSS', apply: 'align-items: ' },
    { label: 'gap', type: 'property', detail: 'CSS', apply: 'gap: ' },
    { label: 'grid-template-columns', type: 'property', detail: 'CSS', apply: 'grid-template-columns: ' },
    { label: 'margin', type: 'property', detail: 'CSS', apply: 'margin: ' },
    { label: 'padding', type: 'property', detail: 'CSS', apply: 'padding: ' },
    { label: 'width', type: 'property', detail: 'CSS', apply: 'width: ' },
    { label: 'height', type: 'property', detail: 'CSS', apply: 'height: ' },
    { label: 'max-width', type: 'property', detail: 'CSS', apply: 'max-width: ' },
    { label: 'min-height', type: 'property', detail: 'CSS', apply: 'min-height: ' },
    { label: 'border', type: 'property', detail: 'CSS', apply: 'border: ' },
    { label: 'border-radius', type: 'property', detail: 'CSS', apply: 'border-radius: ' },
    { label: 'box-shadow', type: 'property', detail: 'CSS', apply: 'box-shadow: ' },
    { label: 'text-align', type: 'property', detail: 'CSS', apply: 'text-align: ' },
    { label: 'text-decoration', type: 'property', detail: 'CSS', apply: 'text-decoration: ' },
    { label: 'line-height', type: 'property', detail: 'CSS', apply: 'line-height: ' },
    { label: 'letter-spacing', type: 'property', detail: 'CSS', apply: 'letter-spacing: ' },
    { label: 'overflow', type: 'property', detail: 'CSS', apply: 'overflow: ' },
    { label: 'opacity', type: 'property', detail: 'CSS', apply: 'opacity: ' },
    { label: 'cursor', type: 'property', detail: 'CSS', apply: 'cursor: ' },
    { label: 'transition', type: 'property', detail: 'CSS', apply: 'transition: ' },
    { label: 'transform', type: 'property', detail: 'CSS', apply: 'transform: ' },
    { label: 'z-index', type: 'property', detail: 'CSS', apply: 'z-index: ' },
    { label: '@media', type: 'keyword', detail: 'Media query', apply: '@media (max-width: 768px) {\n  \n}' },
    { label: '@keyframes', type: 'keyword', detail: 'Animação CSS', apply: '@keyframes nome {\n  from { }\n  to { }\n}' },
    { label: ':root', type: 'keyword', detail: 'Variáveis CSS', apply: ':root {\n  --cor-principal: #2ec27e;\n}' },
  ],
  html: [
    { label: 'div', type: 'type', detail: 'HTML', apply: '<div></div>' },
    { label: 'span', type: 'type', detail: 'HTML', apply: '<span></span>' },
    { label: 'section', type: 'type', detail: 'HTML', apply: '<section></section>' },
    { label: 'header', type: 'type', detail: 'HTML', apply: '<header></header>' },
    { label: 'footer', type: 'type', detail: 'HTML', apply: '<footer></footer>' },
    { label: 'main', type: 'type', detail: 'HTML', apply: '<main></main>' },
    { label: 'nav', type: 'type', detail: 'HTML', apply: '<nav></nav>' },
    { label: 'h1', type: 'type', detail: 'HTML', apply: '<h1></h1>' },
    { label: 'h2', type: 'type', detail: 'HTML', apply: '<h2></h2>' },
    { label: 'p', type: 'type', detail: 'HTML', apply: '<p></p>' },
    { label: 'a', type: 'type', detail: 'HTML', apply: '<a href=""></a>' },
    { label: 'button', type: 'type', detail: 'HTML', apply: '<button type="button"></button>' },
    { label: 'form', type: 'type', detail: 'HTML', apply: '<form action=""></form>' },
    { label: 'input', type: 'type', detail: 'HTML', apply: '<input type="text" />' },
    { label: 'img', type: 'type', detail: 'HTML', apply: '<img src="" alt="" />' },
    { label: 'ul', type: 'type', detail: 'HTML', apply: '<ul>\n  <li></li>\n</ul>' },
    { label: 'table', type: 'type', detail: 'HTML', apply: '<table>\n  <tr><td></td></tr>\n</table>' },
    { label: 'script', type: 'type', detail: 'HTML', apply: '<script></script>' },
    { label: 'style', type: 'type', detail: 'HTML', apply: '<style></style>' },
    { label: 'link', type: 'type', detail: 'HTML', apply: '<link rel="stylesheet" href="" />' },
    { label: 'meta', type: 'type', detail: 'HTML', apply: '<meta charset="UTF-8" />' },
    { label: 'font-size', type: 'property', detail: 'CSS', apply: 'font-size: ' },
    { label: 'html5', type: 'snippet', detail: 'Estrutura HTML5', apply: '<!doctype html>\n<html lang="pt-BR">\n<head>\n  <meta charset="UTF-8" />\n  <title>Página</title>\n</head>\n<body>\n  \n</body>\n</html>' },
  ],
  yaml: [
    { label: 'services:', type: 'property', detail: 'Docker Compose' },
    { label: 'image:', type: 'property' },
    { label: 'build:', type: 'property' },
    { label: 'ports:', type: 'property' },
    { label: 'volumes:', type: 'property' },
    { label: 'environment:', type: 'property' },
    { label: 'restart: unless-stopped', type: 'property' },
    { label: 'depends_on:', type: 'property' },
    { label: 'networks:', type: 'property' },
  ],
};

/**
 * Combina palavras já digitadas no documento atual (como o "Word Completion" do Notepad++)
 * com palavras-chave e trechos da linguagem ativa.
 */
export function createNotepadAutocompleteSource(language: LanguageId) {
  return (context: CompletionContext): CompletionResult | null => {
    const word = context.matchBefore(/[\p{L}\p{N}_$#@.-]+/u);
    if (!word) return null;
    if (word.from === word.to && !context.explicit) return null;

    const typed = word.text;
    const typedLower = typed.toLowerCase();

    const optionsMap = new Map<string, Completion>();

    // 1. Snippets e palavras-chave da linguagem
    const langItems = LANGUAGE_SNIPPETS[language] ?? [];
    for (const item of langItems) {
      if (item.label.toLowerCase().includes(typedLower) || context.explicit) {
        optionsMap.set(item.label, item);
      }
    }

    // 2. Palavras existentes no documento atual (máx. 120 para performance instantânea)
    const docText = context.state.doc.toString();
    const scanSlice = docText.length > 150_000 ? docText.slice(0, 150_000) : docText;
    const tokenRe = /[\p{L}_][\p{L}\p{N}_-]{2,48}/gu;
    let match: RegExpExecArray | null;
    let count = 0;

    while ((match = tokenRe.exec(scanSlice)) !== null && count < 120) {
      const token = match[0];
      // Evita sugerir exatamente a palavra que o usuário está terminando de digitar
      if (match.index === word.from && token === typed) continue;
      if (optionsMap.has(token)) continue;
      if (!typed || token.toLowerCase().startsWith(typedLower)) {
        optionsMap.set(token, {
          label: token,
          type: 'text',
          detail: 'documento',
          boost: -1,
        });
        count++;
      }
    }

    const options = Array.from(optionsMap.values());
    if (options.length === 0) return null;

    return {
      from: word.from,
      options,
      validFor: /^[\p{L}\p{N}_$#@.-]*$/u,
    };
  };
}
