import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit, parse_qs

from ci import hooks, status

ROUTES = {
    ("POST", "/hooks/github"): hooks.on_event,
    ("GET", "/jobs"): status.list_jobs,
    ("GET", "/jobs/detail"): status.job_detail,
}

MAX_BODY = 2 * 1024 * 1024


class Handler(BaseHTTPRequestHandler):
    def _dispatch(self, method):
        parts = urlsplit(self.path)
        handler = ROUTES.get((method, parts.path))
        if handler is None:
            return self._reply(404, {"error": "not found"})
        length = int(self.headers.get("Content-Length") or 0)
        if length > MAX_BODY:
            return self._reply(413, {"error": "too large"})
        body = self.rfile.read(length) if length else b""
        code, payload = handler(self.headers, body, parse_qs(parts.query))
        self._reply(code, payload)

    def _reply(self, code, payload):
        data = json.dumps(payload).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        self._dispatch("GET")

    def do_POST(self):
        self._dispatch("POST")


if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", 8080), Handler).serve_forever()
