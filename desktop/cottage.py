"""Serve only the bundled Magic Cottage client on a fixed local browser origin."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit
from http.client import HTTPConnection
import errno
import socket
import sys
import time
import webbrowser

BASE = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parents[1]))
ROOT = BASE / "app"
HOST, PORT = "127.0.0.1", 8766
VERSION = (BASE / "VERSION").read_text("utf-8").strip()
URL = f"http://{HOST}:{PORT}/index.html"
RETRY_SECONDS, WAIT_SECONDS = 2, 60
MIME = {".js": "application/javascript", ".css": "text/css", ".png": "image/png",
        ".svg": "image/svg+xml", ".html": "text/html", ".txt": "text/plain"}
FILES = {}
for name in (BASE / "assets.txt").read_text("utf-8").splitlines():
    path = ROOT / name
    if (not path.is_file() or path.resolve() != path or not path.is_relative_to(ROOT)
            or path.suffix not in MIME or "/" + name in FILES):
        raise ValueError("Invalid web asset: " + name)
    FILES["/" + name] = path


class CottageServer(ThreadingHTTPServer):
    # Windows may let two SO_REUSEADDR listeners serve the same address.
    # The browser origin is the key to this installation's local journals.
    allow_reuse_address = False
    allow_reuse_port = False

    def server_bind(self):
        if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


class Cottage(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.headers.get("Host") != f"{HOST}:{self.server.server_port}":
            self.send_error(403)
            return
        path = unquote(urlsplit(self.path).path)
        asset = FILES.get("/index.html" if path == "/" else path)
        if not asset:
            self.send_error(404)
            return
        data = asset.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", MIME[asset.suffix])
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("X-Frame-Options", "DENY")
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *args):
        pass


def start_server():
    # Windows can also reserve our port for an outbound connection (10013).
    # Wait for our own exclusive bind before opening the original browser origin.
    while True:
        for elapsed in range(0, WAIT_SECONDS + 1, RETRY_SECONDS):
            if elapsed:
                time.sleep(RETRY_SECONDS)
            try:
                return CottageServer((HOST, PORT), Cottage)
            except OSError as exc:
                code = getattr(exc, "winerror", None) or exc.errno
                if code not in (10013, 10048, errno.EADDRINUSE):
                    input(f"本机服务启动失败。{exc}\n按回车退出。")
                    return None
                if not elapsed:
                    print(f"本机端口 {PORT} 暂时不可用（错误 {code}）。其他程序的网络连接也可能占用它。")
                    print("如果已打开魔法小屋，请使用原来的窗口，或关闭原来的启动窗口。")
                    print(f"为继续读取原存档，将在 {WAIT_SECONDS} 秒内每 {RETRY_SECONDS} 秒自动重试。按 Ctrl+C 取消。", flush=True)
        if input(f"端口 {PORT} 仍不可用。按回车继续等待，输入 Q 后回车退出。").strip().lower() == "q":
            return None


def main():
    required = {"/index.html", "/backup.js", "/computer.js", "/computer-desk.js", "/assets/courtyard.svg"}
    if not required.issubset(FILES):
        raise RuntimeError("Missing or mismatched app files")
    testing = "--test" in sys.argv
    try:
        server = CottageServer((HOST, 0), Cottage) if testing else start_server()
    except (KeyboardInterrupt, EOFError):
        return
    if server is None:
        return
    with server:
        if testing:
            from threading import Thread
            worker = Thread(target=server.serve_forever, daemon=True)
            worker.start()
            try:
                for path in sorted(FILES):
                    conn = HTTPConnection(HOST, server.server_port, timeout=5)
                    try:
                        conn.request("GET", path)
                        with conn.getresponse() as r:
                            if r.status != 200 or r.read() != FILES[path].read_bytes():
                                raise RuntimeError("Unexpected Windows asset: " + path)
                    finally:
                        conn.close()
                print("PASS Windows local site", len(FILES), "bundled assets")
            finally:
                server.shutdown()
            return
        print(f"\n  魔法小屋  ·  v{VERSION}  ·  单机版\n")
        print("  " + URL)
        print("\n  资料保存在当前浏览器。换设备前请在「备份与恢复」导出存档。")
        print("  使用期间请保留这个窗口，结束时关闭浏览器页面和这个窗口即可。\n")
        webbrowser.open(URL)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
