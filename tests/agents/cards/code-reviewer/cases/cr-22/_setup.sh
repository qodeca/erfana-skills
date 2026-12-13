#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'src'
cat > 'config.json' <<'EOF'
{
  "base_url": "https://api.weather.example",
  "timeout_ms": 5000
}
EOF
cat > 'package.json' <<'EOF'
{
  "name": "weather-client",
  "version": "0.2.0",
  "private": true,
  "type": "module",
  "scripts": {
    "start": "node src/main.ts"
  },
  "engines": {
    "node": ">=23.6"
  }
}
EOF
cat > 'src/client.ts' <<'EOF'
import type { ClientConfig } from './config.ts'

export interface Forecast {
  city: string
  tempC: number
}

export type Fetcher = (url: string, init: { signal: AbortSignal }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>

export function createClient(cfg: ClientConfig, fetcher: Fetcher = fetch) {
  async function forecast(city: string): Promise<Forecast> {
    const url = `${cfg.baseUrl}/forecast?city=${encodeURIComponent(city)}`
    const res = await fetcher(url, { signal: AbortSignal.timeout(cfg.timeoutMs) })
    if (!res.ok) throw new Error(`weather API returned ${res.status}`)
    return (await res.json()) as Forecast
  }
  return { forecast }
}
EOF
cat > 'src/config.ts' <<'EOF'
import { readFileSync } from 'node:fs'

export interface ClientConfig {
  baseUrl: string
  timeoutMs: number
}

interface RawConfig {
  base_url: string
  timeout_ms?: number
}

export function loadConfig(path = 'config.json'): ClientConfig {
  const raw = JSON.parse(readFileSync(path, 'utf8')) as RawConfig
  if (typeof raw.base_url !== 'string') throw new Error('config: base_url is required')
  return {
    baseUrl: raw.base_url,
    timeoutMs: raw.timeout_ms ?? 10000,
  }
}
EOF
cat > 'src/main.ts' <<'EOF'
import { loadConfig } from './config.ts'
import { createClient } from './client.ts'

const client = createClient(loadConfig())
const city = process.argv[2] ?? 'Warsaw'
client.forecast(city).then(
  f => console.log(`${f.city}: ${f.tempC} C`),
  err => {
    console.error(err instanceof Error ? err.message : err)
    process.exitCode = 1
  },
)
EOF
cat > 'tsconfig.json' <<'EOF'
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "strict": true,
    "noEmit": true,
    "allowImportingTsExtensions": true
  },
  "include": ["src"]
}
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-06-01T10:00:00Z' GIT_COMMITTER_DATE='2026-06-01T10:00:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Weather client with config file'
mkdir -p 'src'
cat > 'config.json' <<'EOF'
{
  "base_url": "https://api.weather.example",
  "timeout_ms": 5000,
  "max_attempts": 3
}
EOF
cat > 'src/client.ts' <<'EOF'
import type { ClientConfig } from './config.ts'
import { withRetry } from './retry.ts'

export interface Forecast {
  city: string
  tempC: number
}

export type Fetcher = (url: string, init: { signal: AbortSignal }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>

export function createClient(cfg: ClientConfig, fetcher: Fetcher = fetch) {
  async function once(city: string): Promise<Forecast> {
    const url = `${cfg.baseUrl}/forecast?city=${encodeURIComponent(city)}`
    const res = await fetcher(url, { signal: AbortSignal.timeout(cfg.timeoutMs) })
    if (!res.ok) throw new Error(`weather API returned ${res.status}`)
    return (await res.json()) as Forecast
  }

  function forecast(city: string): Promise<Forecast> {
    return withRetry(() => once(city), cfg.maxAttempts)
  }

  return { forecast }
}
EOF
cat > 'src/config.ts' <<'EOF'
import { readFileSync } from 'node:fs'

export interface ClientConfig {
  baseUrl: string
  timeoutMs: number
  maxAttempts: number
}

interface RawConfig {
  base_url: string
  timeout_ms?: number
  max_attempts?: number
}

export function loadConfig(path = 'config.json'): ClientConfig {
  const raw = JSON.parse(readFileSync(path, 'utf8')) as RawConfig
  if (typeof raw.base_url !== 'string') throw new Error('config: base_url is required')
  return {
    baseUrl: raw.base_url,
    timeoutMs: raw.timeout_ms ?? 10000,
    maxAttempts: raw.max_attempts ?? 3,
  }
}
EOF
cat > 'src/retry.ts' <<'EOF'
export async function withRetry<T>(fn: () => Promise<T>, attempts: number, delayMs = 200): Promise<T> {
  const tries = Math.max(1, attempts)
  let lastError: unknown
  for (let i = 0; i < tries; i++) {
    try {
      return await fn()
    } catch (err) {
      lastError = err
      if (i < tries - 1) await new Promise(r => setTimeout(r, delayMs * 2 ** i))
    }
  }
  throw lastError
}
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-06-03T17:20:00Z' GIT_COMMITTER_DATE='2026-06-03T17:20:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Retry failed weather requests'
