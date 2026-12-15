import json
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit, parse_qs

import auth
import cart
import services


class Handler(BaseHTTPRequestHandler):
    def _cookies(self):
        jar = SimpleCookie(self.headers.get("Cookie", ""))
        return {k: v.value for k, v in jar.items()}

    def _reply(self, code, payload, cookie=None):
        data = json.dumps(payload).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        if cookie:
            self.send_header("Set-Cookie", cookie)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        parts = urlsplit(self.path)
        query = parse_qs(parts.query)
        cookies = self._cookies()
        user = auth.current_user(cookies.get("sid"))
        if parts.path == "/products":
            return self._reply(200, services.search_products(query.get("q", [""])[0]))
        if parts.path == "/cart":
            return self._reply(200, cart.summary(cart.load(cookies.get("cart"))))
        if user is None:
            return self._reply(401, {"error": "sign in first"})
        if parts.path == "/orders":
            status = query.get("status", ["open"])[0]
            return self._reply(200, services.list_orders(user, status))
        return self._reply(404, {"error": "not found"})

    def do_POST(self):
        parts = urlsplit(self.path)
        length = min(int(self.headers.get("Content-Length") or 0), 64 * 1024)
        body = json.loads(self.rfile.read(length) or b"{}")
        if parts.path == "/cart/items":
            items = cart.load(self._cookies().get("cart"))
            items = cart.add(items, body.get("product_id"), body.get("qty", 1))
            return self._reply(200, cart.summary(items), cookie=f"cart={cart.dump(items)}; Path=/; HttpOnly")
        return self._reply(404, {"error": "not found"})


if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", 8000), Handler).serve_forever()
