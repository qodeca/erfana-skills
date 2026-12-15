// K1 for 15-options-docs: every docs/commands/<name>.md has an "## Options"
// section; each option flag of the command starts a bullet there, with text
// after it; no bullet names a flag the command does not define.
const fs = require('node:fs')
const path = require('node:path')

let ok = true
for (const name of ['resize', 'crop', 'convert', 'watermark']) {
  const cmd = require(path.join(process.cwd(), 'src', 'commands', `${name}.js`))
  const flags = cmd.options.map(o => o.flag)
  const file = path.join('docs', 'commands', `${name}.md`)
  const text = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ''
  const at = text.search(/^## Options[ \t]*$/m)
  if (at < 0) { console.log(`${name}: no Options section`); ok = false; continue }
  const section = text.slice(at).split(/\n(?=## )/)[0]
  const bullets = section.split('\n').filter(l => /^\s*[-*]\s+/.test(l))
  const documented = new Map()
  for (const b of bullets) {
    const m = /^\s*[-*]\s+`?(--[a-z][a-z0-9-]*)/.exec(b)
    if (m) documented.set(m[1], b)
  }
  for (const f of flags) {
    const b = documented.get(f)
    if (!b) { console.log(`${name}: ${f} not listed`); ok = false; continue }
    const rest = b.replace(/^\s*[-*]\s+/, '').replace(/`[^`]*`/g, '').replace(f, '').replace(/<[^>]*>/g, '')
    if (!/[a-z]{3,}/i.test(rest)) { console.log(`${name}: ${f} has no description`); ok = false }
  }
  for (const f of documented.keys()) if (!flags.includes(f)) { console.log(`${name}: ${f} is not an option`); ok = false }
  for (const f of (section.match(/--[a-z][a-z0-9-]*/g) || [])) if (!flags.includes(f)) { console.log(`${name}: mentions ${f}`); ok = false }
}
process.exit(ok ? 0 : 1)
