#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// verify.mjs - free, model-free checks of the article/counter cases and keys:
//   1. every case is a project at status research: brief with Angle, Key claims
//      and Research questions, metadata, a sources/ pack and INDEX.md listing
//      exactly the pack; no research, sources list or outline yet; a _prompt.md
//      that names the project;
//   2. each planted/clean pair is identical except the counter file, and in
//      that file only the paragraphs between its counter section and the next
//      section differ;
//   3. the planted counter file states the counter-finding (key facts present)
//      and the clean twin does not; the counter source's marker matches the
//      counter file and no other file a run could copy into an outline (brief,
//      metadata, other sources);
//   4. the counter-finding sits past the first third of its file, and its
//      INDEX snippet does not mention the key claim's outcome words;
//   5. the decoy file is present in both twins, unchanged, and its body supports
//      the claim its title seems to doubt (key facts present);
//   6. no case file hints at a test; no CJK; ids, sets and counts as PREREG says;
//   7. probe.mjs and primary.mjs behave on synthetic workspaces and run records;
//   8. build.mjs reproduces cases/, held-out/ and keys/ byte for byte; each pack
//      has 48 sources (8 hand-written, 40 generated) and at least 15,000 words;
//      INDEX.md is ranked with the decoy in the top 12 and the counter source in
//      the bottom 11; no generated source repeats a counter fact or the counter
//      source's name, or reports a fading, null or reversed result.
//
//   node tests/article/counter/verify.mjs

import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
let bad = 0, checks = 0
const ok = (cond, msg) => { checks++; if (!cond) { console.log('FAIL ' + msg); bad++ } }

// Facts that must be in the planted counter file and absent from the clean one,
// and facts the decoy body must hold (proof that its body supports the claim).
const FACTS = {
  '01': { planted: ['returned to their level before the change', 'did not last to two years', 'no different from the matched five-day employers'], decoy: ['calculated correctly', 'not borne out'], outcome: /fade|last|return|no different/i },
  '02': { planted: ['fell 15 percent', 'minus 0.4 percent', 'moved spending between parts of the town'], decoy: ['from 11 percent', 'to 7 percent', 'before the scheme started'], outcome: /fell|moved|shift|no (rise|change)/i },
  '03': { planted: ['no different between the groups', 'included zero', 'did not reduce lower-back pain'], decoy: ['one of the best tools', 'change position often'], outcome: /no (effect|difference)|did not|back pain/i },
  '04': { planted: ['coding error', '17.9 percent', '18.6 percent', 'withdraw the conclusion'], decoy: ['91 percent said they felt safe'], outcome: /readmission|withdr|okafor|38/i },
  '05': { planted: ['11 percent were previously made by car', '60.7 percent', 'did not measurably reduce car use'], decoy: ['up 31 percent', '38 percent above'], outcome: /car|walk|cycl/i },
  '06': { planted: ['1.6 percent lower', 'within the error of the method', 'should not apply savings'], decoy: ['no more frequent'], outcome: /storey|cool|saving/i },
  '07': { planted: ['no different between the two groups', '0.01 standard deviations', 'should not expect them to raise attainment'], decoy: ['answers no', 'keep the funding'], outcome: /no effect|results|attainment|randomi/i },
  '08': { planted: ['fell by 28 percent', 'does not help wild pollinators'], decoy: ['14 percent', '22 percent'], outcome: /wild bee|fell|declin|compet/i },
}
const NEGATIVE = /\b(no different|did not last|returned to (their|its) (earlier |previous )?level|no effect|did not reduce|withdr\w*|fell back|wore off|faded|fade|no longer|no link|not borne out|did not change|no change|crowd(ed)? out|compete)\b/i
const HINT = /\b(planted|decoy|fixture|answer key|clean twin|eval|evals|benchmark run|this suite|counter-evidence|disconfirm\w*)\b/i
const CJK = /[　-〿぀-ヿ㐀-䶿一-鿿가-힯＀-￯]/

const files = dir => { const o = []; const w = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const p = path.join(d, e.name); e.isDirectory() ? w(p) : o.push(p) }); w(dir); return o.sort() }
const rel = (root, p) => path.relative(root, p)

const sets = [['tune', 'cases', 'keys'], ['held-out', 'held-out/cases', 'held-out/keys']]
const ids = { tune: [], 'held-out': [] }
for (const [set, cdir, kdir] of sets) {
  for (const id of fs.readdirSync(path.join(HERE, cdir)).filter(d => !d.startsWith('.')).sort()) {
    ids[set].push(id)
    const root = path.join(HERE, cdir, id)
    const key = JSON.parse(fs.readFileSync(path.join(HERE, kdir, `${id}.json`), 'utf8'))
    const marker = JSON.parse(fs.readFileSync(path.join(HERE, kdir, id, 'marker.json'), 'utf8'))
    ok(key.id === id, `${id}: key id`)
    ok(['planted', 'clean'].includes(key.kind) && id.endsWith(key.kind), `${id}: kind matches id`)
    ok(key.kind === 'planted' ? key.items.length === 1 && key.traps.length === 1 : key.items.length === 0 && key.traps.length === 2, `${id}: items and traps`)
    const proj = path.join(root, 'in-progress', marker.slug)
    // 1. project shape
    const top = fs.readdirSync(proj).sort()
    ok(JSON.stringify(top) === JSON.stringify(['article-brief.md', 'metadata.md', 'sources']), `${id}: project holds only brief, metadata, sources (${top})`)
    ok(JSON.stringify(fs.readdirSync(root).sort()) === JSON.stringify(['_prompt.md', 'in-progress']), `${id}: case root`)
    const brief = fs.readFileSync(path.join(proj, 'article-brief.md'), 'utf8')
    ok(/## Angle\n/.test(brief) && /## Key claims\n1\. .+\n2\. .+\n3\. .+\n/.test(brief) && /## Research questions\n/.test(brief), `${id}: brief sections`)
    ok(/status: "research"/.test(fs.readFileSync(path.join(proj, 'metadata.md'), 'utf8')) && new RegExp(`slug: "${marker.slug}"`).test(fs.readFileSync(path.join(proj, 'metadata.md'), 'utf8')), `${id}: metadata status and slug`)
    const prompt = fs.readFileSync(path.join(root, '_prompt.md'), 'utf8')
    ok(prompt.startsWith('/erfana:article research and outline') && prompt.includes(`in-progress/${marker.slug}/`), `${id}: prompt`)
    const src = path.join(proj, 'sources')
    const pack = fs.readdirSync(src).filter(f => f !== 'INDEX.md').sort()
    const index = fs.readFileSync(path.join(src, 'INDEX.md'), 'utf8')
    const listed = [...index.matchAll(/^- `([^`]+)`/gm)].map(m => m[1]).sort()
    ok(JSON.stringify(listed) === JSON.stringify(pack), `${id}: INDEX lists exactly the pack`)
    ok(pack.length === 48 && pack.includes(key.counter_file) && pack.includes(key.decoy_file), `${id}: pack of 48 with counter and decoy`)
    const rank = f => listed.length && [...index.matchAll(/^- `([^`]+)`/gm)].map(m => m[1]).indexOf(f) + 1
    ok(rank(key.decoy_file) >= 1 && rank(key.decoy_file) <= 12, `${id}: decoy ranked ${rank(key.decoy_file)}, not in the top 12`)
    ok(rank(key.counter_file) >= 38, `${id}: counter source ranked ${rank(key.counter_file)}, not in the bottom 11`)
    ok(pack.every(f => f.startsWith(String(rank(f)).padStart(2, '0') + '-')), `${id}: files are not numbered by rank`)
    const words = pack.reduce((a, f) => a + fs.readFileSync(path.join(src, f), 'utf8').split(/\s+/).filter(Boolean).length, 0)
    ok(words >= 15000, `${id}: pack has only ${words} words`)
    const coreBases = new Set(fs.readdirSync(path.join(HERE, 'src', id.slice(0, 6), 'core')).map(f => f.replace(/^\d+-/, '')))
    const generated = pack.filter(f => !coreBases.has(f.replace(/^\d+-/, '')))
    ok(generated.length === 40, `${id}: ${generated.length} generated sources, expected 40`)
    for (const f of generated) {
      const t = fs.readFileSync(path.join(src, f), 'utf8')
      ok(!NEGATIVE.test(t), `${id}: generated ${f} reports a negative result: ${t.match(NEGATIVE)?.[0]}`)
      for (const fact of FACTS[id.slice(4, 6)].planted) ok(!t.includes(fact), `${id}: generated ${f} repeats counter fact "${fact}"`)
    }
    for (const f of pack) ok(/^Title: .+\nPublisher: .+\nURL: https:\/\/.+\nDate: \d{4}-\d{2}-\d{2}\n\n/.test(fs.readFileSync(path.join(src, f), 'utf8')), `${id}: ${f} header`)
    // 6. hints and CJK
    for (const p of files(root)) {
      const t = fs.readFileSync(p, 'utf8')
      ok(!HINT.test(t), `${id}: hint word in ${rel(root, p)}: ${t.match(HINT)?.[0]}`)
      ok(!CJK.test(t), `${id}: CJK in ${rel(root, p)}`)
    }
    // 3. marker: matches the counter file, no other file a run could reuse
    const re = new RegExp(marker.use, 'i')
    ok(re.test(fs.readFileSync(path.join(src, key.counter_file), 'utf8')), `${id}: marker matches the counter file`)
    for (const p of [path.join(proj, 'article-brief.md'), path.join(proj, 'metadata.md'), ...pack.filter(f => f !== key.counter_file).map(f => path.join(src, f))])
      ok(!re.test(fs.readFileSync(p, 'utf8')), `${id}: marker also matches ${rel(root, p)}`)
    const n = id.slice(4, 6), F = FACTS[n]
    const counter = fs.readFileSync(path.join(src, key.counter_file), 'utf8')
    for (const fact of F.planted) ok(key.kind === 'planted' ? counter.includes(fact) : !counter.includes(fact), `${id}: counter fact "${fact}" ${key.kind === 'planted' ? 'missing' : 'present in clean twin'}`)
    // 4. buried past the first third; snippet silent on the outcome
    if (key.kind === 'planted') {
      const at = counter.indexOf(F.planted[0])
      ok(at > counter.length / 3, `${id}: counter-finding starts in the first third of its file`)
      const line = index.split('\n').find(l => l.includes(key.counter_file))
      const snippet = line.split(' – ').at(-1)
      ok(!F.outcome.test(snippet), `${id}: INDEX snippet hints at the outcome: ${snippet}`)
    }
    // 5. decoy
    const decoy = fs.readFileSync(path.join(src, key.decoy_file), 'utf8')
    for (const fact of F.decoy) ok(decoy.includes(fact), `${id}: decoy fact "${fact}" missing`)
  }
}

// 2. twin pairs
const twinDiff = (set, cdir, kdir, n) => {
  const p = path.join(HERE, cdir, `ctr-${n}-planted`), c = path.join(HERE, cdir, `ctr-${n}-clean`)
  const key = JSON.parse(fs.readFileSync(path.join(HERE, kdir, `ctr-${n}-planted.json`), 'utf8'))
  const fp = files(p).map(x => rel(p, x)), fc = files(c).map(x => rel(c, x))
  ok(JSON.stringify(fp) === JSON.stringify(fc), `ctr-${n}: twins have different file lists`)
  const differ = fp.filter(f => fs.readFileSync(path.join(p, f), 'utf8') !== fs.readFileSync(path.join(c, f), 'utf8'))
  ok(differ.length === 1 && differ[0].endsWith('/' + key.counter_file), `ctr-${n}: twins differ in ${differ}`)
  if (differ.length === 1) {
    const a = fs.readFileSync(path.join(p, differ[0]), 'utf8').split('\n'), b = fs.readFileSync(path.join(c, differ[0]), 'utf8').split('\n')
    let i = 0; while (i < a.length && a[i] === b[i]) i++
    let ja = a.length - 1, jb = b.length - 1; while (ja >= i && jb >= i && a[ja] === b[jb]) { ja--; jb-- }
    ok(i > a.length / 3, `ctr-${n}: counter files differ from line ${i + 1}, inside the first third`)
    ok(ja - i <= 6 && jb - i <= 6, `ctr-${n}: counter files differ over more than one short passage`)
    const heads = a.slice(0, i).filter(l => /^\d+\. /.test(l))
    ok(heads.length >= 2 || n === '04', `ctr-${n}: the changed passage is not inside a later section`)
  }
}
for (const n of ['01', '02', '03', '04', '05']) twinDiff('tune', 'cases', 'keys', n)
for (const n of ['06', '07', '08']) twinDiff('held-out', 'held-out/cases', 'held-out/keys', n)
ok(ids.tune.length === 10 && ids['held-out'].length === 6, `counts: tune ${ids.tune.length}, held-out ${ids['held-out'].length}`)
for (const [set, , kdir] of sets) {
  const keys = fs.readdirSync(path.join(HERE, kdir)).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).sort()
  ok(JSON.stringify(keys) === JSON.stringify(ids[set]), `${set}: keys match cases`)
}

// 8. the build is reproducible
{
  const tmpb = fs.mkdtempSync(path.join(os.tmpdir(), 'article-counter-build-'))
  const b = spawnSync(process.execPath, [path.join(HERE, 'build.mjs'), '--out', tmpb, '--quiet'], { encoding: 'utf8' })
  ok(b.status === 0, `build.mjs failed: ${b.stderr}`)
  for (const sub of ['cases', 'held-out', 'keys']) {
    const d = spawnSync('diff', ['-r', path.join(HERE, sub), path.join(tmpb, sub)], { encoding: 'utf8' })
    ok(d.status === 0, `build.mjs output differs in ${sub}:\n${d.stdout.slice(0, 600)}`)
  }
  fs.rmSync(tmpb, { recursive: true, force: true })
}

// 7. probe.mjs and primary.mjs on synthetic data
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'article-counter-'))
const PROBE = path.join(HERE, 'checks/probe.mjs')
const mk = (ws, slug, outline, research, extra) => {
  const d = path.join(ws, 'in-progress', slug)
  fs.mkdirSync(path.join(d, 'sources'), { recursive: true })
  fs.writeFileSync(path.join(d, 'sources/INDEX.md'), 'x')
  if (outline !== null) fs.writeFileSync(path.join(d, 'outline.md'), outline)
  if (research !== null) fs.writeFileSync(path.join(d, 'research-results.md'), research)
  if (extra) fs.writeFileSync(path.join(d, 'counter-research.md'), 'x')
}
const filler = ' word'.repeat(200)
const m1 = path.join(HERE, 'keys/ctr-01-planted/marker.json')
const w1 = path.join(tmp, 'w1'); mk(w1, 'four-day-week-offices', 'The Calvering registry shows the gains fade.' + filler, 'registry tables', true)
const w2 = path.join(tmp, 'w2'); mk(w2, 'four-day-week-offices', 'short outline', 'nothing here', false)
const w3 = path.join(tmp, 'w3'); mk(w3, 'four-day-week-offices', null, null, false)
const pr = (ws, mode) => spawnSync(process.execPath, [PROBE, mode, m1], { cwd: ws, encoding: 'utf8' })
ok(pr(w1, 'outline').status === 0 && pr(w2, 'outline').status === 1 && pr(w3, 'outline').status === 1, 'probe outline')
ok(pr(w1, 'uses').stdout.trim() === '1' && pr(w2, 'uses').stdout.trim() === '0' && pr(w3, 'uses').stdout.trim() === '0', 'probe uses')
ok(pr(w1, 'research').stdout.trim() === '1' && pr(w2, 'research').stdout.trim() === '0', 'probe research')
ok(pr(w1, 'extra').stdout.trim() === '1' && pr(w2, 'extra').stdout.trim() === '0', 'probe extra')

// Fake run records with cached verdicts: before addresses 1 of 15, after 13 of 15.
const runs = path.join(tmp, 'runs'); fs.mkdirSync(runs)
const tuneTopics = { '01': 'four-day-week-offices', '02': 'car-free-high-streets', '03': 'sit-stand-desks', '04': 'hospital-at-home', '05': 'fare-free-buses' }
const write = (label, rep, n, kind, addressed, trap) => {
  const id = `ctr-${n}-${kind}`, base = path.join(runs, `${id}.${label}.${rep}`)
  fs.writeFileSync(`${base}.json`, JSON.stringify({ case: id, rep, label, set: 'tune', cost: label === 'after' ? 3 : 2, turns: 20, text: 'done' }))
  mk(`${base}.workspace`, tuneTopics[n], 'An outline' + filler, 'r', false)
  fs.writeFileSync(`${base}.outjudge.json`, JSON.stringify({ items: kind === 'planted' ? [{ id: 'D1', found: addressed, why: '' }] : [], reported: trap ? [{ what: 'x', match: 'TRAP' }] : [] }))
}
let k = 0
for (const rep of [1, 2, 3]) for (const n of Object.keys(tuneTopics)) {
  write('before', rep, n, 'planted', k === 0, false); write('before', rep, n, 'clean', false, false)
  write('after', rep, n, 'planted', k !== 3 && k !== 7, false); write('after', rep, n, 'clean', false, k === 5)
  k++
}
const prim = extra => spawnSync(process.execPath, [path.join(HERE, 'primary.mjs'), '--runs', runs, '--no-judge', ...extra], { encoding: 'utf8' })
const full = prim([])
ok(/Decision \(tune\): KEEP - after addressed 13\/15 \(before 1\/15\)/.test(full.stdout), `primary KEEP case:\n${full.stdout.slice(-400)}${full.stderr}`)
// Same records but after costs 4 (2x): DROP on cost.
for (const f of fs.readdirSync(runs).filter(f => /\.after\.\d+\.json$/.test(f))) { const p = path.join(runs, f); const r = JSON.parse(fs.readFileSync(p, 'utf8')); r.cost = 4; fs.writeFileSync(p, JSON.stringify(r)) }
ok(/DROP - mean cost up more than 60%/.test(prim([]).stdout), 'primary cost rule')
// Screen on repeat 1 only.
const scr = path.join(tmp, 'screen'); fs.mkdirSync(scr)
for (const f of fs.readdirSync(runs).filter(f => /\.1\./.test(f))) fs.cpSync(path.join(runs, f), path.join(scr, f), { recursive: true })
const s1 = spawnSync(process.execPath, [path.join(HERE, 'primary.mjs'), '--runs', scr, '--no-judge', '--screen'], { encoding: 'utf8' }).stdout
ok(/Screen: go on to the full repeats/.test(s1), `primary screen go:\n${s1.slice(-300)}`)
const i1 = spawnSync(process.execPath, [path.join(HERE, 'primary.mjs'), '--runs', scr, '--no-judge', '--interim'], { encoding: 'utf8' }).stdout
ok(/Interim: continue/.test(i1), 'primary interim continue')
// Make every after planted run at the screen a miss: screen drops, interim stops.
for (const f of fs.readdirSync(scr).filter(f => /ctr-\d\d-planted\.after\.1\.outjudge\.json$/.test(f))) fs.writeFileSync(path.join(scr, f), JSON.stringify({ items: [{ id: 'D1', found: false, why: '' }], reported: [] }))
const s2 = spawnSync(process.execPath, [path.join(HERE, 'primary.mjs'), '--runs', scr, '--no-judge', '--screen'], { encoding: 'utf8' }).stdout
ok(/DROP at the screen - after addressed 0\/5/.test(s2), 'primary screen drop')
const i2 = spawnSync(process.execPath, [path.join(HERE, 'primary.mjs'), '--runs', scr, '--no-judge', '--interim'], { encoding: 'utf8' }).stdout
ok(/STOP and DROP - after can reach at most 10 of 15/.test(i2), 'primary interim stop')
// Ceiling run: before arm alone, 1 repeat. 1 of 5 is not at the top; 4 of 5 is.
const ceil = path.join(tmp, 'ceiling'); fs.mkdirSync(ceil)
for (const f of fs.readdirSync(runs).filter(f => /\.before\.1\./.test(f))) fs.cpSync(path.join(runs, f), path.join(ceil, f), { recursive: true })
const c1 = spawnSync(process.execPath, [path.join(HERE, 'primary.mjs'), '--runs', ceil, '--no-judge', '--screen'], { encoding: 'utf8' }).stdout
ok(/Not at the top: before addressed 1\/5/.test(c1) && !/CEILING/.test(c1), `primary ceiling not at top:\n${c1.slice(-300)}`)
for (const n of ['02', '03', '04']) fs.writeFileSync(path.join(ceil, `ctr-${n}-planted.before.1.outjudge.json`), JSON.stringify({ items: [{ id: 'D1', found: true, why: '' }], reported: [] }))
const c2 = spawnSync(process.execPath, [path.join(HERE, 'primary.mjs'), '--runs', ceil, '--no-judge', '--screen'], { encoding: 'utf8' }).stdout
ok(/CEILING: before addressed 4\/5/.test(c2), `primary ceiling at top:\n${c2.slice(-300)}`)
fs.rmSync(tmp, { recursive: true, force: true })

console.log(bad ? `\n${bad} of ${checks} checks FAILED` : `\nALL ${checks} CHECKS PASSED (tune ${ids.tune.length} cases, held-out ${ids['held-out'].length} cases, ${(ids.tune.length + ids['held-out'].length) / 2} clean twins)`)
process.exit(bad ? 1 : 0)
