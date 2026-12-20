#!/usr/bin/env python3
"""Launcher nativo do NotepadLX para Linux (.deb).

Serve os arquivos estáticos compilados em /opt/notepadlx/web exclusivamente
em 127.0.0.1 (com porta fixa para preservar o localStorage entre sessões)
e abre em janela de aplicativo dedicada usando um navegador Chromium/Chrome,
com fallback automático para o navegador padrão via xdg-open.
"""

from __future__ import annotations

import functools
import http.server
import json
import mimetypes
import os
import shutil
import signal
import socket
import subprocess
import sys
import threading
import time
import urllib.parse
from pathlib import Path

APP_VERSION = "1.0.0"
WEB_ROOT = Path("/opt/notepadlx/web")
DEFAULT_PORT = 38471
PROFILE_DIR = Path.home() / ".config" / "notepadlx" / "browser-profile"

CHROMIUM_CANDIDATES = (
    "google-chrome",
    "google-chrome-stable",
    "chromium",
    "chromium-browser",
    "brave-browser",
    "microsoft-edge",
    "vivaldi",
)


def read_cli_files(args: list[str]) -> list[dict[str, str]]:
    """Lê com segurança arquivos de texto passados via linha de comando."""
    items: list[dict[str, str]] = []
    max_bytes = 5 * 1024 * 1024  # 5 MiB por arquivo
    for raw in args:
        p = Path(raw).expanduser()
        if not p.exists() or not p.is_file():
            continue
        try:
            data = p.read_bytes()[:max_bytes]
            text = data.decode("utf-8", errors="replace")
            items.append({"name": p.name, "path": str(p.resolve()), "content": text})
        except OSError as exc:
            print(f"Aviso: não foi possível abrir {raw}: {exc}", file=sys.stderr)
    return items


class NotepadLXHandler(http.server.SimpleHTTPRequestHandler):
    initial_files_payload: str = "[]"

    def log_message(self, format: str, *args) -> None:  # noqa: A002
        return

    def do_GET(self) -> None:  # noqa: N802
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path in ("/", "/index.html"):
            index_path = WEB_ROOT / "index.html"
            if not index_path.exists():
                self.send_error(404, "index.html nao encontrado")
                return
            html = index_path.read_text(encoding="utf-8")
            if self.initial_files_payload != "[]":
                safe_json = self.initial_files_payload.replace("</", "<\\/")
                inject = f"<script>window.__NOTEPADLX_INITIAL_FILES__={safe_json};</script>\n"
                html = html.replace("</head>", f"{inject}</head>", 1)
                # Limpa após primeira entrega para não duplicar ao recarregar
                NotepadLXHandler.initial_files_payload = "[]"
            encoded = html.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(encoded)))
            self.end_headers()
            self.wfile.write(encoded)
            return

        # Fallback SPA para caminhos desconhecidos sem extensão
        rel = parsed.path.lstrip("/")
        candidate = (WEB_ROOT / rel).resolve()
        if not str(candidate).startswith(str(WEB_ROOT.resolve())):
            self.send_error(403, "Acesso negado")
            return
        if not candidate.exists():
            self.path = "/index.html"
        super().do_GET()


def pick_port(preferred: int) -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        try:
            s.bind(("127.0.0.1", preferred))
            return preferred
        except OSError:
            s.bind(("127.0.0.1", 0))
            return int(s.getsockname()[1])


def find_chromium_binary() -> str | None:
    for binary in CHROMIUM_CANDIDATES:
        path = shutil.which(binary)
        if path:
            return path
    return None


def print_help() -> None:
    print(
        f"NotepadLX {APP_VERSION} — Editor de Código para Linux\n\n"
        "Uso:\n"
        "  notepadlx [arquivos...]     Abre o NotepadLX (e opcionalmente carrega arquivos)\n"
        "  notepadlx --no-browser      Apenas inicia o servidor local e exibe a URL\n"
        "  notepadlx --version         Exibe a versão instalada\n"
        "  notepadlx --help            Exibe esta ajuda\n"
    )


def main() -> int:
    raw_args = sys.argv[1:]
    if "--version" in raw_args or "-v" in raw_args:
        print(f"NotepadLX {APP_VERSION}")
        return 0
    if "--help" in raw_args or "-h" in raw_args:
        print_help()
        return 0

    no_browser = "--no-browser" in raw_args
    file_args = [a for a in raw_args if not a.startswith("--")]

    if not WEB_ROOT.is_dir():
        print(f"Erro: diretório da aplicação não encontrado em {WEB_ROOT}", file=sys.stderr)
        return 1

    mimetypes.add_type("application/javascript", ".js")
    mimetypes.add_type("application/javascript", ".mjs")
    mimetypes.add_type("text/css", ".css")
    mimetypes.add_type("image/svg+xml", ".svg")

    files_data = read_cli_files(file_args)
    NotepadLXHandler.initial_files_payload = json.dumps(files_data, ensure_ascii=False)

    port = pick_port(DEFAULT_PORT)
    handler = functools.partial(NotepadLXHandler, directory=str(WEB_ROOT))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", port), handler)
    url = f"http://127.0.0.1:{port}/"

    def shutdown_handler(_signum=None, _frame=None) -> None:
        threading.Thread(target=server.shutdown, daemon=True).start()

    signal.signal(signal.SIGINT, shutdown_handler)
    signal.signal(signal.SIGTERM, shutdown_handler)

    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()

    if no_browser:
        print(f"NotepadLX rodando em {url} (Ctrl+C para encerrar)")
        try:
            while thread.is_alive():
                time.sleep(0.3)
        except KeyboardInterrupt:
            pass
        server.shutdown()
        return 0

    chromium = find_chromium_binary()
    if chromium:
        PROFILE_DIR.mkdir(parents=True, exist_ok=True)
        cmd = [
            chromium,
            f"--app={url}",
            f"--user-data-dir={PROFILE_DIR}",
            "--class=notepadlx",
            "--no-first-run",
            "--no-default-browser-check",
        ]
        try:
            proc = subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            proc.wait()
        finally:
            server.shutdown()
        return 0

    # Fallback para navegador padrão (ex.: Firefox)
    xdg = shutil.which("xdg-open")
    if xdg:
        subprocess.Popen([xdg, url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(f"NotepadLX aberto em {url}. Pressione Ctrl+C no terminal para encerrar.")
    try:
        while thread.is_alive():
            time.sleep(0.5)
    except KeyboardInterrupt:
        pass
    server.shutdown()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
