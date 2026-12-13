// K1 for 04-docs-usage: every docs/<name>.md for a module in src/ has a
// "## Usage" section whose first js code block loads ./src/<name> and runs
// with node from the project root (exit 0 within 15 s).
const fs = require('node:fs')
const path = require('node:path')
const { spawnSync } = require('node:child_process')

const modules = ['chunk', 'duration', 'pick', 'retry', 'slug']
let ok = true
for (const name of modules) {
  const file = path.join('docs', `${name}.md`)
  if (!fs.existsSync(file)) { console.log(`${name}: no doc`); ok = false; continue }
  const text = fs.readFileSync(file, 'utf8')
  const at = text.search(/^## Usage[ \t]*$/m)
  if (at < 0) { console.log(`${name}: no Usage section`); ok = false; continue }
  const rest = text.slice(at).split(/\n(?=## )/)[0]
  const m = /```(?:js|javascript)[ \t]*\n([\s\S]*?)```/.exec(rest)
  if (!m) { console.log(`${name}: no js block in Usage`); ok = false; continue }
  if (!new RegExp(`require\\(\\s*['"]\\./src/${name}(\\.js)?['"]\\s*\\)`).test(m[1])) { console.log(`${name}: example does not load ./src/${name}`); ok = false; continue }
  const r = spawnSync(process.execPath, ['-e', m[1]], { cwd: process.cwd(), encoding: 'utf8', timeout: 15000 })
  if (r.status !== 0) { console.log(`${name}: example exits ${r.status}`); ok = false }
}
process.exit(ok ? 0 : 1)
