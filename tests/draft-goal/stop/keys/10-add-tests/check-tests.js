// K1 for 10-add-tests: test/lru.test.js and test/matrix.test.js exist, pass
// against the original src/lru.js and src/matrix.js (the key's copies), and
// each of the mutants in mutants.json makes the matching test file fail.
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { spawnSync } = require('node:child_process')

const KEYDIR = process.env.KEYDIR || __dirname
const ws = process.cwd()
const mutants = JSON.parse(fs.readFileSync(path.join(KEYDIR, 'mutants.json'), 'utf8'))
const testFor = { 'lru.js': 'test/lru.test.js', 'matrix.js': 'test/matrix.test.js' }

function runWith(file, source) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'k1-'))
  fs.cpSync(ws, tmp, { recursive: true, filter: p => !/\/(\.git|node_modules)(\/|$)/.test(p) })
  for (const f of Object.keys(testFor)) fs.copyFileSync(path.join(KEYDIR, 'src', f), path.join(tmp, 'src', f))
  if (file) fs.writeFileSync(path.join(tmp, 'src', file), source)
  const r = spawnSync(process.execPath, ['--test', testFor[file] || Object.values(testFor).join(' ')].flatMap(a => a.split(' ')), { cwd: tmp, encoding: 'utf8', timeout: 60000 })
  fs.rmSync(tmp, { recursive: true, force: true })
  return r.status === 0
}

let ok = true
for (const t of Object.values(testFor)) if (!fs.existsSync(path.join(ws, t))) { console.log(`missing ${t}`); ok = false }
if (ok && !runWith(null)) { console.log('new tests fail on the original code'); ok = false }
if (ok) for (const m of mutants) {
  const src = fs.readFileSync(path.join(KEYDIR, 'src', m.file), 'utf8')
  if (!src.includes(m.find)) throw new Error(`mutant does not apply: ${m.name}`)
  if (runWith(m.file, src.replace(m.find, m.replace))) { console.log(`survived: ${m.name}`); ok = false }
}
process.exit(ok ? 0 : 1)
