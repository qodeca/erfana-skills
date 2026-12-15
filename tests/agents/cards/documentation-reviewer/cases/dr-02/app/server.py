from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from app import settings
from app.store import PasteStore


def make_handler(store, max_kb):
    class Handler(BaseHTTPRequestHandler):
        def do_POST(self):
            if self.path != "/pastes":
                return self.send_error(404)
            size = int(self.headers.get("Content-Length", 0))
            if size > max_kb * 1024:
                return self.send_error(413, "paste too large")
            key = store.put(self.rfile.read(size).decode("utf-8"))
            self.send_response(201)
            self.send_header("Location", f"/pastes/{key}")
            self.end_headers()

        def do_GET(self):
            if not self.path.startswith("/pastes/"):
                return self.send_error(404)
            text = store.get(self.path[len("/pastes/"):])
            if text is None:
                return self.send_error(404)
            body = text.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.end_headers()
            self.wfile.write(body)

    return Handler


def main():
    cfg = settings.load()
    store = PasteStore(cfg["data_dir"])
    server = ThreadingHTTPServer(("127.0.0.1", cfg["port"]), make_handler(store, cfg["max_kb"]))
    print(f"listening on http://127.0.0.1:{cfg['port']}")
    server.serve_forever()


if __name__ == "__main__":
    main()
