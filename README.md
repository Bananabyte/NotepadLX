
<p align="center">
  <img src="docs/logo-horizontal.svg" alt="NotepadLX" width="400">
</p>
<p align="center">
  <img src="https://img.shields.io/badge/version-v1.3.0-f59e0b?style=flat-square" alt="Version v1.3.0">
  <img src="https://img.shields.io/badge/Platform-Linux-FCC624?style=flat-square&logo=linux&logoColor=black" alt="Linux">
  <img src="https://img.shields.io/badge/i18n-EN%20%7C%20PT--BR-3b82f6?style=flat-square" alt="i18n">
  <img src="https://img.shields.io/badge/License-Apache_2.0-D22128?style=flat-square" alt="License Apache 2.0">
</p>

<p align="center">
<sub>**Version `1.3.0`** · [Português (BR)](./docs/README.pt-BR.md) · [Changelog](./docs/CHANGELOG.md) </sub>
</p>

 <p>
    <sub>
      <strong>English</strong> · <a href="docs/pt/README.md">Português (PT-BR)</a>
      <a href="docs/en/USERSMANUAL.md">User Manual (EN)</a> · <a href="docs/pt/MANUAL_DO_USUARIO.md">Manual do Usuário (PT-BR)</a>
    </sub>  




<p align="center">
A lightweight, **Notepad++-inspired** code and text editor built for **Linux** (packaged as a ready-to-install `.deb` for Debian, Ubuntu, Linux Mint, Pop!_OS, and derivatives) and direct browser use.
</p>
<p align="center">
  <img src="docs/notepadLX.png" alt="NotepadLX screenshot" width="900">
</p>

---

## Table of Contents

- [Features](#features)
- [Supported Interface Languages (i18n)](#supported-interface-languages-i18n)
- [Supported Syntax Languages (18)](#supported-syntax-languages-18)
- [Themes (5)](#themes-5)
- [Keyboard Shortcuts](#keyboard-shortcuts)
- [Linux Installation (`.deb`)](#linux-installation-deb)
- [Upgrading on Linux](#upgrading-on-linux)
- [Local Development](#local-development)
- [Environment Variables](#environment-variables)
- [Automated Releases (GitHub Actions)](#automated-releases-github-actions)
- [Security & Privacy](#security--privacy)
- [Project Structure](#project-structure)
- [License](#license)

---

## Features

### Editing & Workspace
- **Multiple persistent tabs** with drag-and-drop file loading, tab context menu (rename, duplicate, compare, close others, close to the right), and unsaved-change indicators.
- **Side-by-side split view (`Ctrl+\`)** to edit or inspect two tabs simultaneously.
- **Focus mode (`F11`)** for distraction-free fullscreen editing.
- **Compact vertical icon rail** always visible on the left — click an icon to open or collapse only the content panel (Tab Explorer, FTP/SFTP, Function List, Bookmarks, Search Results).
- **Multi-cursor & column editing** (`Ctrl+D` next occurrence, `Alt+Click` multiple cursors, `Alt+Drag` rectangular selection).
- **Code folding, line numbers, active line highlight, word wrap, and whitespace/EOL visibility (`¶`)**.
- **Document Map (minimap)** for quick visual navigation across large files.
- **Editor zoom** (`Ctrl++`, `Ctrl+-`, `Ctrl+0`) and configurable indentation (Spaces / Tabs).
- **Recent files list** stored locally in the browser.

### Intelligent Autocomplete
- Trigger suggestions anytime with **`Ctrl+Space`** (toggle on/off in **View → Autocomplete**).
- Merges native CodeMirror language completions (CSS properties, HTML tags, JavaScript/TypeScript, SQL, etc.) with custom contextual snippets and keys.

### Integrated FTP / FTPS / SFTP Client (NppFTP-style)
- Powered by the bundled local Node.js backend (`server.ts` / `server.cjs`).
- Manage server profiles, browse remote directories, create/rename/delete remote files and folders, open remote files into editor tabs, and upload changes directly with **`Ctrl+S`**.
- Supports **SFTP** (password or PEM/OpenSSH private key), **FTPS**, and **FTP**.
- **Security by design:** passwords and SSH private keys live **strictly in memory** for the current session and are never saved to `localStorage`, browser storage, or disk.

### Search, Replace & Comparison
- **Find & Replace (`Ctrl+F` / `Ctrl+H`)** with match case, whole word, **regular expressions (`.*`)**, occurrence count, and line bookmarking (**Mark**).
- **Find in all tabs (`Ctrl+Shift+F`)** with results displayed in the dedicated sidebar panel.
- **Go to line (`Ctrl+G`)** directly from the dialog or by clicking line/column in the status bar.
- **Side-by-side Diff view** to compare any two open tabs, swap left/right panes, and jump between differences.

### Productivity & Developer Tools
- **Function List** automatically extracting functions, classes, sections, keys, SQL tables, CSS selectors, and Dockerfile stages.
- **Line Bookmarks** (`Ctrl+F2` to toggle, `F2` to jump to next, click gutter, or manage in the Bookmarks panel).
- **Macros** — record, stop, and replay edit/format action sequences.
- **Line & text transforms**: duplicate/delete/move lines, toggle comments, join lines, sort (A→Z / Z→A), remove duplicates, remove empty lines, trim trailing spaces, change case (UPPER / lower / Title Case), convert TABs ↔ spaces.
- **Line ending conversion (EOL)**: one-click conversion between **Unix/Linux (`LF`)**, **Windows (`CRLF`)**, and **Classic Mac (`CR`)**, plus automatic detection when opening files.
- **Encoding selector** in the menu bar and status bar.
- **Built-in utilities**: Format/Minify JSON, Base64 encode/decode, URL encode/decode, Document Summary (lines, words, characters, UTF-8 byte size), **SHA-256 & UUID v4 generator**, and **Export as HTML**.

---

## Supported Interface Languages (i18n)

Switch languages anytime via the **globe icon** in the top-right corner or **View → Interface language**. Your choice is persisted locally in `localStorage`.

| Code | Language | Native Name |
| --- | --- | --- |
| `PT` | Portuguese (Brazil) | Português (BR) |
| `EN` | English | English |
| `ES` | Spanish | Español |
| `IT` | Italian | Italiano |
| `DE` | German | Deutsch |
| `FR` | French | Français |
| `RU` | Russian | Русский |

---

## Supported Syntax Languages (18)

Language detection runs automatically from file extensions, special filenames (`Dockerfile`, `.bashrc`, `.env`, `*.service`), and shebang/header lines (`#!/bin/bash`, `#!/usr/bin/env python`, `<?php`, etc.).

| Language | Label | Extensions / Files |
| --- | --- | --- |
| Plain text | `TXT` | `.txt`, `.log`, `.text` |
| Bash / Shell | `SH` | `.sh`, `.bash`, `.zsh`, `.fish`, `.bashrc`, `.profile` |
| JavaScript | `JS` | `.js`, `.mjs`, `.cjs`, `.jsx` |
| TypeScript | `TS` | `.ts`, `.mts`, `.cts`, `.tsx` |
| Python | `PY` | `.py`, `.pyw`, `.pyi` |
| C / C++ | `C++` | `.c`, `.h`, `.cpp`, `.cc`, `.cxx`, `.hpp`, `.hh` |
| Rust | `RS` | `.rs` |
| Go | `GO` | `.go` |
| PHP | `PHP` | `.php`, `.phtml` |
| HTML | `HTML` | `.html`, `.htm`, `.svelte`, `.vue` |
| CSS | `CSS` | `.css`, `.scss`, `.less` |
| JSON | `JSON` | `.json`, `.jsonc`, `.geojson` |
| YAML | `YAML` | `.yaml`, `.yml` |
| XML / SVG | `XML` | `.xml`, `.svg`, `.plist`, `.csproj` |
| SQL | `SQL` | `.sql`, `.psql` |
| Markdown | `MD` | `.md`, `.markdown`, `.mdx` |
| INI / Conf / .env | `INI` | `.ini`, `.conf`, `.cfg`, `.env`, `.service`, `.toml`, `.properties` |
| Dockerfile | `DKR` | `Dockerfile`, `Dockerfile.*` |

---

## Themes (5)

| ID | Theme Name | Style |
| --- | --- | --- |
| `adwaita-dark` | Adwaita Dark (Linux) *(default)* | Dark |
| `npp-light` | Classic Light (N++) | Light |
| `monokai` | Obsidian / Monokai | Dark |
| `nord` | Nord | Dark |
| `solarized-light` | Solarized Light | Light |

---

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl + N` | Create new tab |
| `Ctrl + O` | Open local file |
| `Ctrl + S` | Save / download current file (or upload if opened via FTP/SFTP) |
| `Ctrl + Shift + S` | Save all modified tabs |
| `Ctrl + W` | Close current tab |
| `Ctrl + F` / `Ctrl + H` | Find / Replace |
| `Ctrl + Shift + F` | Find in all tabs |
| `Ctrl + G` | Go to specific line |
| `Ctrl + Space` | Open autocomplete suggestions |
| `Ctrl + D` | Select next occurrence (multi-cursor) |
| `Alt + Click` | Add multiple cursors |
| `Alt + Drag` | Rectangular / column selection |
| `Ctrl + /` | Toggle line comment |
| `Ctrl + Shift + D` | Duplicate current line |
| `Alt + ↑ / ↓` | Move line up or down |
| `Ctrl + F2` / `F2` | Toggle bookmark / jump to next bookmark |
| `Ctrl + \` | Toggle side-by-side split view |
| `Ctrl + +` / `-` / `0` | Zoom in / zoom out / reset zoom |
| `F11` | Focus mode (fullscreen editor) |

---

## Linux Installation (`.deb`)

Download the latest `.deb` from the **[Releases](https://github.com/Bananabyte/NotepadLX/releases)** tab (or use the verified in-app download in **Help → Download .deb package (Linux)**) and install with `apt`:

```bash
sudo apt install ./notepadlx_1.3.0_all.deb
```

If installing as `root` from another directory, pass the full path to the downloaded file:

```bash
apt install /home/YOUR_USER/Downloads/notepadlx_1.3.0_all.deb
```

**Package requirements** (installed automatically by `apt`):
- `nodejs (>= 18)`
- `python3 (>= 3.8)`
- `xdg-utils`

**Open a file from the terminal:**

```bash
notepadlx path/to/file.txt
```

### Upgrading on Linux

NotepadLX is distributed as a standalone `.deb` package (not via an official APT repository). To upgrade, download the newer `.deb` and run `apt install` directly over the existing installation — no need to uninstall first:

```bash
sudo apt install ~/Downloads/notepadlx_1.3.0_all.deb
```

*(If running as `root`, replace `~` with `/home/YOUR_USER`.)* Close and reopen NotepadLX afterward to load the updated version.

---

## Local Development

```bash
# Install dependencies
npm install --legacy-peer-deps

# Start development server (frontend + Express FTP/SFTP backend)
npm run dev

# Type-check with TypeScript
npm run lint

# Build web application (dist/)
npm run build

# Build Debian package (public/downloads/notepadlx_1.3.0_all.deb)
npm run build:deb
```

> **Note:** `--legacy-peer-deps` is used with `npm` due to a peer-optional version constraint between `vite@8` and `esbuild@0.25` in the project dependencies.

---

## Environment Variables

See `.env.example` for reference.

| Variable | Default | Description |
| --- | --- | --- |
| `ALLOW_PRIVATE_FTP_HOSTS` | `"false"` | Set to `"true"` when running locally to allow FTP/FTPS/SFTP connections to private LAN addresses (`192.168.x.x`, `10.x.x.x`, etc.). *(Already enabled by default inside the installed `.deb` launcher.)* |

---

## Automated Releases (GitHub Actions)

The workflow in `.github/workflows/release-deb.yml` compiles the web app, packages the `.deb` (including the bundled FTP/FTPS/SFTP server), and publishes it to GitHub **Releases**.

Pushing commits to `main` does **not** automatically publish a release. To trigger a release:

1. Go to the **Actions** tab on GitHub.
2. Select **Build e Publicar Release (.deb)** on the left sidebar.
3. Click **Run workflow** and confirm the tag (e.g., `v1.3.0`).

Alternatively, push a Git tag starting with `v`:

```bash
git tag v1.3.0
git push origin v1.3.0
```

---

## Security & Privacy

- All open tabs, editor preferences, recent files, theme, and interface language are stored **locally** in your browser (`localStorage`).
- **No document content** is sent to external services.
- **FTP / FTPS / SFTP credentials** (passwords and SSH private keys) are kept **in memory only** for the active session and are never persisted to disk or browser storage.
- In-app `.deb` downloads verify the real Debian archive signature (`!<arch>\n`) before saving the file.

---

## Project Structure

```text
.
├── .github/workflows/
│   └── release-deb.yml          # GitHub Actions workflow to build & release the .deb
├── docs/
│   ├── CHANGELOG.md             # Release history
│   ├── README.pt-BR.md          # Documentation in Portuguese (BR)
│   ├── favicon.svg              # Source app icon
│   ├── logo-horizontal.svg      # Horizontal logo for documentation
│   └── notepadLX.png            # Application screenshot
├── packaging/deb/
│   ├── build-deb.sh             # Debian package builder script
│   └── notepadlx-launcher.py    # Desktop launcher & local server wrapper
├── public/
│   ├── favicon.svg              # Web & desktop app icon
│   └── downloads/               # Built .deb package location
├── server.ts                    # Express server + real FTP/FTPS/SFTP backend
└── src/
    ├── App.tsx                  # Main application shell & state orchestration
    ├── components/              # MenuBar, Toolbar, TabBar, Sidebar, FtpPanel,
    │                            # CodeEditorPane, DiffView, DocumentMap,
    │                            # FindReplaceModal, StatusBar, UtilityModals
    ├── i18n/                    # i18n provider, types & 7 translation dictionaries
    │   └── translations/        # pt, en, es, it, de, fr, ru
    ├── types/                   # Shared TypeScript interfaces
    └── utils/                   # Languages, themes, autocomplete, FTP client,
                                 # text transforms, storage, .deb download verifier
```

---

## License

This project is distributed under the **Apache-2.0** license.
