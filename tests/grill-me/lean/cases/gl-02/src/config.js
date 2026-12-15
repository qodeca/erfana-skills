import fs from 'node:fs'
import path from 'node:path'

const DEFAULTS = { timeoutMs: 5000, retries: 2, userAgent: 'fetchkit' }

// Reads .fetchkitrc.json from the current working directory, if present.
export function loadConfig(cwd = process.cwd()) {
  const file = path.join(cwd, '.fetchkitrc.json')
  const user = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}
  return { ...DEFAULTS, ...user }
}
