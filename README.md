# NotepadLX

Editor de código e texto leve inspirado no **Notepad++**, desenvolvido em português para **Linux** (com pacote `.deb` pronto para Debian, Ubuntu, Linux Mint, Pop!_OS e derivadas) e uso direto no navegador.

## ✨ Recursos

- **Múltiplas abas e vista dividida** — trabalhe em vários arquivos ao mesmo tempo ou lado a lado.
- **Destaque de sintaxe para 18 linguagens** — Texto simples, Bash/Shell, JavaScript, TypeScript, Python, C/C++, Rust, Go, PHP, HTML, CSS, JSON, YAML, XML/SVG, SQL, Markdown, INI/Conf/.env e Dockerfile.
- **Autocompletar inteligente (`Ctrl+Espaço`)** — sugestões nativas e personalizadas combinadas (incluindo propriedades CSS, tags HTML, snippets e chaves YAML), com opção de ativar/desativar em **Visualizar → Autocompletar**.
- **Cliente FTP / FTPS / SFTP integrado (estilo NppFTP)** — navegue, abra, edite e salve arquivos remotos direto com `Ctrl+S` pela barra lateral de ícones (senhas e chaves SSH ficam apenas em memória, nunca salvas em disco).
- **Localizar e substituir avançado** — suporte a expressões regulares (regex) e busca em todas as abas abertas.
- **Comparação lado a lado (Diff)** — compare duas abas rapidamente.
- **Ferramentas de produtividade** — Lista de Funções, Marcadores, Mapa do Documento, Macros, conversão de fim de linha (`LF` / `CRLF` / `CR`) e visualização de espaços/quebras.
- **5 temas inclusos** — Adwaita Escuro (Linux), Clássico Claro (N++), Obsidian / Monokai, Nord e Solarized Claro.
- **Interface multilíngue (i18n)** — alterne facilmente entre **Português (BR)**, **English**, **Español**, **Italiano**, **Deutsch**, **Français** e **Русский** pelo ícone de globo no canto superior direito ou em **Visualizar**.
- **Barra lateral compacta** — ícones sempre visíveis à esquerda; clique para abrir ou recolher apenas o painel de conteúdo.

## 📥 Instalação no Linux (`.deb`)

Baixe a versão mais recente na aba **[Releases](https://github.com/Bananabyte/NotepadLX/releases)** do repositório (ou em `public/downloads/notepadlx_1.3.0_all.deb`) e instale com:

```bash
sudo apt install ./notepadlx_1.3.0_all.deb
```

Se estiver instalando como `root` a partir de outra pasta, informe o caminho completo do arquivo:

```bash
apt install /home/SEU_USUARIO/Downloads/notepadlx_1.3.0_all.deb
```

**Requisitos do pacote:** `nodejs (>= 18)`, `python3 (>= 3.8)` e `xdg-utils` (instalados automaticamente pelo `apt`).

> **Dica:** para abrir um arquivo direto pelo terminal, execute `notepadlx caminho/do/arquivo.txt`.

## 🛠️ Desenvolvimento local

```bash
# Instalar dependências
npm install --legacy-peer-deps

# Iniciar em modo desenvolvimento (frontend + servidor FTP/SFTP)
npm run dev

# Compilar a aplicação web (dist/)
npm run build

# Gerar pacote Debian (.deb)
npm run build:deb
```

### Variáveis de ambiente

Veja o arquivo `.env.example`. Para permitir conexões FTP/SFTP com servidores da sua rede local (`192.168.x.x`, `10.x.x.x`, etc.), defina:

```env
ALLOW_PRIVATE_FTP_HOSTS=true
```

*(No pacote `.deb` instalado localmente, essa opção já vem ativada por padrão para acesso a servidores da rede local.)*

## 🚀 Publicação automática (GitHub Actions)

O workflow `.github/workflows/release-deb.yml` compila o projeto e publica automaticamente o `.deb` na aba **Releases**:

1. Acesse a aba **Actions** do repositório.
2. Selecione **Build e Publicar Release (.deb)** no menu lateral esquerdo.
3. Clique em **Run workflow** e confirme a tag (ex.: `v1.3.0`).

Também dispara automaticamente ao enviar uma tag iniciada por `v` (ex.: `v1.3.0`).

## 📄 Licença

Este projeto é distribuído sob a licença **Apache-2.0**.
