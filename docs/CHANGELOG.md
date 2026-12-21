# Changelog

All notable changes to **NotepadLX** are documented in this file.

## [1.3.0]

### Added
- **Multilingual interface (i18n)** with **7 supported languages**:
  - Portuguese (Brazil) — `PT`
  - English — `EN`
  - Spanish — `ES`
  - Italian — `IT`
  - German — `DE`
  - French — `FR`
  - Russian — `RU`
- Top-right **globe language selector** and **View → Interface language** submenu, persisted locally in `localStorage`.
- Complete English documentation (`README.md`), Portuguese documentation (`README.pt-BR.md`), and `CHANGELOG.md`.

### Changed
- Bumped Debian package and launcher version to **`1.3.0`** (`notepadlx_1.3.0_all.deb`).
- Updated GitHub Actions release workflow (`.github/workflows/release-deb.yml`) to build and publish `notepadlx_1.3.0_all.deb` with updated release notes listing all 7 languages.

## [1.2.1]

### Added
- Integrated **FTP / FTPS / SFTP client** (NppFTP-style) backed by the local Express server (`server.ts` / bundled `server.cjs`), with in-memory-only passwords and SSH private keys.
- **Autocomplete** merging native language completions (CSS, HTML, JS/TS, SQL, etc.) with custom contextual snippets, toggleable under **View → Autocomplete**.
- Always-visible compact vertical left icon rail for Tab Explorer, FTP/SFTP, Function List, Bookmarks, and Search Results.
- **5 color themes**: Adwaita Dark (Linux), Classic Light (N++), Obsidian / Monokai, Nord, and Solarized Light.
- **18 syntax-highlighted languages** with extension, filename, and shebang detection.
- Side-by-side **Diff view**, split editor, Document Map, macros, EOL conversion (`LF`/`CRLF`/`CR`), text transforms, JSON formatter/minifier, Base64/URL tools, SHA-256/UUID v4 generator, and HTML export.
- Debian `.deb` packaging script (`packaging/deb/build-deb.sh`) and GitHub Actions workflow (`.github/workflows/release-deb.yml`).
