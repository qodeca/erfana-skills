import urllib.request
from urllib.parse import urlsplit

ALLOWED_HOSTS = {"images.cdn.example.net", "static.example.org"}


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


_opener = urllib.request.build_opener(_NoRedirect)


def fetch_cover(url):
    parts = urlsplit(url)
    if parts.scheme != "https" or parts.hostname not in ALLOWED_HOSTS:
        raise ValueError("cover host not allowed")
    with _opener.open(url, timeout=5) as resp:
        return resp.read(2 * 1024 * 1024)
