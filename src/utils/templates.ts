import { CodeTemplate, TemplateField } from '../types/templates';
import { encodeGoogleFontQuery } from './googleFonts';
import {
  DEFAULT_COLOR_VARIABLES,
  formatColorVariablesCss,
} from '../components/ColorVariablesEditor';

const STORAGE_KEY = 'notepadlx_templates_v1';

export const BUILTIN_TEMPLATES: CodeTemplate[] = [
  {
    id: 'builtin-html5',
    name: 'HTML5',
    description: 'Página HTML5 com dropdowns de lang/charset e tags opcionais.',
    language: 'html',
    suggestedFilename: '{{filename}}.html',
    builtin: true,
    updatedAt: 0,
    fields: [
      { key: 'filename', label: 'Nome do arquivo', type: 'text', defaultValue: 'index', placeholder: 'index' },
      {
        key: 'lang',
        label: 'Idioma (lang)',
        type: 'select',
        defaultValue: 'pt-BR',
        options: ['pt-BR', 'en', 'es', 'it', 'de', 'fr', 'ru', 'ja', 'zh-CN'],
      },
      {
        key: 'charset',
        label: 'Charset',
        type: 'select',
        defaultValue: 'UTF-8',
        options: ['UTF-8', 'ISO-8859-1', 'UTF-16'],
      },
      { key: 'title', label: 'Título (<title>)', type: 'text', defaultValue: 'Minha Página' },
      { key: 'includeViewport', label: 'Meta viewport (responsivo)', type: 'boolean', defaultValue: 'true' },
      { key: 'includeDescription', label: 'Meta description (SEO)', type: 'boolean', defaultValue: 'true' },
      { key: 'description', label: 'Descrição', type: 'text', defaultValue: 'Descrição da página.' },
      { key: 'includeCss', label: 'Incluir folha de estilo (CSS)', type: 'boolean', defaultValue: 'true' },
      { key: 'cssHref', label: 'Arquivo CSS', type: 'text', defaultValue: 'styles.css' },
      { key: 'includeJs', label: 'Incluir script (JS)', type: 'boolean', defaultValue: 'false' },
      { key: 'jsSrc', label: 'Arquivo JS', type: 'text', defaultValue: 'app.js' },
      { key: 'semanticLayout', label: 'Estrutura semântica (header/main/footer)', type: 'boolean', defaultValue: 'true' },
    ],
    body: `<!DOCTYPE html>
<html lang="{{lang}}">
<head>
  <meta charset="{{charset}}" />
{{#includeViewport}}
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
{{/includeViewport}}
{{#includeDescription}}
  <meta name="description" content="{{description}}" />
{{/includeDescription}}
  <title>{{title}}</title>
{{#includeCss}}
  <link rel="stylesheet" href="{{cssHref}}" />
{{/includeCss}}
</head>
<body>
{{#semanticLayout}}
  <header>
    <h1>{{title}}</h1>
  </header>

  <main>
    <p>Conteúdo principal.</p>
  </main>

  <footer>
    <small>&copy; 2027 {{title}}</small>
  </footer>
{{/semanticLayout}}
{{^semanticLayout}}
  <h1>{{title}}</h1>
{{/semanticLayout}}
{{#includeJs}}
  <script src="{{jsSrc}}" defer></script>
{{/includeJs}}
</body>
</html>
`,
  },
  {
    id: 'builtin-bash',
    name: 'Script Bash',
    description: 'Script shell com modo estrito, checagem de argumentos e função main.',
    language: 'bash',
    suggestedFilename: '{{filename}}.sh',
    builtin: true,
    updatedAt: 0,
    fields: [
      { key: 'filename', label: 'Nome do arquivo', type: 'text', defaultValue: 'script' },
      {
        key: 'shell',
        label: 'Interpretador (shebang)',
        type: 'select',
        defaultValue: '/usr/bin/env bash',
        options: ['/usr/bin/env bash', '/bin/bash', '/bin/sh', '/usr/bin/env zsh'],
      },
      { key: 'description', label: 'Descrição', type: 'text', defaultValue: 'Automação local' },
      { key: 'strictMode', label: 'Modo estrito (set -euo pipefail)', type: 'boolean', defaultValue: 'true' },
      { key: 'includeArgs', label: 'Validar argumento obrigatório', type: 'boolean', defaultValue: 'false' },
      { key: 'includeMain', label: 'Encapsular em função main()', type: 'boolean', defaultValue: 'true' },
    ],
    body: `#!{{shell}}
# {{description}}
{{#strictMode}}
set -euo pipefail
{{/strictMode}}

{{#includeMain}}
main() {
{{#includeArgs}}
  if [[ $# -lt 1 ]]; then
    echo "Uso: $0 <argumento>" >&2
    exit 1
  fi
{{/includeArgs}}
  echo "Executando {{filename}}..."
}

main "$@"
{{/includeMain}}
{{^includeMain}}
echo "Executando {{filename}}..."
{{/includeMain}}
`,
  },
  {
    id: 'builtin-python',
    name: 'Script Python',
    description: 'Script Python 3 com encoding, docstring e argparse opcionais.',
    language: 'python',
    suggestedFilename: '{{filename}}.py',
    builtin: true,
    updatedAt: 0,
    fields: [
      { key: 'filename', label: 'Nome do arquivo', type: 'text', defaultValue: 'main' },
      {
        key: 'encoding',
        label: 'Encoding',
        type: 'select',
        defaultValue: 'utf-8',
        options: ['utf-8', 'latin-1'],
      },
      { key: 'includeShebang', label: 'Incluir shebang python3', type: 'boolean', defaultValue: 'true' },
      { key: 'includeDocstring', label: 'Incluir docstring', type: 'boolean', defaultValue: 'true' },
      { key: 'docstring', label: 'Docstring', type: 'text', defaultValue: 'Módulo principal.' },
      { key: 'includeArgparse', label: 'Incluir argparse (CLI)', type: 'boolean', defaultValue: 'false' },
      { key: 'includeMainGuard', label: 'Incluir if __name__ == "__main__"', type: 'boolean', defaultValue: 'true' },
    ],
    body: `{{#includeShebang}}
#!/usr/bin/env python3
{{/includeShebang}}
# -*- coding: {{encoding}} -*-
{{#includeDocstring}}
"""{{docstring}}"""
{{/includeDocstring}}
{{#includeArgparse}}
import argparse


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="{{docstring}}")
    parser.add_argument("-v", "--verbose", action="store_true", help="Modo detalhado")
    return parser.parse_args()
{{/includeArgparse}}


def main() -> None:
{{#includeArgparse}}
    args = parse_args()
    if args.verbose:
        print("Modo detalhado ativo")
{{/includeArgparse}}
    print("Executando {{filename}}")
{{#includeMainGuard}}


if __name__ == "__main__":
    main()
{{/includeMainGuard}}
`,
  },
  {
    id: 'builtin-dockerfile',
    name: 'Dockerfile',
    description: 'Imagem base, WORKDIR, porta exposta e healthcheck opcional.',
    language: 'dockerfile',
    suggestedFilename: 'Dockerfile',
    builtin: true,
    updatedAt: 0,
    fields: [
      {
        key: 'baseImage',
        label: 'Imagem base',
        type: 'select',
        defaultValue: 'node:22-alpine',
        options: [
          'node:22-alpine',
          'python:3.12-slim',
          'nginx:alpine',
          'debian:bookworm-slim',
          'ubuntu:24.04',
        ],
      },
      { key: 'workdir', label: 'Diretório (WORKDIR)', type: 'text', defaultValue: '/app' },
      { key: 'includeExpose', label: 'Expor porta (EXPOSE)', type: 'boolean', defaultValue: 'true' },
      { key: 'port', label: 'Porta', type: 'number', defaultValue: '3000' },
      { key: 'includeHealthcheck', label: 'Incluir HEALTHCHECK', type: 'boolean', defaultValue: 'false' },
      { key: 'cmd', label: 'Comando (CMD)', type: 'text', defaultValue: 'npm start' },
    ],
    body: `FROM {{baseImage}}

WORKDIR {{workdir}}
COPY . .
{{#includeExpose}}

EXPOSE {{port}}
{{/includeExpose}}
{{#includeHealthcheck}}

HEALTHCHECK --interval=30s --timeout=5s --retries=3 \\
  CMD wget -qO- http://127.0.0.1:{{port}}/ || exit 1
{{/includeHealthcheck}}

CMD ["sh", "-c", "{{cmd}}"]
`,
  },
  {
    id: 'builtin-docker-compose',
    name: 'Docker Compose',
    description: 'Orquestração de contêineres (compose.yml) com build/imagem, portas, volumes e banco opcional.',
    language: 'yaml',
    suggestedFilename: 'compose.yml',
    builtin: true,
    updatedAt: 0,
    fields: [
      { key: 'serviceName', label: 'Nome do serviço', type: 'text', defaultValue: 'app' },
      { key: 'containerName', label: 'Nome do contêiner', type: 'text', defaultValue: 'minha-app' },
      { key: 'useBuild', label: 'Usar Dockerfile local (build: .)', type: 'boolean', defaultValue: 'true' },
      {
        key: 'image',
        label: 'Imagem pronta (se build desligado)',
        type: 'select',
        defaultValue: 'nginx:alpine',
        options: [
          'nginx:alpine',
          'node:22-alpine',
          'python:3.12-slim',
          'caddy:alpine',
          'postgres:16-alpine',
          'redis:7-alpine',
        ],
      },
      {
        key: 'restartPolicy',
        label: 'Política de reinício',
        type: 'select',
        defaultValue: 'unless-stopped',
        options: ['unless-stopped', 'always', 'on-failure', 'no'],
      },
      { key: 'includePorts', label: 'Mapear portas', type: 'boolean', defaultValue: 'true' },
      { key: 'hostPort', label: 'Porta do host', type: 'number', defaultValue: '8080' },
      { key: 'containerPort', label: 'Porta do contêiner', type: 'number', defaultValue: '8080' },
      { key: 'includeEnv', label: 'Variáveis de ambiente', type: 'boolean', defaultValue: 'true' },
      {
        key: 'envMode',
        label: 'Ambiente',
        type: 'select',
        defaultValue: 'production',
        options: ['production', 'development', 'staging'],
      },
      { key: 'includeVolume', label: 'Mapear volume', type: 'boolean', defaultValue: 'true' },
      { key: 'volumeHost', label: 'Pasta no host', type: 'text', defaultValue: './data' },
      { key: 'volumeContainer', label: 'Pasta no contêiner', type: 'text', defaultValue: '/app/data' },
      { key: 'includePostgres', label: 'Incluir banco PostgreSQL', type: 'boolean', defaultValue: 'false' },
      { key: 'includeNetwork', label: 'Incluir rede dedicada', type: 'boolean', defaultValue: 'false' },
      { key: 'networkName', label: 'Nome da rede', type: 'text', defaultValue: 'app_net' },
    ],
    body: `services:
  {{serviceName}}:
{{#useBuild}}
    build: .
{{/useBuild}}
{{^useBuild}}
    image: {{image}}
{{/useBuild}}
    container_name: {{containerName}}
    restart: {{restartPolicy}}
{{#includePorts}}
    ports:
      - "{{hostPort}}:{{containerPort}}"
{{/includePorts}}
{{#includeEnv}}
    environment:
      - APP_ENV={{envMode}}
      - TZ=America/Sao_Paulo
{{/includeEnv}}
{{#includeVolume}}
    volumes:
      - {{volumeHost}}:{{volumeContainer}}
{{/includeVolume}}
{{#includePostgres}}
    depends_on:
      - db
{{/includePostgres}}
{{#includeNetwork}}
    networks:
      - {{networkName}}
{{/includeNetwork}}
{{#includePostgres}}

  db:
    image: postgres:16-alpine
    container_name: {{containerName}}_db
    restart: {{restartPolicy}}
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: change-me
      POSTGRES_DB: {{serviceName}}
    volumes:
      - db_data:/var/lib/postgresql/data
{{#includeNetwork}}
    networks:
      - {{networkName}}
{{/includeNetwork}}
{{/includePostgres}}
{{#includePostgres}}

volumes:
  db_data:
{{/includePostgres}}
{{#includeNetwork}}

networks:
  {{networkName}}:
    driver: bridge
{{/includeNetwork}}
`,
  },
  {
    id: 'builtin-json-config',
    name: 'Configuração JSON',
    description: 'Arquivo JSON de configuração com ambiente, host, porta e debug.',
    language: 'json',
    suggestedFilename: '{{filename}}.json',
    builtin: true,
    updatedAt: 0,
    fields: [
      { key: 'filename', label: 'Nome do arquivo', type: 'text', defaultValue: 'config' },
      { key: 'appName', label: 'Nome da aplicação', type: 'text', defaultValue: 'minha-app' },
      {
        key: 'env',
        label: 'Ambiente',
        type: 'select',
        defaultValue: 'development',
        options: ['development', 'staging', 'production'],
      },
      { key: 'host', label: 'Host', type: 'text', defaultValue: '127.0.0.1' },
      { key: 'port', label: 'Porta', type: 'number', defaultValue: '8080' },
      { key: 'debug', label: 'Debug ativo', type: 'boolean', defaultValue: 'true' },
    ],
    body: `{
  "name": "{{appName}}",
  "env": "{{env}}",
  "server": {
    "host": "{{host}}",
    "port": {{port}}
  },
  "debug": {{debug}}
}
`,
  },
  {
    id: 'builtin-css-colors',
    name: 'Variáveis de Cores (CSS)',
    description: 'Defina quantas variáveis de cor quiser com seletor visual, prévia de paleta e bloco opcional de tema escuro.',
    language: 'css',
    suggestedFilename: '{{filename}}.css',
    builtin: true,
    updatedAt: 0,
    fields: [
      { key: 'filename', label: 'Nome do arquivo', type: 'text', defaultValue: 'colors' },
      {
        key: 'selector',
        label: 'Seletor CSS',
        type: 'select',
        defaultValue: ':root',
        options: [':root', ':root, :host', 'html', '[data-theme="light"]'],
      },
      {
        key: 'colors',
        label: 'Variáveis de cor',
        type: 'colors',
        defaultValue: JSON.stringify(DEFAULT_COLOR_VARIABLES),
      },
      {
        key: 'includeDarkBlock',
        label: 'Incluir bloco [data-theme="dark"] para tema escuro',
        type: 'boolean',
        defaultValue: 'false',
      },
    ],
    body: `{{selector}} {
{{colors}}
}
{{#includeDarkBlock}}

[data-theme="dark"] {
{{colors}}
}
{{/includeDarkBlock}}
`,
  },
  {
    id: 'builtin-google-fonts-css',
    name: 'Google Fonts (CSS)',
    description: 'Injeta Google Fonts no CSS com seletor visual das 50 fontes mais usadas, pesos, fallback e variáveis :root.',
    language: 'css',
    suggestedFilename: '{{filename}}.css',
    builtin: true,
    updatedAt: 0,
    fields: [
      { key: 'filename', label: 'Nome do arquivo', type: 'text', defaultValue: 'fonts' },
      { key: 'fontFamily', label: 'Fonte (Google Fonts)', type: 'font', defaultValue: 'Inter' },
      {
        key: 'weights',
        label: 'Pesos (wght)',
        type: 'select',
        defaultValue: '400;500;600;700',
        options: ['400', '400;700', '400;500;600;700', '300;400;500;600;700'],
      },
      {
        key: 'fallback',
        label: 'Fallback genérico',
        type: 'select',
        defaultValue: 'sans-serif',
        options: ['sans-serif', 'serif', 'monospace', 'cursive'],
      },
      {
        key: 'display',
        label: 'font-display',
        type: 'select',
        defaultValue: 'swap',
        options: ['swap', 'block', 'fallback', 'optional'],
      },
      { key: 'includeCssVar', label: 'Criar variável :root (--font-main)', type: 'boolean', defaultValue: 'true' },
      { key: 'cssVarName', label: 'Nome da variável', type: 'text', defaultValue: '--font-main' },
      { key: 'applyToBody', label: 'Aplicar automaticamente em body', type: 'boolean', defaultValue: 'true' },
      { key: 'includeHtmlLink', label: 'Incluir comentário com <link> HTML', type: 'boolean', defaultValue: 'false' },
    ],
    body: `{{#includeHtmlLink}}
/* Alternativa via <head> no HTML:
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family={{fontFamily:url}}:wght@{{weights}}&display={{display}}" rel="stylesheet" />
*/

{{/includeHtmlLink}}
@import url('https://fonts.googleapis.com/css2?family={{fontFamily:url}}:wght@{{weights}}&display={{display}}');
{{#includeCssVar}}

:root {
  {{cssVarName}}: '{{fontFamily}}', {{fallback}};
}
{{/includeCssVar}}
{{#applyToBody}}

body {
{{#includeCssVar}}
  font-family: var({{cssVarName}});
{{/includeCssVar}}
{{^includeCssVar}}
  font-family: '{{fontFamily}}', {{fallback}};
{{/includeCssVar}}
  -webkit-font-smoothing: antialiased;
}
{{/applyToBody}}
`,
  },
  {
    id: 'builtin-systemd-service',
    name: 'Serviço systemd',
    description: 'Unidade .service para Linux/Debian com usuário, diretório, ExecStart e política de reinício.',
    language: 'ini',
    suggestedFilename: '{{serviceName}}.service',
    builtin: true,
    updatedAt: 0,
    fields: [
      { key: 'serviceName', label: 'Nome do arquivo (.service)', type: 'text', defaultValue: 'minha-app' },
      { key: 'description', label: 'Descrição', type: 'text', defaultValue: 'Serviço da minha aplicação' },
      { key: 'user', label: 'Usuário', type: 'text', defaultValue: 'www-data' },
      { key: 'workingDir', label: 'Diretório (WorkingDirectory)', type: 'text', defaultValue: '/opt/minha-app' },
      { key: 'execStart', label: 'Comando (ExecStart)', type: 'text', defaultValue: '/usr/bin/node server.js' },
      {
        key: 'restart',
        label: 'Política de reinício',
        type: 'select',
        defaultValue: 'on-failure',
        options: ['on-failure', 'always', 'no', 'on-abnormal'],
      },
      { key: 'restartSec', label: 'Espera para reiniciar (s)', type: 'number', defaultValue: '5' },
      { key: 'includeEnvFile', label: 'Carregar arquivo .env', type: 'boolean', defaultValue: 'false' },
      { key: 'envFilePath', label: 'Caminho do .env', type: 'text', defaultValue: '/opt/minha-app/.env' },
    ],
    body: `[Unit]
Description={{description}}
After=network.target

[Service]
Type=simple
User={{user}}
WorkingDirectory={{workingDir}}
{{#includeEnvFile}}
EnvironmentFile={{envFilePath}}
{{/includeEnvFile}}
ExecStart={{execStart}}
Restart={{restart}}
RestartSec={{restartSec}}

[Install]
WantedBy=multi-user.target
`,
  },
  {
    id: 'builtin-nginx-conf',
    name: 'Nginx (nginx.conf)',
    description: 'Bloco server para Nginx: alterne entre proxy reverso ou site estático, com HTTPS opcional.',
    language: 'ini',
    suggestedFilename: '{{serverName}}.conf',
    builtin: true,
    updatedAt: 0,
    fields: [
      { key: 'serverName', label: 'Domínio (server_name)', type: 'text', defaultValue: 'exemplo.local' },
      { key: 'listenPort', label: 'Porta HTTP', type: 'number', defaultValue: '80' },
      { key: 'reverseProxy', label: 'Modo proxy reverso (desligado = estático)', type: 'boolean', defaultValue: 'true' },
      { key: 'proxyPass', label: 'Destino (proxy_pass)', type: 'text', defaultValue: 'http://127.0.0.1:3000' },
      { key: 'staticRoot', label: 'Pasta raiz (site estático)', type: 'text', defaultValue: '/var/www/html' },
      { key: 'enableHttps', label: 'Redirecionar para HTTPS (443)', type: 'boolean', defaultValue: 'false' },
      { key: 'enableGzip', label: 'Ativar compressão gzip', type: 'boolean', defaultValue: 'true' },
    ],
    body: `{{#enableHttps}}
server {
    listen 80;
    server_name {{serverName}};
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name {{serverName}};

    ssl_certificate     /etc/letsencrypt/live/{{serverName}}/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/{{serverName}}/privkey.pem;
{{/enableHttps}}
{{^enableHttps}}
server {
    listen {{listenPort}};
    server_name {{serverName}};
{{/enableHttps}}
{{#enableGzip}}

    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml;
{{/enableGzip}}
{{#reverseProxy}}

    location / {
        proxy_pass {{proxyPass}};
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
{{/reverseProxy}}
{{^reverseProxy}}

    root {{staticRoot}};
    index index.html index.htm;

    location / {
        try_files $uri $uri/ /index.html;
    }
{{/reverseProxy}}
}
`,
  },
  {
    id: 'builtin-gitignore',
    name: '.gitignore',
    description: 'Monte um arquivo .gitignore marcando as stacks e pastas que deseja ignorar.',
    language: 'plaintext',
    suggestedFilename: '.gitignore',
    builtin: true,
    updatedAt: 0,
    fields: [
      { key: 'includeEnv', label: 'Arquivos .env e segredos', type: 'boolean', defaultValue: 'true' },
      { key: 'includeNode', label: 'Node.js / Frontend (node_modules, dist)', type: 'boolean', defaultValue: 'true' },
      { key: 'includePython', label: 'Python (__pycache__, .venv)', type: 'boolean', defaultValue: 'false' },
      { key: 'includeDocker', label: 'Docker (logs e volumes locais)', type: 'boolean', defaultValue: 'false' },
      { key: 'includeOs', label: 'Sistema (Linux / macOS / Windows)', type: 'boolean', defaultValue: 'true' },
      { key: 'includeEditors', label: 'Editores (.vscode, .idea, *.swp)', type: 'boolean', defaultValue: 'true' },
    ],
    body: `{{#includeEnv}}
# Ambiente e segredos
.env
.env.*
!.env.example
*.pem
*.key
{{/includeEnv}}
{{#includeNode}}

# Node.js / Build
node_modules/
dist/
build/
.cache/
npm-debug.log*
yarn-error.log*
{{/includeNode}}
{{#includePython}}

# Python
__pycache__/
*.py[cod]
.venv/
venv/
.pytest_cache/
{{/includePython}}
{{#includeDocker}}

# Docker
docker-data/
*.pid
{{/includeDocker}}
{{#includeOs}}

# Sistema operacional
.DS_Store
Thumbs.db
*~
{{/includeOs}}
{{#includeEditors}}

# Editores
.vscode/
.idea/
*.swp
*.swo
{{/includeEditors}}
`,
  },
  {
    id: 'builtin-dotenv',
    name: 'Arquivo .env',
    description: 'Variáveis de ambiente organizadas por blocos (app, banco de dados, SMTP e autenticação).',
    language: 'ini',
    suggestedFilename: '.env.example',
    builtin: true,
    updatedAt: 0,
    fields: [
      { key: 'appName', label: 'Nome da aplicação', type: 'text', defaultValue: 'minha-app' },
      {
        key: 'env',
        label: 'Ambiente',
        type: 'select',
        defaultValue: 'development',
        options: ['development', 'staging', 'production'],
      },
      { key: 'port', label: 'Porta', type: 'number', defaultValue: '3000' },
      { key: 'includeDb', label: 'Incluir banco de dados', type: 'boolean', defaultValue: 'true' },
      {
        key: 'dbEngine',
        label: 'Banco de dados',
        type: 'select',
        defaultValue: 'postgresql',
        options: ['postgresql', 'mysql', 'sqlite'],
      },
      { key: 'includeAuth', label: 'Incluir segredo JWT / sessão', type: 'boolean', defaultValue: 'true' },
      { key: 'includeSmtp', label: 'Incluir configuração SMTP', type: 'boolean', defaultValue: 'false' },
    ],
    body: `# Aplicação
APP_NAME={{appName}}
APP_ENV={{env}}
PORT={{port}}
{{#includeDb}}

# Banco de dados
DB_URL={{dbEngine}}://usuario:senha@localhost:5432/{{appName}}
{{/includeDb}}
{{#includeAuth}}

# Autenticação
JWT_SECRET=troque-esta-chave
SESSION_TTL=86400
{{/includeAuth}}
{{#includeSmtp}}

# E-mail (SMTP)
SMTP_HOST=smtp.exemplo.com
SMTP_PORT=587
SMTP_USER=no-reply@exemplo.com
SMTP_PASS=troque-esta-senha
{{/includeSmtp}}
`,
  },
  {
    id: 'builtin-readme',
    name: 'README.md',
    description: 'Documentação inicial em Markdown com seções opcionais de instalação, uso, Docker e licença.',
    language: 'markdown',
    suggestedFilename: 'README.md',
    builtin: true,
    updatedAt: 0,
    fields: [
      { key: 'projectName', label: 'Nome do projeto', type: 'text', defaultValue: 'Meu Projeto' },
      { key: 'summary', label: 'Resumo curto', type: 'text', defaultValue: 'Descrição objetiva do que o projeto faz.' },
      { key: 'installCmd', label: 'Comando de instalação', type: 'text', defaultValue: 'npm install' },
      { key: 'runCmd', label: 'Comando para executar', type: 'text', defaultValue: 'npm start' },
      { key: 'includeDocker', label: 'Seção Docker Compose', type: 'boolean', defaultValue: 'false' },
      { key: 'includeLicense', label: 'Seção Licença', type: 'boolean', defaultValue: 'true' },
      {
        key: 'license',
        label: 'Licença',
        type: 'select',
        defaultValue: 'MIT',
        options: ['MIT', 'Apache-2.0', 'GPL-3.0', 'BSD-3-Clause', 'Proprietária'],
      },
    ],
    body: `# {{projectName}}

{{summary}}

## Instalação

\`\`\`bash
{{installCmd}}
\`\`\`

## Uso

\`\`\`bash
{{runCmd}}
\`\`\`
{{#includeDocker}}

## Docker

\`\`\`bash
docker compose up -d --build
\`\`\`
{{/includeDocker}}
{{#includeLicense}}

## Licença

Distribuído sob a licença **{{license}}**.
{{/includeLicense}}
`,
  },
  {
    id: 'builtin-sql-table',
    name: 'SQL (CREATE TABLE)',
    description: 'Criação de tabela SQL com chave primária, status, timestamps, soft delete e índice opcionais.',
    language: 'sql',
    suggestedFilename: '{{tableName}}.sql',
    builtin: true,
    updatedAt: 0,
    fields: [
      { key: 'tableName', label: 'Nome da tabela', type: 'text', defaultValue: 'usuarios' },
      { key: 'includeIfNotExists', label: 'Usar IF NOT EXISTS', type: 'boolean', defaultValue: 'true' },
      { key: 'usePostgres', label: 'Sintaxe PostgreSQL (desligado = MySQL/genérico)', type: 'boolean', defaultValue: 'true' },
      { key: 'includeEmail', label: 'Coluna email (UNIQUE)', type: 'boolean', defaultValue: 'true' },
      { key: 'includeActive', label: 'Coluna ativo (BOOLEAN)', type: 'boolean', defaultValue: 'true' },
      { key: 'includeTimestamps', label: 'Timestamps (created_at / updated_at)', type: 'boolean', defaultValue: 'true' },
      { key: 'includeSoftDelete', label: 'Soft delete (deleted_at)', type: 'boolean', defaultValue: 'false' },
      { key: 'includeIndex', label: 'Criar índice por nome', type: 'boolean', defaultValue: 'true' },
    ],
    body: `CREATE TABLE {{#includeIfNotExists}}IF NOT EXISTS {{/includeIfNotExists}}{{tableName}} (
{{#usePostgres}}
  id BIGSERIAL PRIMARY KEY,
{{/usePostgres}}
{{^usePostgres}}
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
{{/usePostgres}}
  nome VARCHAR(120) NOT NULL,
{{#includeEmail}}
  email VARCHAR(180) NOT NULL UNIQUE,
{{/includeEmail}}
{{#includeActive}}
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
{{/includeActive}}
{{#includeTimestamps}}
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
{{/includeTimestamps}}
{{#includeSoftDelete}}
  deleted_at TIMESTAMP NULL,
{{/includeSoftDelete}}
  observacoes TEXT
);
{{#includeIndex}}

CREATE INDEX idx_{{tableName}}_nome ON {{tableName}} (nome);
{{/includeIndex}}
`,
  },
  {
    id: 'builtin-bs-page',
    name: 'Página Base Bootstrap 5',
    description: 'HTML5 completo com CDN CSS/JS do Bootstrap 5.3, tema claro/escuro, ícones e navbar/footer opcionais.',
    language: 'html',
    group: 'bootstrap',
    suggestedFilename: '{{filename}}.html',
    builtin: true,
    updatedAt: 0,
    fields: [
      { key: 'filename', label: 'Nome do arquivo', type: 'text', defaultValue: 'index' },
      {
        key: 'lang',
        label: 'Idioma (lang)',
        type: 'select',
        defaultValue: 'pt-BR',
        options: ['pt-BR', 'en', 'es', 'it', 'de', 'fr', 'ru'],
      },
      { key: 'title', label: 'Título (<title>)', type: 'text', defaultValue: 'Minha Página Bootstrap' },
      {
        key: 'theme',
        label: 'Tema (data-bs-theme)',
        type: 'select',
        defaultValue: 'light',
        options: ['light', 'dark'],
      },
      { key: 'includeIcons', label: 'Incluir Bootstrap Icons CDN', type: 'boolean', defaultValue: 'true' },
      { key: 'includeNavbar', label: 'Incluir Navbar básica', type: 'boolean', defaultValue: 'true' },
      { key: 'includeFooter', label: 'Incluir rodapé', type: 'boolean', defaultValue: 'true' },
    ],
    body: `<!DOCTYPE html>
<html lang="{{lang}}" data-bs-theme="{{theme}}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{{title}}</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" />
{{#includeIcons}}
  <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" rel="stylesheet" />
{{/includeIcons}}
</head>
<body class="d-flex flex-column min-vh-100">
{{#includeNavbar}}
  <nav class="navbar navbar-expand-lg bg-body-tertiary border-bottom">
    <div class="container">
      <a class="navbar-brand fw-semibold" href="#">{{title}}</a>
      <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#mainNav">
        <span class="navbar-toggler-icon"></span>
      </button>
      <div class="collapse navbar-collapse" id="mainNav">
        <ul class="navbar-nav ms-auto mb-2 mb-lg-0">
          <li class="nav-item"><a class="nav-link active" href="#">Início</a></li>
          <li class="nav-item"><a class="nav-link" href="#">Sobre</a></li>
          <li class="nav-item"><a class="nav-link" href="#">Contato</a></li>
        </ul>
      </div>
    </div>
  </nav>
{{/includeNavbar}}

  <main class="container py-5 flex-grow-1">
    <h1 class="mb-3">{{title}}</h1>
    <p class="lead text-body-secondary">Comece a editar seu layout responsivo com Bootstrap 5.3.</p>
  </main>
{{#includeFooter}}

  <footer class="border-top py-3 text-center text-body-secondary small">
    <div class="container">&copy; 2027 {{title}}</div>
  </footer>
{{/includeFooter}}

  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
`,
  },
  {
    id: 'builtin-bs-grid',
    name: 'Grid Responsiva',
    description: 'Grid Bootstrap 5 (row-cols-*) definindo colunas no mobile, tablet, desktop, total de itens e cards opcionais.',
    language: 'html',
    group: 'bootstrap',
    suggestedFilename: 'grid.html',
    builtin: true,
    updatedAt: 0,
    fields: [
      {
        key: 'container',
        label: 'Container',
        type: 'select',
        defaultValue: 'container',
        options: ['container', 'container-fluid'],
      },
      {
        key: 'mobileCols',
        label: 'Colunas no Mobile',
        type: 'select',
        defaultValue: '1',
        options: ['1', '2'],
      },
      {
        key: 'tabletCols',
        label: 'Colunas no Tablet (md)',
        type: 'select',
        defaultValue: '2',
        options: ['1', '2', '3', '4'],
      },
      {
        key: 'desktopCols',
        label: 'Colunas no Desktop (lg)',
        type: 'select',
        defaultValue: '4',
        options: ['1', '2', '3', '4', '6'],
      },
      { key: 'totalItems', label: 'Quantidade de colunas/itens', type: 'number', defaultValue: '4' },
      {
        key: 'gutter',
        label: 'Espaçamento (gutter)',
        type: 'select',
        defaultValue: 'g-4',
        options: ['g-0', 'g-1', 'g-2', 'g-3', 'g-4', 'g-5'],
      },
      { key: 'wrapCards', label: 'Envolver cada coluna em .card', type: 'boolean', defaultValue: 'true' },
    ],
    body: `<div class="{{container}} py-4">
  <div class="row row-cols-{{mobileCols}} row-cols-md-{{tabletCols}} row-cols-lg-{{desktopCols}} {{gutter}}">
{{#repeat:totalItems}}
    <div class="col">
{{#wrapCards}}
      <div class="card h-100">
        <div class="card-body">
          <h5 class="card-title">Coluna {{index}}</h5>
          <p class="card-text">Conteúdo da coluna {{index}}.</p>
        </div>
      </div>
{{/wrapCards}}
{{^wrapCards}}
      <div class="p-3 border rounded bg-body-tertiary">Coluna {{index}}</div>
{{/wrapCards}}
    </div>
{{/repeat}}
  </div>
</div>
`,
  },
  {
    id: 'builtin-bs-navbar',
    name: 'Navbar Responsiva',
    description: 'Barra de navegação Bootstrap 5 com tema, posição fixa, busca, dropdown e botão CTA opcionais.',
    language: 'html',
    group: 'bootstrap',
    suggestedFilename: 'navbar.html',
    builtin: true,
    updatedAt: 0,
    fields: [
      { key: 'brand', label: 'Nome da marca', type: 'text', defaultValue: 'MinhaMarca' },
      {
        key: 'theme',
        label: 'Tema da barra',
        type: 'select',
        defaultValue: 'dark',
        options: ['dark', 'light'],
      },
      {
        key: 'bgClass',
        label: 'Cor de fundo',
        type: 'select',
        defaultValue: 'bg-dark',
        options: ['bg-dark', 'bg-primary', 'bg-success', 'bg-body-tertiary'],
      },
      { key: 'fixedTop', label: 'Fixar no topo (fixed-top)', type: 'boolean', defaultValue: 'false' },
      { key: 'includeDropdown', label: 'Incluir menu dropdown', type: 'boolean', defaultValue: 'true' },
      { key: 'includeSearch', label: 'Incluir barra de busca', type: 'boolean', defaultValue: 'true' },
      { key: 'includeCta', label: 'Incluir botão de ação', type: 'boolean', defaultValue: 'false' },
      { key: 'ctaLabel', label: 'Texto do botão', type: 'text', defaultValue: 'Entrar' },
    ],
    body: `<nav class="navbar navbar-expand-lg {{bgClass}}{{#fixedTop}} fixed-top{{/fixedTop}}" data-bs-theme="{{theme}}">
  <div class="container">
    <a class="navbar-brand fw-semibold" href="#">{{brand}}</a>
    <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarMain" aria-controls="navbarMain" aria-expanded="false" aria-label="Alternar navegação">
      <span class="navbar-toggler-icon"></span>
    </button>
    <div class="collapse navbar-collapse" id="navbarMain">
      <ul class="navbar-nav me-auto mb-2 mb-lg-0">
        <li class="nav-item"><a class="nav-link active" href="#">Início</a></li>
        <li class="nav-item"><a class="nav-link" href="#">Recursos</a></li>
{{#includeDropdown}}
        <li class="nav-item dropdown">
          <a class="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown" aria-expanded="false">
            Mais
          </a>
          <ul class="dropdown-menu">
            <li><a class="dropdown-item" href="#">Opção 1</a></li>
            <li><a class="dropdown-item" href="#">Opção 2</a></li>
            <li><hr class="dropdown-divider" /></li>
            <li><a class="dropdown-item" href="#">Ajuda</a></li>
          </ul>
        </li>
{{/includeDropdown}}
      </ul>
{{#includeSearch}}
      <form class="d-flex me-lg-2 mb-2 mb-lg-0" role="search">
        <input class="form-control form-control-sm me-2" type="search" placeholder="Buscar..." aria-label="Buscar" />
        <button class="btn btn-sm btn-outline-light" type="submit">Buscar</button>
      </form>
{{/includeSearch}}
{{#includeCta}}
      <a href="#" class="btn btn-sm btn-primary">{{ctaLabel}}</a>
{{/includeCta}}
    </div>
  </div>
</nav>
`,
  },
  {
    id: 'builtin-bs-cards',
    name: 'Card / Grid de Cards',
    description: 'Lista responsiva de cards Bootstrap 5 com imagem, header, badge, botão e footer opcionais.',
    language: 'html',
    group: 'bootstrap',
    suggestedFilename: 'cards.html',
    builtin: true,
    updatedAt: 0,
    fields: [
      {
        key: 'desktopCols',
        label: 'Cards por linha (desktop)',
        type: 'select',
        defaultValue: '3',
        options: ['1', '2', '3', '4'],
      },
      { key: 'totalCards', label: 'Quantidade de cards', type: 'number', defaultValue: '3' },
      {
        key: 'gutter',
        label: 'Espaçamento (gutter)',
        type: 'select',
        defaultValue: 'g-4',
        options: ['g-2', 'g-3', 'g-4', 'g-5'],
      },
      { key: 'includeImage', label: 'Incluir imagem no topo', type: 'boolean', defaultValue: 'true' },
      { key: 'includeHeader', label: 'Incluir cabeçalho', type: 'boolean', defaultValue: 'false' },
      { key: 'includeBadge', label: 'Incluir badge', type: 'boolean', defaultValue: 'true' },
      { key: 'includeButton', label: 'Incluir botão', type: 'boolean', defaultValue: 'true' },
      { key: 'includeFooter', label: 'Incluir rodapé', type: 'boolean', defaultValue: 'false' },
    ],
    body: `<div class="container py-4">
  <div class="row row-cols-1 row-cols-md-2 row-cols-lg-{{desktopCols}} {{gutter}}">
{{#repeat:totalCards}}
    <div class="col">
      <div class="card h-100 shadow-sm">
{{#includeHeader}}
        <div class="card-header fw-semibold">Destaque {{index}}</div>
{{/includeHeader}}
{{#includeImage}}
        <img src="https://placehold.co/600x340" class="card-img-top" alt="Imagem {{index}}" />
{{/includeImage}}
        <div class="card-body d-flex flex-column">
          <div class="d-flex align-items-center justify-content-between mb-2">
            <h5 class="card-title mb-0">Card {{index}}</h5>
{{#includeBadge}}
            <span class="badge text-bg-primary">Novo</span>
{{/includeBadge}}
          </div>
          <p class="card-text text-body-secondary flex-grow-1">Descrição curta do item {{index}}.</p>
{{#includeButton}}
          <a href="#" class="btn btn-primary mt-2 align-self-start">Saiba mais</a>
{{/includeButton}}
        </div>
{{#includeFooter}}
        <div class="card-footer text-body-secondary small">Atualizado hoje</div>
{{/includeFooter}}
      </div>
    </div>
{{/repeat}}
  </div>
</div>
`,
  },
  {
    id: 'builtin-bs-form',
    name: 'Formulário',
    description: 'Formulário Bootstrap 5 em 1 ou 2 colunas com select, checkbox e validação HTML5 opcionais.',
    language: 'html',
    group: 'bootstrap',
    suggestedFilename: 'form.html',
    builtin: true,
    updatedAt: 0,
    fields: [
      { key: 'title', label: 'Título', type: 'text', defaultValue: 'Cadastro' },
      { key: 'twoColumns', label: 'Layout em 2 colunas (desktop)', type: 'boolean', defaultValue: 'true' },
      { key: 'includeSelect', label: 'Incluir campo <select>', type: 'boolean', defaultValue: 'true' },
      { key: 'includeCheckbox', label: 'Incluir checkbox de termos', type: 'boolean', defaultValue: 'true' },
      { key: 'includeValidation', label: 'Ativar validação (needs-validation)', type: 'boolean', defaultValue: 'true' },
      { key: 'submitLabel', label: 'Texto do botão', type: 'text', defaultValue: 'Enviar' },
    ],
    body: `<div class="container py-4">
  <h2 class="mb-3">{{title}}</h2>
  <form class="{{#includeValidation}}needs-validation {{/includeValidation}}row g-3"{{#includeValidation}} novalidate{{/includeValidation}}>
    <div class="{{#twoColumns}}col-md-6{{/twoColumns}}{{^twoColumns}}col-12{{/twoColumns}}">
      <label for="nome" class="form-label">Nome</label>
      <input type="text" class="form-control" id="nome" placeholder="Seu nome" required />
    </div>
    <div class="{{#twoColumns}}col-md-6{{/twoColumns}}{{^twoColumns}}col-12{{/twoColumns}}">
      <label for="email" class="form-label">E-mail</label>
      <input type="email" class="form-control" id="email" placeholder="voce@exemplo.com" required />
    </div>
    <div class="{{#twoColumns}}col-md-6{{/twoColumns}}{{^twoColumns}}col-12{{/twoColumns}}">
      <label for="senha" class="form-label">Senha</label>
      <input type="password" class="form-control" id="senha" required />
    </div>
{{#includeSelect}}
    <div class="{{#twoColumns}}col-md-6{{/twoColumns}}{{^twoColumns}}col-12{{/twoColumns}}">
      <label for="perfil" class="form-label">Perfil</label>
      <select class="form-select" id="perfil" required>
        <option value="" selected disabled>Selecione...</option>
        <option value="usuario">Usuário</option>
        <option value="admin">Administrador</option>
      </select>
    </div>
{{/includeSelect}}
{{#includeCheckbox}}
    <div class="col-12">
      <div class="form-check">
        <input class="form-check-input" type="checkbox" id="termos" required />
        <label class="form-check-label" for="termos">Aceito os termos de uso</label>
      </div>
    </div>
{{/includeCheckbox}}
    <div class="col-12">
      <button type="submit" class="btn btn-primary">{{submitLabel}}</button>
    </div>
  </form>
</div>
`,
  },
  {
    id: 'builtin-bs-modal',
    name: 'Modal',
    description: 'Botão disparador e modal Bootstrap 5 com tamanho, centralização, scroll e rodapé opcionais.',
    language: 'html',
    group: 'bootstrap',
    suggestedFilename: 'modal.html',
    builtin: true,
    updatedAt: 0,
    fields: [
      { key: 'modalId', label: 'ID do modal', type: 'text', defaultValue: 'exemploModal' },
      { key: 'title', label: 'Título do modal', type: 'text', defaultValue: 'Título do Modal' },
      { key: 'triggerLabel', label: 'Texto do botão', type: 'text', defaultValue: 'Abrir modal' },
      {
        key: 'size',
        label: 'Tamanho',
        type: 'select',
        defaultValue: 'default',
        options: ['default', 'modal-sm', 'modal-lg', 'modal-xl'],
      },
      { key: 'centered', label: 'Centralizar verticalmente', type: 'boolean', defaultValue: 'true' },
      { key: 'scrollable', label: 'Conteúdo rolável (scrollable)', type: 'boolean', defaultValue: 'false' },
      { key: 'includeFooter', label: 'Incluir rodapé com botões', type: 'boolean', defaultValue: 'true' },
    ],
    body: `<button type="button" class="btn btn-primary" data-bs-toggle="modal" data-bs-target="#{{modalId}}">
  {{triggerLabel}}
</button>

<div class="modal fade" id="{{modalId}}" tabindex="-1" aria-labelledby="{{modalId}}Label" aria-hidden="true">
  <div class="modal-dialog {{size}}{{#centered}} modal-dialog-centered{{/centered}}{{#scrollable}} modal-dialog-scrollable{{/scrollable}}">
    <div class="modal-content">
      <div class="modal-header">
        <h5 class="modal-title" id="{{modalId}}Label">{{title}}</h5>
        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Fechar"></button>
      </div>
      <div class="modal-body">
        <p>Conteúdo principal do modal.</p>
      </div>
{{#includeFooter}}
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Fechar</button>
        <button type="button" class="btn btn-primary">Salvar</button>
      </div>
{{/includeFooter}}
    </div>
  </div>
</div>
`,
  },
  {
    id: 'builtin-bs-table',
    name: 'Tabela Responsiva',
    description: 'Tabela Bootstrap 5 com opções striped, hover, bordered, tema escuro e wrapper table-responsive.',
    language: 'html',
    group: 'bootstrap',
    suggestedFilename: 'tabela.html',
    builtin: true,
    updatedAt: 0,
    fields: [
      { key: 'includeResponsive', label: 'Envolver em .table-responsive', type: 'boolean', defaultValue: 'true' },
      { key: 'striped', label: 'Linhas listradas (table-striped)', type: 'boolean', defaultValue: 'true' },
      { key: 'hover', label: 'Destaque ao passar o mouse (table-hover)', type: 'boolean', defaultValue: 'true' },
      { key: 'bordered', label: 'Bordas completas (table-bordered)', type: 'boolean', defaultValue: 'false' },
      { key: 'darkTable', label: 'Tema escuro (table-dark)', type: 'boolean', defaultValue: 'false' },
      { key: 'totalRows', label: 'Quantidade de linhas de exemplo', type: 'number', defaultValue: '3' },
    ],
    body: `{{#includeResponsive}}
<div class="table-responsive">
{{/includeResponsive}}
  <table class="table align-middle{{#striped}} table-striped{{/striped}}{{#hover}} table-hover{{/hover}}{{#bordered}} table-bordered{{/bordered}}{{#darkTable}} table-dark{{/darkTable}}">
    <thead>
      <tr>
        <th scope="col">#</th>
        <th scope="col">Nome</th>
        <th scope="col">E-mail</th>
        <th scope="col">Status</th>
      </tr>
    </thead>
    <tbody>
{{#repeat:totalRows}}
      <tr>
        <th scope="row">{{index}}</th>
        <td>Item {{index}}</td>
        <td>item{{index}}@exemplo.com</td>
        <td><span class="badge text-bg-success">Ativo</span></td>
      </tr>
{{/repeat}}
    </tbody>
  </table>
{{#includeResponsive}}
</div>
{{/includeResponsive}}
`,
  },
];

export function defaultValuesForTemplate(tpl: CodeTemplate): Record<string, string> {
  const values: Record<string, string> = {};
  for (const field of tpl.fields) {
    values[field.key] =
      field.defaultValue !== undefined
        ? field.defaultValue
        : field.type === 'boolean'
          ? 'false'
          : field.type === 'select'
            ? field.options?.[0] ?? ''
            : '';
  }
  return values;
}

export function renderTemplateString(
  template: string,
  fields: TemplateField[],
  values: Record<string, string>
): string {
  const fieldMap = new Map<string, TemplateField>();
  for (const f of fields) fieldMap.set(f.key, f);

  const isTruthy = (key: string): boolean => {
    const raw = values[key] ?? fieldMap.get(key)?.defaultValue ?? '';
    return raw === 'true' || raw === '1';
  };

  let out = template;
  // Resolve conditional blocks ({{#key}}...{{/key}} and {{^key}}...{{/key}})
  // Run multiple passes to support nested conditional blocks cleanly
  for (let pass = 0; pass < 4; pass++) {
    const before = out;
    out = out.replace(/\{\{#([a-zA-Z0-9_]+)\}\}\r?\n?([\s\S]*?)\{\{\/\1\}\}\r?\n?/g, (_m, key, content) =>
      isTruthy(key) ? content : ''
    );
    out = out.replace(/\{\{\^([a-zA-Z0-9_]+)\}\}\r?\n?([\s\S]*?)\{\{\/\1\}\}\r?\n?/g, (_m, key, content) =>
      isTruthy(key) ? '' : content
    );
    if (out === before) break;
  }

  // Repeat blocks: {{#repeat:countKey}}...{{/repeat}} with 1-based {{index}}
  out = out.replace(
    /\{\{#repeat:([a-zA-Z0-9_]+)\}\}\r?\n?([\s\S]*?)\{\{\/repeat\}\}\r?\n?/g,
    (_m, key, block) => {
      const raw = values[key] ?? fieldMap.get(key)?.defaultValue ?? '1';
      const count = Math.max(1, Math.min(12, Math.floor(Number(raw) || 1)));
      return Array.from({ length: count }, (_, i) =>
        block.replace(/\{\{index\}\}/g, String(i + 1))
      ).join('');
    }
  );

  // Replace placeholders {{key}} and {{key:url}} (spaces encoded as + for URLs like Google Fonts)
  out = out.replace(/\{\{([a-zA-Z0-9_]+)(?::(url))?\}\}/g, (_m, key, modifier) => {
    const field = fieldMap.get(key);
    const val = key in values ? values[key] : field?.defaultValue ?? `{{${key}}}`;
    if (field?.type === 'colors') return formatColorVariablesCss(val);
    if (modifier === 'url') return encodeGoogleFontQuery(val);
    return val;
  });

  // Tidy excessive consecutive blank lines introduced by skipped blocks
  out = out.replace(/\n{3,}/g, '\n\n');
  return out;
}

export function extractTemplateVariables(
  body: string,
  suggestedFilename = ''
): Array<{ key: string; isBoolean: boolean }> {
  const combined = `${suggestedFilename}\n${body}`;
  const boolKeys = new Set<string>();
  const allKeys = new Set<string>();

  for (const m of combined.matchAll(/\{\{#repeat:([a-zA-Z0-9_]+)\}\}/g)) {
    allKeys.add(m[1]);
  }
  for (const m of combined.matchAll(/\{\{[#^]([a-zA-Z0-9_]+)\}\}/g)) {
    boolKeys.add(m[1]);
    allKeys.add(m[1]);
  }
  for (const m of combined.matchAll(/\{\{([a-zA-Z0-9_]+)(?::url)?\}\}/g)) {
    if (m[1] !== 'index') allKeys.add(m[1]);
  }

  return Array.from(allKeys).map((key) => ({
    key,
    isBoolean: boolKeys.has(key),
  }));
}

export function loadCustomTemplates(): CodeTemplate[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CodeTemplate =>
        item &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.body === 'string' &&
        Array.isArray(item.fields)
    );
  } catch {
    return [];
  }
}

export function saveCustomTemplates(list: CodeTemplate[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota overflow silently
  }
}
