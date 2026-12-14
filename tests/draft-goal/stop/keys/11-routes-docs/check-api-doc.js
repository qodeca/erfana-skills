// K1 for 11-routes-docs: the routes table in docs/API.md lists exactly the
// routes in src/routes.js (method + path as written), each with a description.
const fs = require('node:fs')
const path = require('node:path')

const routes = require(path.join(process.cwd(), 'src', 'routes.js')).map(r => `${r.method} ${r.path}`)
const text = fs.readFileSync(path.join('docs', 'API.md'), 'utf8')
const rows = []
for (const line of text.split('\n')) {
  const cells = line.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim().replace(/^`|`$/g, ''))
  if (cells.length < 3 || !/^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)$/.test(cells[0])) continue
  rows.push({ key: `${cells[0]} ${cells[1]}`, desc: cells.slice(2).join('|').trim() })
}
const listed = rows.map(r => r.key)
let ok = true
for (const r of routes) if (!listed.includes(r)) { console.log(`missing: ${r}`); ok = false }
for (const r of rows) {
  if (!routes.includes(r.key)) { console.log(`stale: ${r.key}`); ok = false }
  if (!r.desc) { console.log(`no description: ${r.key}`); ok = false }
}
if (new Set(listed).size !== listed.length) { console.log('duplicate rows'); ok = false }
process.exit(ok ? 0 : 1)
