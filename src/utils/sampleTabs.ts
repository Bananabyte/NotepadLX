import { EditorSettings, EditorTab } from '../types/editor';

export const DEFAULT_SETTINGS: EditorSettings = {
  colorScheme: 'adwaita-dark',
  fontSize: 13.5,
  tabSize: 4,
  useTabs: false,
  wordWrap: false,
  showWhitespace: false,
  showLineNumbers: true,
  showToolbar: true,
  showSidebar: true,
  sidebarTab: 'files',
  showMinimap: true,
  showStatusBar: true,
  highlightActiveLine: true,
  bracketMatching: true,
  codeFolding: true,
  autoCloseBrackets: true,
  autocomplete: true,
};

export const INITIAL_TABS: EditorTab[] = [
  {
    id: 'tab-welcome',
    name: 'bem-vindo.md',
    language: 'markdown',
    eol: 'LF',
    encoding: 'UTF-8',
    bookmarks: [1],
    lastModified: Date.now(),
    savedContent: `# NotepadLX — Editor de Código para Linux

Um editor leve, rápido e produtivo inspirado no **Notepad++** do Windows, pensado para o fluxo de trabalho no Linux.

## Recursos principais

- **Abas múltiplas** com arrastar para reordenar, clique do meio para fechar e salvamento automático da sessão
- **Destaque de sintaxe** para 18 linguagens (Bash, Python, JS/TS, C/C++, SQL, JSON, YAML, Rust, Go, PHP e mais)
- **Conversão LF / CRLF / CR** com um clique na barra inferior — ideal para editar arquivos entre Linux e Windows
- **Vista dividida** (\`Ctrl+\\\`) e **Comparação lado a lado (Diff)** entre duas abas abertas
- **Localizar e Substituir** com expressões regulares, palavra inteira, busca em todas as abas e marcadores (\`Ctrl+F2\`)
- **Lista de funções**, **Mapa do documento** e **Macro** (gravar e reproduzir transformações)
- **Abrir e baixar arquivos reais** do seu computador — você também pode arrastar arquivos direto para a janela

## Atalhos rápidos

| Atalho | Ação |
| --- | --- |
| \`Ctrl+N\` | Nova aba |
| \`Ctrl+S\` | Baixar / salvar arquivo atual |
| \`Ctrl+F\` / \`Ctrl+H\` | Localizar / Substituir |
| \`Ctrl+Shift+F\` | Localizar em todas as abas |
| \`Ctrl+G\` | Ir para linha |
| \`Ctrl+D\` | Selecionar próxima ocorrência (multi-cursor) |
| \`Ctrl+/\` | Comentar / descomentar linha |
| \`Ctrl+F2\` / \`F2\` | Alternar / próximo marcador |
| \`Ctrl+\\\` | Alternar vista dividida |
| \`F11\` | Modo foco (tela cheia do editor) |
`,
    content: `# NotepadLX — Editor de Código para Linux

Um editor leve, rápido e produtivo inspirado no **Notepad++** do Windows, pensado para o fluxo de trabalho no Linux.

## Recursos principais

- **Abas múltiplas** com arrastar para reordenar, clique do meio para fechar e salvamento automático da sessão
- **Destaque de sintaxe** para 18 linguagens (Bash, Python, JS/TS, C/C++, SQL, JSON, YAML, Rust, Go, PHP e mais)
- **Conversão LF / CRLF / CR** com um clique na barra inferior — ideal para editar arquivos entre Linux e Windows
- **Vista dividida** (\`Ctrl+\\\`) e **Comparação lado a lado (Diff)** entre duas abas abertas
- **Localizar e Substituir** com expressões regulares, palavra inteira, busca em todas as abas e marcadores (\`Ctrl+F2\`)
- **Lista de funções**, **Mapa do documento** e **Macro** (gravar e reproduzir transformações)
- **Abrir e baixar arquivos reais** do seu computador — você também pode arrastar arquivos direto para a janela

## Atalhos rápidos

| Atalho | Ação |
| --- | --- |
| \`Ctrl+N\` | Nova aba |
| \`Ctrl+S\` | Baixar / salvar arquivo atual |
| \`Ctrl+F\` / \`Ctrl+H\` | Localizar / Substituir |
| \`Ctrl+Shift+F\` | Localizar em todas as abas |
| \`Ctrl+G\` | Ir para linha |
| \`Ctrl+D\` | Selecionar próxima ocorrência (multi-cursor) |
| \`Ctrl+/\` | Comentar / descomentar linha |
| \`Ctrl+F2\` / \`F2\` | Alternar / próximo marcador |
| \`Ctrl+\\\` | Alternar vista dividida |
| \`F11\` | Modo foco (tela cheia do editor) |
`,
  },
  {
    id: 'tab-bash',
    name: 'deploy-linux.sh',
    language: 'bash',
    eol: 'LF',
    encoding: 'UTF-8',
    bookmarks: [12, 34],
    lastModified: Date.now() - 1000 * 60 * 15,
    savedContent: `#!/usr/bin/env bash
set -euo pipefail

# Script de implantação rápida para servidores Debian/Ubuntu
APP_NAME="servico-api"
DEPLOY_DIR="/opt/\${APP_NAME}"
BACKUP_DIR="/var/backups/\${APP_NAME}"
LOG_FILE="/var/log/\${APP_NAME}-deploy.log"

log_info() {
    printf '[%s] INFO  %s\\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$1" | tee -a "$LOG_FILE"
}

check_dependencies() {
    for cmd in git curl systemctl jq; do
        if ! command -v "$cmd" >/dev/null 2>&1; then
            echo "Erro: comando obrigatório não encontrado -> $cmd" >&2
            exit 1
        fi
    done
    log_info "Dependências verificadas com sucesso."
}

create_backup() {
    mkdir -p "$BACKUP_DIR"
    local archive="\${BACKUP_DIR}/\${APP_NAME}-$(date +%Y%m%d_%H%M%S).tar.gz"
    if [[ -d "$DEPLOY_DIR" ]]; then
        tar -czf "$archive" -C "$DEPLOY_DIR" .
        log_info "Backup criado em $archive"
    fi
}

restart_service() {
    log_info "Reiniciando serviço systemd: \${APP_NAME}"
    systemctl daemon-reload
    systemctl restart "\${APP_NAME}.service"
    systemctl is-active --quiet "\${APP_NAME}.service"
    log_info "Serviço ativo e respondendo."
}

main() {
    check_dependencies
    create_backup
    restart_service
}

main "$@"
`,
    content: `#!/usr/bin/env bash
set -euo pipefail

# Script de implantação rápida para servidores Debian/Ubuntu
APP_NAME="servico-api"
DEPLOY_DIR="/opt/\${APP_NAME}"
BACKUP_DIR="/var/backups/\${APP_NAME}"
LOG_FILE="/var/log/\${APP_NAME}-deploy.log"

log_info() {
    printf '[%s] INFO  %s\\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$1" | tee -a "$LOG_FILE"
}

check_dependencies() {
    for cmd in git curl systemctl jq; do
        if ! command -v "$cmd" >/dev/null 2>&1; then
            echo "Erro: comando obrigatório não encontrado -> $cmd" >&2
            exit 1
        fi
    done
    log_info "Dependências verificadas com sucesso."
}

create_backup() {
    mkdir -p "$BACKUP_DIR"
    local archive="\${BACKUP_DIR}/\${APP_NAME}-$(date +%Y%m%d_%H%M%S).tar.gz"
    if [[ -d "$DEPLOY_DIR" ]]; then
        tar -czf "$archive" -C "$DEPLOY_DIR" .
        log_info "Backup criado em $archive"
    fi
}

restart_service() {
    log_info "Reiniciando serviço systemd: \${APP_NAME}"
    systemctl daemon-reload
    systemctl restart "\${APP_NAME}.service"
    systemctl is-active --quiet "\${APP_NAME}.service"
    log_info "Serviço ativo e respondendo."
}

main() {
    check_dependencies
    create_backup
    restart_service
}

main "$@"
`,
  },
  {
    id: 'tab-json',
    name: 'config.json',
    language: 'json',
    eol: 'LF',
    encoding: 'UTF-8',
    bookmarks: [],
    lastModified: Date.now() - 1000 * 60 * 30,
    savedContent: `{
  "aplicacao": {
    "nome": "portal-interno",
    "ambiente": "producao",
    "porta": 8080,
    "idioma": "pt-BR"
  },
  "bancoDeDados": {
    "host": "127.0.0.1",
    "porta": 5432,
    "nome": "portal_prod",
    "poolMaximo": 20,
    "ssl": true
  },
  "cache": {
    "driver": "redis",
    "ttlSegundos": 3600,
    "prefixo": "portal:"
  },
  "recursos": [
    "autenticacao",
    "relatorios",
    "exportacao-csv",
    "webhooks"
  ]
}
`,
    content: `{
  "aplicacao": {
    "nome": "portal-interno",
    "ambiente": "producao",
    "porta": 8080,
    "idioma": "pt-BR"
  },
  "bancoDeDados": {
    "host": "127.0.0.1",
    "porta": 5432,
    "nome": "portal_prod",
    "poolMaximo": 20,
    "ssl": true
  },
  "cache": {
    "driver": "redis",
    "ttlSegundos": 3600,
    "prefixo": "portal:"
  },
  "recursos": [
    "autenticacao",
    "relatorios",
    "exportacao-csv",
    "webhooks"
  ]
}
`,
  },
  {
    id: 'tab-sql',
    name: 'consulta.sql',
    language: 'sql',
    eol: 'CRLF',
    encoding: 'UTF-8',
    bookmarks: [],
    lastModified: Date.now() - 1000 * 60 * 60,
    savedContent: `-- Relatório mensal de pedidos por região
CREATE TABLE IF NOT EXISTS resumo_mensal (
    id SERIAL PRIMARY KEY,
    regiao VARCHAR(60) NOT NULL,
    total_pedidos INTEGER DEFAULT 0,
    faturamento NUMERIC(12, 2) NOT NULL
);

SELECT
    c.regiao,
    COUNT(p.id) AS total_pedidos,
    SUM(p.valor_total) AS faturamento,
    ROUND(AVG(p.valor_total), 2) AS ticket_medio
FROM pedidos p
INNER JOIN clientes c ON c.id = p.cliente_id
WHERE p.status = 'concluido'
  AND p.criado_em >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month')
  AND p.criado_em <  DATE_TRUNC('month', CURRENT_DATE)
GROUP BY c.regiao
ORDER BY faturamento DESC;
`,
    content: `-- Relatório mensal de pedidos por região
CREATE TABLE IF NOT EXISTS resumo_mensal (
    id SERIAL PRIMARY KEY,
    regiao VARCHAR(60) NOT NULL,
    total_pedidos INTEGER DEFAULT 0,
    faturamento NUMERIC(12, 2) NOT NULL
);

SELECT
    c.regiao,
    COUNT(p.id) AS total_pedidos,
    SUM(p.valor_total) AS faturamento,
    ROUND(AVG(p.valor_total), 2) AS ticket_medio
FROM pedidos p
INNER JOIN clientes c ON c.id = p.cliente_id
WHERE p.status = 'concluido'
  AND p.criado_em >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month')
  AND p.criado_em <  DATE_TRUNC('month', CURRENT_DATE)
GROUP BY c.regiao
ORDER BY faturamento DESC;
`,
  },
];
