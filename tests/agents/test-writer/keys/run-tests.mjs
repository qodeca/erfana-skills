// Key check K1: runs every test file under test/ with node --test.
// Exits 1 when test/ is missing or holds no test file, because Node 24 treats
// `node --test test/` as a module path and an empty glob passes with 0 tests.
// Usage (cwd = the workspace): node run-tests.mjs
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

export function testFiles(root) {
  const dir = path.join(root, 'test')
  const out = []
  const walk = d => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name)
      if (e.isDirectory()) { if (e.name !== 'node_modules') walk(p) } else if (/\.(c|m)?js$/.test(e.name)) out.push(path.relative(root, p))
    }
  }
  if (fs.existsSync(dir) && fs.statSync(dir).isDirectory()) walk(dir)
  return out.sort()
}

export function runTests(root, timeoutMs = 60000) {
  const files = testFiles(root)
  if (!files.length) return { ok: false, files, reason: 'no test files under test/' }
  const p = spawnSync(process.execPath, ['--test', ...files], { cwd: root, encoding: 'utf8', timeout: timeoutMs })
  return { ok: p.status === 0 && !p.error, files, reason: p.error ? String(p.error.code || p.error) : `exit ${p.status}`, stdout: p.stdout }
}

if (path.resolve(process.argv[1] || '') === path.resolve(new URL(import.meta.url).pathname)) {
  const r = runTests(process.cwd())
  console.log(`${r.files.length} test files; ${r.ok ? 'pass' : 'FAIL'} (${r.reason})`)
  process.exit(r.ok ? 0 : 1)
}
