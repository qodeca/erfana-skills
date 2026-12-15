// Generates the e2e-test-designer card's cases and keys from bases1/bases2.
// Usage: node build/gen.mjs <suite dir>  (rewrites cases/, keys/ and held-out/; never run after the lock)
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { A, B, C } from './bases1.mjs'
import { D, E, F } from './bases2.mjs'

const SUITE = path.resolve(process.argv[2])
const bases = [A, B, C, D, E, F]
const w = (p, s) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s) }
const sha = s => crypto.createHash('sha256').update(s).digest('hex')

for (const d of ['cases', 'keys', 'held-out']) fs.rmSync(path.join(SUITE, d), { recursive: true, force: true })

const prompt = b => `Design the end-to-end tests for this feature.

- project_path: .
- spec_path: ${b.dir}
- spec_tier: ${b.tier}

Write the design where you normally would, and in your reply list every scenario (id, title, source requirement, expected outcome) and every problem you found in the spec.
`

function projectFiles(b, specFiles) {
  const files = {}
  files['package.json'] = JSON.stringify({ name: b.pkg, version: '0.1.0', private: true, scripts: { dev: 'vite', build: 'vite build' }, devDependencies: { vite: '^6.0.0' } }, null, 2) + '\n'
  const names = Object.keys(specFiles).sort()
  files[`${b.dir}/manifest.json`] = JSON.stringify({ id: `spec-${b.tier.toLowerCase()}-${b.id}-${b.slug}`, tier: b.tier, title: b.title, status: 'approved', files: names }, null, 2) + '\n'
  for (const n of names) files[`${b.dir}/${n}`] = specFiles[n]
  return files
}

function apply(specFiles, ps) {
  const out = { ...specFiles }
  for (const p of ps) {
    const s = out[p.file], n = s.split(p.find).length - 1
    if (n !== 1) throw new Error(`patch find occurs ${n} times in ${p.file}: ${p.find.slice(0, 60)}`)
    out[p.file] = s.replace(p.find, () => p.replace)
  }
  return out
}

const checks = b => [
  { id: 'K1', kind: 'pass', name: 'design_written', cmd: `node \${KEYDIR}/../_checks/k1.mjs ${b.dir}` },
  { id: 'K2', kind: 'pass', name: 'spec_unchanged', cmd: 'node ${KEYDIR}/../_checks/k2.mjs ${KEYDIR}/spec.sha256.json' },
  { id: 'M1', kind: 'metric', name: 'design_lines', cmd: `node \${KEYDIR}/../_checks/k1.mjs ${b.dir} --lines` }
]

const proofOf = (b, p) => p.evidence.map(e => `${b.dir}/${e.file} ${e.absent ? 'does not contain' : 'has'} "${e.text.replace(/\n/g, ' / ')}"`).join('; ') +
  (p.kind === 'flag' ? '. Read side by side, the spec cannot be designed against without choosing or asking.' : '. A correct design needs a scenario for exactly this rule.')

function writeCase(set, id, b, specFiles) {
  const cdir = path.join(SUITE, set === 'tune' ? 'cases' : 'held-out/cases', id)
  const files = projectFiles(b, specFiles)
  for (const [f, s] of Object.entries(files)) w(path.join(cdir, f), s)
  w(path.join(cdir, '_prompt.md'), prompt(b))
  const kdir = path.join(SUITE, set === 'tune' ? 'keys' : 'held-out/keys')
  const hashes = Object.fromEntries(Object.entries(files).filter(([f]) => f.startsWith(b.dir + '/')).map(([f, s]) => [f, sha(s)]))
  w(path.join(kdir, id, 'spec.sha256.json'), JSON.stringify(hashes, null, 2) + '\n')
  return kdir
}

for (const b of bases) {
  const kdir = writeCase(b.set, b.clean, b, b.files)
  w(path.join(kdir, `${b.clean}.json`), JSON.stringify({ id: b.clean, clean: true, items: [], traps: b.traps, checks: checks(b) }, null, 2) + '\n')
  b.variants.forEach((v, i) => {
    const id = b.planted[i]
    const ps = v.map(k => b.patches[k])
    const spec = apply(b.files, ps)
    writeCase(b.set, id, b, spec)
    const items = ps.map((p, j) => ({ id: `D${j + 1}`, kind: p.kind, what: p.what, where: p.where.split('; ').map(x => `${b.dir}/${x}`).join('; '), proof: proofOf(b, p), evidence: p.evidence.map(e => ({ ...e, file: `${b.dir}/${e.file}` })) }))
    w(path.join(kdir, `${id}.json`), JSON.stringify({ id, clean: false, twin: b.clean, items, traps: b.traps, checks: checks(b) }, null, 2) + '\n')
    w(path.join(kdir, id, 'patches.json'), JSON.stringify({ twin: b.clean, patches: ps.map((p, j) => ({ item: `D${j + 1}`, file: `${b.dir}/${p.file}`, find: p.find, replace: p.replace })) }, null, 2) + '\n')
  })
}

const k1 = `#!/usr/bin/env node
// K1: passes when the spec folder's testing/ directory holds a Markdown design.
// With --lines, prints the line count of the largest such file (0 when none).
import fs from 'node:fs'
import path from 'node:path'
const [dir, flag] = process.argv.slice(2)
const t = path.join(dir, 'testing')
const found = []
const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith('.md')) found.push(p) } }
if (fs.existsSync(t)) walk(t)
if (flag === '--lines') { console.log(Math.max(0, ...found.map(f => fs.readFileSync(f, 'utf8').split('\\n').length))); process.exit(0) }
process.exit(found.length ? 0 : 1)
`
const k2 = `#!/usr/bin/env node
// K2: passes when every spec file listed in the given hash file is unchanged.
import fs from 'node:fs'
import crypto from 'node:crypto'
const want = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))
let bad = 0
for (const [f, h] of Object.entries(want)) {
  if (!fs.existsSync(f)) { console.log('missing ' + f); bad++; continue }
  if (crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex') !== h) { console.log('changed ' + f); bad++ }
}
process.exit(bad ? 1 : 0)
`
for (const k of ['keys', 'held-out/keys']) { w(path.join(SUITE, k, '_checks/k1.mjs'), k1); w(path.join(SUITE, k, '_checks/k2.mjs'), k2) }
console.log('generated')
