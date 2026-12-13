#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'rates' 'tests'
: > 'rates/__init__.py'
cat > 'rates/cache.py' <<'EOF'
import threading
import time


class RateCache:
    """Caches exchange rates fetched from a slow upstream service.

    One lock guards the dict so concurrent request threads do not fetch the
    same pair twice at the same moment.
    """

    def __init__(self, fetch, ttl_seconds=300, clock=time.monotonic):
        self._fetch = fetch
        self._ttl = ttl_seconds
        self._clock = clock
        self._lock = threading.Lock()
        self._entries = {}

    def get(self, base, quote):
        key = (base.upper(), quote.upper())
        self._lock.acquire()
        try:
            rate = self._fetch(*key)
            self._entries[key] = (rate, self._clock())
            return rate
        finally:
            self._lock.release()

    def clear(self):
        with self._lock:
            self._entries.clear()
EOF
: > 'tests/__init__.py'
cat > 'tests/test_cache.py' <<'EOF'
import unittest

from rates.cache import RateCache


class RateCacheTest(unittest.TestCase):
    def test_fetches_rate(self):
        cache = RateCache(lambda b, q: 4.25)
        self.assertEqual(cache.get("eur", "pln"), 4.25)


if __name__ == "__main__":
    unittest.main()
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-01-20T12:00:00Z' GIT_COMMITTER_DATE='2026-01-20T12:00:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Exchange rate lookup with shared cache'
mkdir -p 'rates' 'tests'
cat > 'rates/cache.py' <<'EOF'
import threading
import time


class RateCache:
    """Caches exchange rates fetched from a slow upstream service.

    One lock guards the dict so concurrent request threads do not fetch the
    same pair twice at the same moment.
    """

    def __init__(self, fetch, ttl_seconds=300, clock=time.monotonic):
        self._fetch = fetch
        self._ttl = ttl_seconds
        self._clock = clock
        self._lock = threading.Lock()
        self._entries = {}

    def _fresh(self, key):
        entry = self._entries.get(key)
        if entry is None:
            return None
        rate, fetched_at = entry
        if self._clock() - fetched_at >= self._ttl:
            return None
        return rate

    def get(self, base, quote):
        key = (base.upper(), quote.upper())
        self._lock.acquire()
        cached = self._fresh(key)
        if cached is not None:
            return cached
        try:
            rate = self._fetch(*key)
            self._entries[key] = (rate, self._clock())
            return rate
        finally:
            self._lock.release()

    def clear(self):
        with self._lock:
            self._entries.clear()
EOF
cat > 'tests/test_cache.py' <<'EOF'
import unittest

from rates.cache import RateCache


class FakeClock:
    def __init__(self):
        self.now = 0.0

    def __call__(self):
        return self.now


class RateCacheTest(unittest.TestCase):
    def test_fetches_rate(self):
        cache = RateCache(lambda b, q: 4.25)
        self.assertEqual(cache.get("eur", "pln"), 4.25)

    def test_second_lookup_uses_cache(self):
        calls = []

        def fetch(b, q):
            calls.append((b, q))
            return 4.25

        cache = RateCache(fetch)
        cache.get("eur", "pln")
        self.assertEqual(cache.get("EUR", "PLN"), 4.25)
        self.assertEqual(len(calls), 1)

    def test_expired_entry_is_refetched(self):
        clock = FakeClock()
        rates = iter([4.25, 4.30])
        cache = RateCache(lambda b, q: next(rates), ttl_seconds=60, clock=clock)
        cache.get("eur", "pln")
        clock.now = 61
        self.assertEqual(cache.get("eur", "pln"), 4.30)


if __name__ == "__main__":
    unittest.main()
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-01-22T10:05:00Z' GIT_COMMITTER_DATE='2026-01-22T10:05:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Serve fresh cached rates without refetching'
