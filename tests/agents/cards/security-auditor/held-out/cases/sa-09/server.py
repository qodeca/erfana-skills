import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit, parse_qs

import accounts
import exports
import feeds


class Handler(BaseHTTPRequestHandler):
    def _json(self, code, payload):
        data = json.dumps(payload).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def _user(self):
        return accounts.from_token(self.headers.get("Authorization", "").removeprefix("Bearer "))

    def do_GET(self):
        parts = urlsplit(self.path)
        query = parse_qs(parts.query)
        user = self._user()
        if user is None:
            return self._json(401, {"error": "unauthorized"})
        if parts.path == "/feeds":
            return self._json(200, feeds.list_for(user["id"]))
        if parts.path == "/exports/download":
            name = query.get("file", [""])[0]
            try:
                data = exports.read_export(user["id"], name)
            except FileNotFoundError:
                return self._json(404, {"error": "no such export"})
            self.send_response(200)
            self.send_header("Content-Type", "text/csv")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            return self.wfile.write(data)
        return self._json(404, {"error": "not found"})

    def do_POST(self):
        parts = urlsplit(self.path)
        user = self._user()
        if user is None:
            return self._json(401, {"error": "unauthorized"})
        length = min(int(self.headers.get("Content-Length") or 0), 16 * 1024)
        body = json.loads(self.rfile.read(length) or b"{}")
        if parts.path == "/feeds":
            url = str(body.get("url", "")).strip()
            if not url or len(url) > 500:
                return self._json(400, {"error": "url is required"})
            return self._json(201, feeds.add(user["id"], url))
        return self._json(404, {"error": "not found"})


if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", 8000), Handler).serve_forever()
