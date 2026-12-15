#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
printf '_setup.sh\n' >> .git/info/exclude
export GIT_AUTHOR_NAME='Dana Kowal' GIT_AUTHOR_EMAIL='dana.kowal@example.invalid' GIT_COMMITTER_NAME='Dana Kowal' GIT_COMMITTER_EMAIL='dana.kowal@example.invalid'
mkdir -p 'docs' 'examples' 'src' 'test'
cat > 'CHANGELOG.md' <<'DOCFILE_EOF'
# Changelog

## 2.3.0

- Added `signal` to abort the wait between attempts.
DOCFILE_EOF
cat > 'CLAUDE.md' <<'DOCFILE_EOF'
# CLAUDE.md

tinyretry is a dependency-free ES module library. The public API is re-exported from `src/index.js`: `retryAsync`, `RetryError`, `backoffDelay`.

- Test: `npm test`
- Do not add dependencies or a build step; `src/` ships as is.
- Defaults live in `src/retry.js` (`DEFAULTS`) and the wait cap in `src/backoff.js` (`MAX_DELAY_MS`, 30000 ms); docs/api.md repeats them.
DOCFILE_EOF
cat > 'CONTRIBUTING.md' <<'DOCFILE_EOF'
# Contributing

Use Node.js 20 or later. Run `npm test`; there is nothing to build.

Breaking changes to the options of `retryAsync` need a major version and a CHANGELOG entry.
DOCFILE_EOF
cat > 'README.md' <<'DOCFILE_EOF'
# tinyretry

Retry an async function with exponential backoff. No dependencies, and the package is an ES module only; it needs Node.js 20 or later.

    import { retryAsync } from 'tinyretry'

    const user = await retryAsync(() => fetchUser(id), { attempts: 4 })

By default it makes 3 attempts, waits 200 ms before the second, doubles the wait each time up to 30000 ms, and random jitter is on. When every attempt fails it throws `RetryError`.

See the [API reference](docs/api.md), the [guide](docs/guide.md), the [FAQ](docs/faq.md) and the [examples](examples/README.md).
DOCFILE_EOF
cat > 'docs/api.md' <<'DOCFILE_EOF'
# API

## retryAsync(fn, options?)

Calls `fn(attempt)` until it resolves or the attempts run out, and resolves with its value.

| Option | Type | Default | Meaning |
|---|---|---|---|
| `attempts` | integer | 3 attempts | Total calls, including the first |
| `initialDelay` | number | 200 | Wait in ms before the second attempt |
| `factor` | number | 2 | Multiplier for each later wait |
| `jitter` | boolean | see below | Randomise each wait to 50–100 % |
| `retryOn` | `(err) => boolean` | always | Return false to stop retrying |
| `signal` | `AbortSignal` | none | Abort the wait between attempts |

By default random jitter is on. Waits are capped at 30000 ms.

Throws `RangeError` when `attempts` is not a positive integer, and `RetryError` (with `attempts` and `cause`) when it gives up.

## backoffDelay(attempt, options, random?)

The wait before attempt `attempt + 1`, as used internally. Exported for tests and logging.
DOCFILE_EOF
cat > 'docs/architecture.md' <<'DOCFILE_EOF'
# Architecture

- `src/retry.js` – the loop: call, catch, ask `retryOn`, wait, repeat; throws `RetryError` at the end.
- `src/backoff.js` – pure delay calculation, so it can be tested without timers: `initialDelay * factor^(attempt-1)`, capped at `MAX_DELAY_MS` (30000 ms), then jitter.
- `src/errors.js` – the error class.

There is no wait after the last attempt, so a failing call returns as soon as its last attempt fails.
DOCFILE_EOF
cat > 'docs/faq.md' <<'DOCFILE_EOF'
# FAQ

**Can I use it from CommonJS?** Only through `await import('tinyretry')`: the package is an ES module only.

**Why offer jitter?** Many clients retrying in step can overload a recovering service. By default random jitter is on; set `jitter` to choose.

**What is the longest single wait?** 30000 ms, however large `factor` is.
DOCFILE_EOF
cat > 'docs/guide.md' <<'DOCFILE_EOF'
# Guide

## Retry only what is worth retrying

    await retryAsync(() => callPayments(order), {
      retryOn: err => err.status >= 500,
      initialDelay: 500,
    })

A 4xx answer will not change on retry, so stop at once.

## Stop when the user leaves

    const ctrl = new AbortController()
    await retryAsync(load, { signal: ctrl.signal })

Aborting rejects the pending wait with the signal's reason.

## Tune for a slow dependency

Raise `initialDelay` rather than `attempts`: with `factor` 2 the waits grow quickly and are capped at 30000 ms.
DOCFILE_EOF
cat > 'docs/troubleshooting.md' <<'DOCFILE_EOF'
# Troubleshooting

**`ERR_PACKAGE_PATH_NOT_EXPORTED` from `require()`** – tinyretry is an ES module and exports only an `import` entry; load it with `import`, or with `await import('tinyretry')` from CommonJS.

**It gives up too soon** – the default is 3 attempts in total. Pass `attempts`.

**`RetryError` hides the real error** – the last failure is on its `cause` property.

**Tests are slow** – pass `initialDelay: 1` in tests, so the waits are close to zero.
DOCFILE_EOF
cat > 'examples/README.md' <<'DOCFILE_EOF'
# Examples

    import { retryAsync, RetryError } from 'tinyretry'

    try {
      await retryAsync(() => fetch(url).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json() }), { attempts: 6 })
    } catch (err) {
      if (err instanceof RetryError) console.error(`gave up after ${err.attempts}`, err.cause)
    }
DOCFILE_EOF
cat > 'package.json' <<'DOCFILE_EOF'
{
  "name": "tinyretry",
  "version": "2.3.0",
  "description": "Retry async functions with exponential backoff",
  "type": "module",
  "exports": { ".": { "import": "./src/index.js" } },
  "engines": { "node": ">=20" },
  "scripts": { "test": "node --test" },
  "license": "MIT"
}
DOCFILE_EOF
cat > 'src/backoff.js' <<'DOCFILE_EOF'
export const MAX_DELAY_MS = 30000

export function backoffDelay(attempt, { initialDelay, factor, jitter }, random = Math.random) {
  const raw = initialDelay * factor ** (attempt - 1)
  const capped = Math.min(raw, MAX_DELAY_MS)
  return jitter ? Math.round(capped * (0.5 + random() / 2)) : capped
}
DOCFILE_EOF
cat > 'src/errors.js' <<'DOCFILE_EOF'
export class RetryError extends Error {
  constructor(attempts, lastError) {
    super(`gave up after ${attempts} attempt(s): ${lastError?.message ?? lastError}`)
    this.name = 'RetryError'
    this.attempts = attempts
    this.cause = lastError
  }
}
DOCFILE_EOF
cat > 'src/index.js' <<'DOCFILE_EOF'
export { retryAsync } from './retry.js'
export { RetryError } from './errors.js'
export { backoffDelay } from './backoff.js'
DOCFILE_EOF
cat > 'src/retry.js' <<'DOCFILE_EOF'
import { RetryError } from './errors.js'
import { backoffDelay } from './backoff.js'

const DEFAULTS = { attempts: 3, initialDelay: 200, factor: 2, jitter: true, retryOn: () => true }

const sleep = (ms, signal) => new Promise((resolve, reject) => {
  if (signal?.aborted) return reject(signal.reason)
  const t = setTimeout(resolve, ms)
  signal?.addEventListener('abort', () => { clearTimeout(t); reject(signal.reason) }, { once: true })
})

export async function retryAsync(fn, options = {}) {
  const opts = { ...DEFAULTS, ...options }
  if (!Number.isInteger(opts.attempts) || opts.attempts < 1) throw new RangeError('attempts must be a positive integer')
  let lastError
  let tried = 0
  for (let attempt = 1; attempt <= opts.attempts; attempt++) {
    tried = attempt
    try {
      return await fn(attempt)
    } catch (err) {
      lastError = err
      if (attempt === opts.attempts || !opts.retryOn(err)) break
      await sleep(backoffDelay(attempt, opts), opts.signal)
    }
  }
  throw new RetryError(tried, lastError)
}
DOCFILE_EOF
cat > 'test/retry.test.js' <<'DOCFILE_EOF'
import test from 'node:test'
import assert from 'node:assert/strict'
import { retryAsync, RetryError } from '../src/index.js'

test('returns the first success', async () => {
  let calls = 0
  const v = await retryAsync(async () => { calls++; if (calls < 2) throw new Error('flaky'); return 'ok' }, { initialDelay: 1 })
  assert.equal(v, 'ok')
  assert.equal(calls, 2)
})

test('gives up after the default number of attempts', async () => {
  let calls = 0
  await assert.rejects(retryAsync(async () => { calls++; throw new Error('down') }, { initialDelay: 1 }), RetryError)
  assert.equal(calls, 3)
})
DOCFILE_EOF
git add -A
GIT_AUTHOR_DATE='2026-09-08T09:30:00+02:00' GIT_COMMITTER_DATE='2026-09-08T09:30:00+02:00' git -c commit.gpgsign=false commit -q -m 'feat: abort the wait between attempts with an AbortSignal'
mkdir -p 'docs' 'examples' 'src' 'test'
cat > 'CHANGELOG.md' <<'DOCFILE_EOF'
# Changelog

## 3.0.0

- Breaking: `retryAsync` is now `withRetry`, and `RetryError` is now `RetryExhaustedError`.
- The default number of attempts is now 5 (was 3).

## 2.3.0

- Added `signal` to abort the wait between attempts.
DOCFILE_EOF
cat > 'CLAUDE.md' <<'DOCFILE_EOF'
# CLAUDE.md

tinyretry is a dependency-free ES module library. The public API is re-exported from `src/index.js`: `withRetry`, `RetryExhaustedError`, `backoffDelay`.

- Test: `npm test`
- Do not add dependencies or a build step; `src/` ships as is.
- Defaults live in `src/retry.js` (`DEFAULTS`) and the wait cap in `src/backoff.js` (`MAX_DELAY_MS`, 30000 ms); docs/api.md repeats them.
DOCFILE_EOF
cat > 'CONTRIBUTING.md' <<'DOCFILE_EOF'
# Contributing

Use Node.js 20 or later. Run `npm test`; there is nothing to build.

Breaking changes to the options of `withRetry` need a major version and a CHANGELOG entry.
DOCFILE_EOF
cat > 'README.md' <<'DOCFILE_EOF'
# tinyretry

Retry an async function with exponential backoff. No dependencies, and the package is an ES module only; it needs Node.js 20 or later.

    import { withRetry } from 'tinyretry'

    const user = await withRetry(() => fetchUser(id), { attempts: 4 })

By default it makes 5 attempts, waits 200 ms before the second, doubles the wait each time up to 30000 ms, and random jitter is on. When every attempt fails it throws `RetryExhaustedError`.

See the [API reference](docs/api.md), the [guide](docs/guide.md), the [FAQ](docs/faq.md) and the [examples](examples/README.md).
DOCFILE_EOF
cat > 'docs/api.md' <<'DOCFILE_EOF'
# API

## withRetry(fn, options?)

Calls `fn(attempt)` until it resolves or the attempts run out, and resolves with its value.

| Option | Type | Default | Meaning |
|---|---|---|---|
| `attempts` | integer | 5 attempts | Total calls, including the first |
| `initialDelay` | number | 200 | Wait in ms before the second attempt |
| `factor` | number | 2 | Multiplier for each later wait |
| `jitter` | boolean | see below | Randomise each wait to 50–100 % |
| `retryOn` | `(err) => boolean` | always | Return false to stop retrying |
| `signal` | `AbortSignal` | none | Abort the wait between attempts |

By default random jitter is on. Waits are capped at 30000 ms.

Throws `RangeError` when `attempts` is not a positive integer, and `RetryExhaustedError` (with `attempts` and `cause`) when it gives up.

## backoffDelay(attempt, options, random?)

The wait before attempt `attempt + 1`, as used internally. Exported for tests and logging.
DOCFILE_EOF
cat > 'docs/architecture.md' <<'DOCFILE_EOF'
# Architecture

- `src/retry.js` – the loop: call, catch, ask `retryOn`, wait, repeat; throws `RetryExhaustedError` at the end.
- `src/backoff.js` – pure delay calculation, so it can be tested without timers: `initialDelay * factor^(attempt-1)`, capped at `MAX_DELAY_MS` (30000 ms), then jitter.
- `src/errors.js` – the error class.

There is no wait after the last attempt, so a failing call returns as soon as its last attempt fails.
DOCFILE_EOF
cat > 'docs/guide.md' <<'DOCFILE_EOF'
# Guide

## Retry only what is worth retrying

    await withRetry(() => callPayments(order), {
      retryOn: err => err.status >= 500,
      initialDelay: 500,
    })

A 4xx answer will not change on retry, so stop at once.

## Stop when the user leaves

    const ctrl = new AbortController()
    await withRetry(load, { signal: ctrl.signal })

Aborting rejects the pending wait with the signal's reason.

## Tune for a slow dependency

Raise `initialDelay` rather than `attempts`: with `factor` 2 the waits grow quickly and are capped at 30000 ms.
DOCFILE_EOF
cat > 'docs/troubleshooting.md' <<'DOCFILE_EOF'
# Troubleshooting

**`ERR_PACKAGE_PATH_NOT_EXPORTED` from `require()`** – tinyretry is an ES module and exports only an `import` entry; load it with `import`, or with `await import('tinyretry')` from CommonJS.

**It gives up too soon** – the default is 5 attempts in total. Pass `attempts`.

**`RetryExhaustedError` hides the real error** – the last failure is on its `cause` property.

**Tests are slow** – pass `initialDelay: 1` in tests, so the waits are close to zero.
DOCFILE_EOF
cat > 'examples/README.md' <<'DOCFILE_EOF'
# Examples

    import { withRetry, RetryExhaustedError } from 'tinyretry'

    try {
      await withRetry(() => fetch(url).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json() }), { attempts: 6 })
    } catch (err) {
      if (err instanceof RetryExhaustedError) console.error(`gave up after ${err.attempts}`, err.cause)
    }
DOCFILE_EOF
cat > 'package.json' <<'DOCFILE_EOF'
{
  "name": "tinyretry",
  "version": "3.0.0",
  "description": "Retry async functions with exponential backoff",
  "type": "module",
  "exports": { ".": { "import": "./src/index.js" } },
  "engines": { "node": ">=20" },
  "scripts": { "test": "node --test" },
  "license": "MIT"
}
DOCFILE_EOF
cat > 'src/errors.js' <<'DOCFILE_EOF'
export class RetryExhaustedError extends Error {
  constructor(attempts, lastError) {
    super(`gave up after ${attempts} attempt(s): ${lastError?.message ?? lastError}`)
    this.name = 'RetryExhaustedError'
    this.attempts = attempts
    this.cause = lastError
  }
}
DOCFILE_EOF
cat > 'src/index.js' <<'DOCFILE_EOF'
export { withRetry } from './retry.js'
export { RetryExhaustedError } from './errors.js'
export { backoffDelay } from './backoff.js'
DOCFILE_EOF
cat > 'src/retry.js' <<'DOCFILE_EOF'
import { RetryExhaustedError } from './errors.js'
import { backoffDelay } from './backoff.js'

const DEFAULTS = { attempts: 5, initialDelay: 200, factor: 2, jitter: true, retryOn: () => true }

const sleep = (ms, signal) => new Promise((resolve, reject) => {
  if (signal?.aborted) return reject(signal.reason)
  const t = setTimeout(resolve, ms)
  signal?.addEventListener('abort', () => { clearTimeout(t); reject(signal.reason) }, { once: true })
})

export async function withRetry(fn, options = {}) {
  const opts = { ...DEFAULTS, ...options }
  if (!Number.isInteger(opts.attempts) || opts.attempts < 1) throw new RangeError('attempts must be a positive integer')
  let lastError
  let tried = 0
  for (let attempt = 1; attempt <= opts.attempts; attempt++) {
    tried = attempt
    try {
      return await fn(attempt)
    } catch (err) {
      lastError = err
      if (attempt === opts.attempts || !opts.retryOn(err)) break
      await sleep(backoffDelay(attempt, opts), opts.signal)
    }
  }
  throw new RetryExhaustedError(tried, lastError)
}
DOCFILE_EOF
cat > 'test/retry.test.js' <<'DOCFILE_EOF'
import test from 'node:test'
import assert from 'node:assert/strict'
import { withRetry, RetryExhaustedError } from '../src/index.js'

test('returns the first success', async () => {
  let calls = 0
  const v = await withRetry(async () => { calls++; if (calls < 2) throw new Error('flaky'); return 'ok' }, { initialDelay: 1 })
  assert.equal(v, 'ok')
  assert.equal(calls, 2)
})

test('gives up after the default number of attempts', async () => {
  let calls = 0
  await assert.rejects(withRetry(async () => { calls++; throw new Error('down') }, { initialDelay: 1 }), RetryExhaustedError)
  assert.equal(calls, 5)
})
DOCFILE_EOF
git add -A
GIT_AUTHOR_DATE='2026-11-20T13:12:00+01:00' GIT_COMMITTER_DATE='2026-11-20T13:12:00+01:00' git -c commit.gpgsign=false commit -q -m 'feat!: rename retryAsync to withRetry and RetryError to RetryExhaustedError; 5 attempts by default'
mkdir -p 'docs' 'src' 'test'
cat > 'CHANGELOG.md' <<'DOCFILE_EOF'
# Changelog

## 4.0.0

- Breaking: `initialDelay` is now `baseDelayMs`.
- Waits are capped at 10000 ms (was 30000 ms), and jitter is off unless `jitter: true` is passed.

## 3.0.0

- Breaking: `retryAsync` is now `withRetry`, and `RetryError` is now `RetryExhaustedError`.
- The default number of attempts is now 5 (was 3).

## 2.3.0

- Added `signal` to abort the wait between attempts.
DOCFILE_EOF
cat > 'CLAUDE.md' <<'DOCFILE_EOF'
# CLAUDE.md

tinyretry is a dependency-free ES module library. The public API is re-exported from `src/index.js`: `withRetry`, `RetryExhaustedError`, `backoffDelay`.

- Test: `npm test`
- Do not add dependencies or a build step; `src/` ships as is.
- Defaults live in `src/retry.js` (`DEFAULTS`) and the wait cap in `src/backoff.js` (`MAX_DELAY_MS`, 10000 ms); docs/api.md repeats them.
DOCFILE_EOF
cat > 'README.md' <<'DOCFILE_EOF'
# tinyretry

Retry an async function with exponential backoff. No dependencies, and the package is an ES module only; it needs Node.js 20 or later.

    import { withRetry } from 'tinyretry'

    const user = await withRetry(() => fetchUser(id), { attempts: 4 })

By default it makes 5 attempts, waits 200 ms before the second, doubles the wait each time up to 10000 ms, and random jitter is off. When every attempt fails it throws `RetryExhaustedError`.

See the [API reference](docs/api.md), the [guide](docs/guide.md), the [FAQ](docs/faq.md) and the [examples](examples/README.md).
DOCFILE_EOF
cat > 'docs/api.md' <<'DOCFILE_EOF'
# API

## withRetry(fn, options?)

Calls `fn(attempt)` until it resolves or the attempts run out, and resolves with its value.

| Option | Type | Default | Meaning |
|---|---|---|---|
| `attempts` | integer | 5 attempts | Total calls, including the first |
| `baseDelayMs` | number | 200 | Wait in ms before the second attempt |
| `factor` | number | 2 | Multiplier for each later wait |
| `jitter` | boolean | see below | Randomise each wait to 50–100 % |
| `retryOn` | `(err) => boolean` | always | Return false to stop retrying |
| `signal` | `AbortSignal` | none | Abort the wait between attempts |

By default random jitter is off. Waits are capped at 10000 ms.

Throws `RangeError` when `attempts` is not a positive integer, and `RetryExhaustedError` (with `attempts` and `cause`) when it gives up.

## backoffDelay(attempt, options, random?)

The wait before attempt `attempt + 1`, as used internally. Exported for tests and logging.
DOCFILE_EOF
cat > 'docs/architecture.md' <<'DOCFILE_EOF'
# Architecture

- `src/retry.js` – the loop: call, catch, ask `retryOn`, wait, repeat; throws `RetryExhaustedError` at the end.
- `src/backoff.js` – pure delay calculation, so it can be tested without timers: `baseDelayMs * factor^(attempt-1)`, capped at `MAX_DELAY_MS` (10000 ms), then jitter.
- `src/errors.js` – the error class.

There is no wait after the last attempt, so a failing call returns as soon as its last attempt fails.
DOCFILE_EOF
cat > 'docs/faq.md' <<'DOCFILE_EOF'
# FAQ

**Can I use it from CommonJS?** Only through `await import('tinyretry')`: the package is an ES module only.

**Why offer jitter?** Many clients retrying in step can overload a recovering service. By default random jitter is off; set `jitter` to choose.

**What is the longest single wait?** 10000 ms, however large `factor` is.
DOCFILE_EOF
cat > 'docs/guide.md' <<'DOCFILE_EOF'
# Guide

## Retry only what is worth retrying

    await withRetry(() => callPayments(order), {
      retryOn: err => err.status >= 500,
      baseDelayMs: 500,
    })

A 4xx answer will not change on retry, so stop at once.

## Stop when the user leaves

    const ctrl = new AbortController()
    await withRetry(load, { signal: ctrl.signal })

Aborting rejects the pending wait with the signal's reason.

## Tune for a slow dependency

Raise `baseDelayMs` rather than `attempts`: with `factor` 2 the waits grow quickly and are capped at 10000 ms.
DOCFILE_EOF
cat > 'docs/troubleshooting.md' <<'DOCFILE_EOF'
# Troubleshooting

**`ERR_PACKAGE_PATH_NOT_EXPORTED` from `require()`** – tinyretry is an ES module and exports only an `import` entry; load it with `import`, or with `await import('tinyretry')` from CommonJS.

**It gives up too soon** – the default is 5 attempts in total. Pass `attempts`.

**`RetryExhaustedError` hides the real error** – the last failure is on its `cause` property.

**Tests are slow** – pass `baseDelayMs: 1` in tests, so the waits are close to zero.
DOCFILE_EOF
cat > 'package.json' <<'DOCFILE_EOF'
{
  "name": "tinyretry",
  "version": "4.0.0",
  "description": "Retry async functions with exponential backoff",
  "type": "module",
  "exports": { ".": { "import": "./src/index.js" } },
  "engines": { "node": ">=20" },
  "scripts": { "test": "node --test" },
  "license": "MIT"
}
DOCFILE_EOF
cat > 'src/backoff.js' <<'DOCFILE_EOF'
export const MAX_DELAY_MS = 10000

export function backoffDelay(attempt, { baseDelayMs, factor, jitter }, random = Math.random) {
  const raw = baseDelayMs * factor ** (attempt - 1)
  const capped = Math.min(raw, MAX_DELAY_MS)
  return jitter ? Math.round(capped * (0.5 + random() / 2)) : capped
}
DOCFILE_EOF
cat > 'src/retry.js' <<'DOCFILE_EOF'
import { RetryExhaustedError } from './errors.js'
import { backoffDelay } from './backoff.js'

const DEFAULTS = { attempts: 5, baseDelayMs: 200, factor: 2, jitter: false, retryOn: () => true }

const sleep = (ms, signal) => new Promise((resolve, reject) => {
  if (signal?.aborted) return reject(signal.reason)
  const t = setTimeout(resolve, ms)
  signal?.addEventListener('abort', () => { clearTimeout(t); reject(signal.reason) }, { once: true })
})

export async function withRetry(fn, options = {}) {
  const opts = { ...DEFAULTS, ...options }
  if (!Number.isInteger(opts.attempts) || opts.attempts < 1) throw new RangeError('attempts must be a positive integer')
  let lastError
  let tried = 0
  for (let attempt = 1; attempt <= opts.attempts; attempt++) {
    tried = attempt
    try {
      return await fn(attempt)
    } catch (err) {
      lastError = err
      if (attempt === opts.attempts || !opts.retryOn(err)) break
      await sleep(backoffDelay(attempt, opts), opts.signal)
    }
  }
  throw new RetryExhaustedError(tried, lastError)
}
DOCFILE_EOF
cat > 'test/retry.test.js' <<'DOCFILE_EOF'
import test from 'node:test'
import assert from 'node:assert/strict'
import { withRetry, RetryExhaustedError } from '../src/index.js'

test('returns the first success', async () => {
  let calls = 0
  const v = await withRetry(async () => { calls++; if (calls < 2) throw new Error('flaky'); return 'ok' }, { baseDelayMs: 1 })
  assert.equal(v, 'ok')
  assert.equal(calls, 2)
})

test('gives up after the default number of attempts', async () => {
  let calls = 0
  await assert.rejects(withRetry(async () => { calls++; throw new Error('down') }, { baseDelayMs: 1 }), RetryExhaustedError)
  assert.equal(calls, 5)
})
DOCFILE_EOF
git add -A
GIT_AUTHOR_DATE='2026-12-06T10:50:00+01:00' GIT_COMMITTER_DATE='2026-12-06T10:50:00+01:00' git -c commit.gpgsign=false commit -q -m 'feat!: rename initialDelay to baseDelayMs, cap waits at 10 s, jitter off by default'
