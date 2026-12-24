#!/usr/bin/env python3
"""Launcher nativo do NotepadLX 1.3.0 para Linux (.deb).

Inicia o backend local Node.js (/opt/notepadlx/server/server.cjs) exclusivamente
em 127.0.0.1 para oferecer o editor offline + suporte completo a FTP/FTPS/SFTP
(com fallback automático para servidor Python caso Node.js não esteja disponível).
Abre em janela dedicada Chromium/Chrome ou navegador padrão via xdg-open.
"""

from __future__ import annotations

import atexit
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
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

APP_VERSION = "1.3.0"
APP_ROOT = Path("/opt/notepadlx")
WEB_ROOT = APP_ROOT / "web"
NODE_SERVER = APP_ROOT / "server" / "server.cjs"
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
    max_bytes = 5 * 1024 * 1024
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


class FallbackHandler(http.server.SimpleHTTPRequestHandler):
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
                FallbackHandler.initial_files_payload = "[]"
            encoded = html.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(encoded)))
            self.end_headers()
            self.wfile.write(encoded)
            return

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


def wait_for_port(port: int, timeout_s: float = 6.0) -> bool:
    deadline = time.time() + timeout_s
    while time.time() < deadline:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.settimeout(0.25)
            if s.connect_ex(("127.0.0.1", port)) == 0:
                return True
        time.sleep(0.1)
    return False


def is_notepadlx_running(port: int, timeout_s: float = 0.8) -> bool:
    """Verifica se já existe uma instância saudável do NotepadLX nesta porta."""
    health_url = f"http://127.0.0.1:{port}/api/ftp/health"
    try:
        with urllib.request.urlopen(health_url, timeout=timeout_s) as resp:
            if resp.status != 200:
                return False
            data = json.loads(resp.read().decode("utf-8", errors="ignore"))
            return bool(data.get("ok"))
    except (OSError, ValueError, urllib.error.URLError):
        return False


def find_chromium_binary() -> str | None:
    for binary in CHROMIUM_CANDIDATES:
        path = shutil.which(binary)
        if path:
            return path
    return None


def pid_is_alive(pid: int) -> bool:
    if pid <= 0:
        return False
    try:
        os.kill(pid, 0)
        return True
    except OSError:
        return False


def cleanup_stale_profile_locks(profile_dir: Path) -> None:
    """Remove locks órfãos do Chromium se o processo dono não existir mais."""
    lock_path = profile_dir / "SingletonLock"
    if not lock_path.is_symlink() and not lock_path.exists():
        return
    try:
        target = os.readlink(lock_path) if lock_path.is_symlink() else ""
        pid_str = target.rsplit("-", 1)[-1]
        owner_pid = int(pid_str) if pid_str.isdigit() else -1
        if owner_pid > 0 and pid_is_alive(owner_pid):
            return
    except OSError:
        pass
    for name in ("SingletonLock", "SingletonSocket", "SingletonCookie"):
        p = profile_dir / name
        try:
            p.unlink(missing_ok=True)
        except OSError:
            pass


def launch_ui(url: str, no_browser: bool, stop_cb) -> int:
    if no_browser:
        print(f"NotepadLX rodando em {url} (Ctrl+C para encerrar)")
        try:
            while True:
                time.sleep(0.4)
        except KeyboardInterrupt:
            pass
        stop_cb()
        return 0

    chromium = find_chromium_binary()
    if chromium:
        PROFILE_DIR.mkdir(parents=True, exist_ok=True)
        cleanup_stale_profile_locks(PROFILE_DIR)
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
            stop_cb()
        return 0

    xdg = shutil.which("xdg-open")
    if xdg:
        subprocess.Popen([xdg, url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(f"NotepadLX aberto em {url}. Pressione Ctrl+C no terminal para encerrar.")
    try:
        while True:
            time.sleep(0.5)
    except KeyboardInterrupt:
        pass
    stop_cb()
    return 0


def print_help() -> None:
    print(
        f"NotepadLX {APP_VERSION} — Editor de Código para Linux (com FTP/FTPS/SFTP)\n\n"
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

    files_list = read_cli_files(file_args)
    files_json = json.dumps(files_list, ensure_ascii=False)

    # Se o NotepadLX já está rodando em DEFAULT_PORT, reutilize o mesmo servidor
    # (evita que o Chrome encaminhe uma URL de porta temporária que morre logo em seguida).
    if not no_browser and is_notepadlx_running(DEFAULT_PORT):
        existing_url = f"http://127.0.0.1:{DEFAULT_PORT}/"
        chromium = find_chromium_binary()
        if chromium:
            PROFILE_DIR.mkdir(parents=True, exist_ok=True)
            cleanup_stale_profile_locks(PROFILE_DIR)
            cmd = [
                chromium,
                f"--app={existing_url}",
                f"--user-data-dir={PROFILE_DIR}",
                "--class=notepadlx",
                "--no-first-run",
                "--no-default-browser-check",
            ]
            subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            return 0
        xdg = shutil.which("xdg-open")
        if xdg:
            subprocess.Popen([xdg, existing_url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        return 0

    port = pick_port(DEFAULT_PORT)
    url = f"http://127.0.0.1:{port}/"

    node_bin = shutil.which("node")
    if node_bin and NODE_SERVER.is_file():
        env = os.environ.copy()
        env["NOTEPADLX_PORT"] = str(port)
        env["NOTEPADLX_WEB_ROOT"] = str(WEB_ROOT)
        env["NOTEPADLX_INITIAL_FILES_JSON"] = files_json
        env["NOTEPADLX_PARENT_PID"] = str(os.getpid())
        env.setdefault("ALLOW_PRIVATE_FTP_HOSTS", "true")

        node_proc = subprocess.Popen(
            [node_bin, str(NODE_SERVER)],
            env=env,
            stdout=subprocess.DEVNULL,
            stderr=sys.stderr,
        )

        def stop_node(_signum=None, _frame=None) -> None:
            if node_proc.poll() is None:
                node_proc.terminate()
                try:
                    node_proc.wait(timeout=2)
                except subprocess.TimeoutExpired:
                    node_proc.kill()

        atexit.register(stop_node)
        for sig in (signal.SIGINT, signal.SIGTERM, signal.SIGHUP):
            signal.signal(sig, lambda *_: (stop_node(), sys.exit(0)))

        if wait_for_port(port):
            return launch_ui(url, no_browser, stop_node)
        stop_node()
        print("Aviso: backend Node.js não iniciou; usando modo offline.", file=sys.stderr)

    # Fallback offline (sem FTP/SFTP) caso Node.js não esteja instalado
    mimetypes.add_type("application/javascript", ".js")
    mimetypes.add_type("text/css", ".css")
    mimetypes.add_type("image/svg+xml", ".svg")
    FallbackHandler.initial_files_payload = files_json
    handler = functools.partial(FallbackHandler, directory=str(WEB_ROOT))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", port), handler)

    def stop_py() -> None:
        server.shutdown()

    signal.signal(signal.SIGINT, lambda *_: (threading.Thread(target=server.shutdown, daemon=True).start(),))
    signal.signal(signal.SIGTERM, lambda *_: (threading.Thread(target=server.shutdown, daemon=True).start(),))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return launch_ui(url, no_browser, stop_py)


if __name__ == "__main__":
    raise SystemExit(main())
