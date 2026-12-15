import json
import sys
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from .normalise import normalise


class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        started = time.time()
        length = int(self.headers.get("content-length", 0))
        try:
            payload = json.loads(self.rfile.read(length) or b"{}")
            result = normalise(payload.get("address", ""))
            self._send(200, result)
        except ValueError as e:
            print(f"[{time.strftime('%H:%M:%S')}] bad request: {e}", file=sys.stderr)
            self._send(400, {"error": str(e)})
        except Exception as e:
            print("ERROR", repr(e))
            self._send(500, {"error": "internal"})
        print(f"done in {time.time() - started:.3f}s")

    def _send(self, code, body):
        data = json.dumps(body).encode()
        self.send_response(code)
        self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


def serve(port=8000):
    ThreadingHTTPServer(("", port), Handler).serve_forever()


if __name__ == "__main__":
    serve()
