#!/usr/bin/env bash
set -euo pipefail

PKG_NAME="notepadlx"
PKG_VERSION="1.3.0"
ARCH="all"
DEB_FILE="${PKG_NAME}_${PKG_VERSION}_${ARCH}.deb"

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
DIST_DIR="${ROOT_DIR}/dist"
OUT_DIR="${ROOT_DIR}/public/downloads"
STAGE_DIR="$(mktemp -d)"

cleanup() {
  rm -rf "$STAGE_DIR"
}
trap cleanup EXIT

echo "[1/6] Compilando aplicação web (dist/)..."
if [[ "${SKIP_BUILD:-0}" != "1" ]]; then
  (cd "$ROOT_DIR" && npm run build)
fi

if [[ ! -f "${DIST_DIR}/index.html" ]]; then
  echo "Erro: ${DIST_DIR}/index.html não encontrado." >&2
  exit 1
fi

echo "[2/6] Preparando estrutura do pacote Debian ${PKG_VERSION}..."
chmod 0755 "$STAGE_DIR"
mkdir -p "${STAGE_DIR}/DEBIAN"
mkdir -p "${STAGE_DIR}/opt/${PKG_NAME}/web"
mkdir -p "${STAGE_DIR}/opt/${PKG_NAME}/server"
mkdir -p "${STAGE_DIR}/usr/bin"
mkdir -p "${STAGE_DIR}/usr/share/applications"
mkdir -p "${STAGE_DIR}/usr/share/icons/hicolor/scalable/apps"
mkdir -p "${STAGE_DIR}/usr/share/doc/${PKG_NAME}"

# Copia dist/ sem incluir downloads/ recursivamente
cp -r "${DIST_DIR}/." "${STAGE_DIR}/opt/${PKG_NAME}/web/"
rm -rf "${STAGE_DIR}/opt/${PKG_NAME}/web/downloads"

echo "[3/6] Empacotando servidor local FTP/FTPS/SFTP (JS puro)..."
cat > "${STAGE_DIR}/opt/${PKG_NAME}/package.json" <<EOF
{
  "name": "${PKG_NAME}",
  "version": "${PKG_VERSION}",
  "private": true
}
EOF

npx esbuild "${ROOT_DIR}/packaging/deb/deb-server.ts" \
  --bundle \
  --platform=node \
  --target=node18 \
  --format=cjs \
  --external:cpu-features \
  --external:*.node \
  --define:import.meta.url='__npp_meta_url' \
  --banner:js="const __npp_meta_url = require('node:url').pathToFileURL(__filename).href;" \
  --outfile="${STAGE_DIR}/opt/${PKG_NAME}/server/server.cjs"

install -m 0755 "${ROOT_DIR}/packaging/deb/notepadlx-launcher.py" "${STAGE_DIR}/usr/bin/${PKG_NAME}"
install -m 0644 "${ROOT_DIR}/packaging/deb/notepadlx.desktop" "${STAGE_DIR}/usr/share/applications/${PKG_NAME}.desktop"
install -m 0644 "${ROOT_DIR}/packaging/deb/notepadlx.svg" "${STAGE_DIR}/usr/share/icons/hicolor/scalable/apps/${PKG_NAME}.svg"

cat > "${STAGE_DIR}/usr/share/doc/${PKG_NAME}/copyright" <<'EOF'
Format: https://www.debian.org/doc/packaging-manuals/copyright-format/1.0/
Upstream-Name: NotepadLX
Source: local

Files: *
Copyright: 2026 NotepadLX
License: Apache-2.0
EOF

INSTALLED_KB="$(du -sk "${STAGE_DIR}/opt" "${STAGE_DIR}/usr" | awk '{sum+=$1} END {print sum}')"

cat > "${STAGE_DIR}/DEBIAN/control" <<EOF
Package: ${PKG_NAME}
Version: ${PKG_VERSION}
Section: editors
Priority: optional
Architecture: ${ARCH}
Installed-Size: ${INSTALLED_KB}
Depends: nodejs (>= 18), python3 (>= 3.8), xdg-utils
Recommends: chromium | chromium-browser | google-chrome-stable | brave-browser
Maintainer: NotepadLX <contato@notepadlx.local>
Description: Editor de código e texto inspirado no Notepad++ para Linux
 Editor leve com abas múltiplas, destaque de sintaxe para 18 linguagens,
 visualização de espaços e quebras de linha (LF/CRLF/CR), busca e
 substituição com regex em todas as abas, vista dividida, comparação
 lado a lado (Diff), lista de funções, marcadores, mapa do documento,
 macros, autocompletar e cliente FTP/FTPS/SFTP integrado (estilo NppFTP).
EOF

cat > "${STAGE_DIR}/DEBIAN/postinst" <<'EOF'
#!/bin/sh
set -e
if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database -q /usr/share/applications || true
fi
if command -v gtk-update-icon-cache >/dev/null 2>&1; then
  gtk-update-icon-cache -q -t -f /usr/share/icons/hicolor || true
fi
exit 0
EOF
chmod 0755 "${STAGE_DIR}/DEBIAN/postinst"

cat > "${STAGE_DIR}/DEBIAN/postrm" <<'EOF'
#!/bin/sh
set -e
if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database -q /usr/share/applications || true
fi
if command -v gtk-update-icon-cache >/dev/null 2>&1; then
  gtk-update-icon-cache -q -t -f /usr/share/icons/hicolor || true
fi
exit 0
EOF
chmod 0755 "${STAGE_DIR}/DEBIAN/postrm"

find "${STAGE_DIR}/opt/${PKG_NAME}" -type d -exec chmod 0755 {} +
find "${STAGE_DIR}/opt/${PKG_NAME}" -type f -exec chmod 0644 {} +

echo "[4/6] Gerando ${DEB_FILE}..."
mkdir -p "$OUT_DIR"
rm -f "${OUT_DIR}/${PKG_NAME}_1.0.0_${ARCH}.deb" "${OUT_DIR}/${PKG_NAME}_1.1.0_${ARCH}.deb" "${OUT_DIR}/${PKG_NAME}_1.2.0_${ARCH}.deb" "${OUT_DIR}/${PKG_NAME}_1.2.1_${ARCH}.deb"
dpkg-deb --build --root-owner-group -Zgzip "$STAGE_DIR" "${OUT_DIR}/${DEB_FILE}"

echo "[5/6] Validando pacote..."
dpkg-deb --info "${OUT_DIR}/${DEB_FILE}"
echo "[6/6] Pronto! Arquivo gerado em: ${OUT_DIR}/${DEB_FILE}"
ls -lh "${OUT_DIR}/${DEB_FILE}"
