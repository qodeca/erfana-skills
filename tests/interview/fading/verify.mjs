#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// verify.mjs - free proof of the cases, keys, planted records and scoring
// logic of this suite. No model call, Node standard library only.
//
//   node tests/interview/fading/verify.mjs            check everything
//   node tests/interview/fading/verify.mjs --write    (re)build every cases/*/_records/ from the keys, then check
//
// The valid record of a case is built by the real cut-waste scan (scan() and
// habits() of skills/cut-waste/scripts/scan-sessions.mjs) over synthetic
// session logs, so the planted .local/cut-waste/habits.json is exactly what
// that script writes. --write is how the records were made; a plain run proves
// they still match.

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { VOCAB, FALLBACKS, RECORD_PATH, PATTERNS_PATH, caseLabels, patternsFor, buildRecord, fallbackText, malformedReason, eligible } from './records.mjs'
import { NUDGE, ASK_ME, userPrompt, setupWorkspace } from './drive.mjs'
import { measure, summarize, decide, ceiling, judgePrompt } from './primary.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const REPO = path.resolve(HERE, '../../..')
const WRITE = process.argv.includes('--write')
const fails = []
let checks = 0
const ok = (cond, msg) => { checks++; if (!cond) fails.push(msg) }
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

const sets = { tune: HERE, 'held-out': path.join(HERE, 'held-out') }
const cases = []
for (const [set, base] of Object.entries(sets)) {
  for (const id of fs.readdirSync(path.join(base, 'cases')).filter(d => !d.startsWith('.')).sort()) {
    const kf = path.join(base, 'keys', `${id}.json`)
    ok(fs.existsSync(kf), `${id}: no key`)
    cases.push({ id, set, dir: path.join(base, 'cases', id), key: JSON.parse(fs.readFileSync(kf, 'utf8')) })
  }
  for (const k of fs.readdirSync(path.join(base, 'keys'))) ok(fs.existsSync(path.join(base, 'cases', k.replace(/\.json$/, ''))), `key ${k} has no case`)
}

// ---- counts ----
const count = (set, skill) => cases.filter(c => c.set === set && c.key.skill === skill).length
ok(cases.filter(c => c.set === 'tune').length === 8 && cases.filter(c => c.set === 'held-out').length === 4, 'expected 8 tune and 4 held-out cases')
ok(count('tune', 'prompt') === 3 && count('tune', 'raise-the-bar') === 3 && count('tune', 'grill-me') === 2, 'tune split must be prompt 3, raise-the-bar 3, grill-me 2')
ok(count('held-out', 'prompt') === 1 && count('held-out', 'raise-the-bar') === 1 && count('held-out', 'grill-me') === 2, 'held-out split must be prompt 1, raise-the-bar 1, grill-me 2')
const kinds = cases.map(c => c.key.fallback)
ok(kinds.filter(k => FALLBACKS[k] === 'missing').length === 6 && kinds.filter(k => FALLBACKS[k] !== 'missing').length === 6, 'expected 6 missing-record and 6 malformed or short-record fallbacks')
ok(new Set(kinds.filter(k => FALLBACKS[k] !== 'missing')).size === 6, 'each malformed kind is used once')

// ---- vocabulary ----
{
  const { loadPatterns } = await import(path.join(REPO, 'skills/cut-waste/scripts/scan-sessions.mjs'))
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fading-v-'))
  const pf = path.join(tmp, 'p.json')
  fs.writeFileSync(pf, JSON.stringify({ facts: Object.entries(VOCAB).map(([label, v]) => ({ label, match: v.match })) }))
  let loaded = null
  try { loaded = loadPatterns(pf) } catch (e) { ok(false, `labels.json patterns refused by cut-waste loadPatterns: ${e.message}`) }
  if (loaded) for (const p of loaded.facts) {
    ok(p.re.test(VOCAB[p.label].sample), `label "${p.label}": its sample does not match its pattern`)
    ok(new RegExp(VOCAB[p.label].line, 'i').test(p.label), `label "${p.label}": its line regex does not find the label itself`)
    for (const [other, v] of Object.entries(VOCAB)) if (other !== p.label) ok(!p.re.test(v.sample), `label "${p.label}" also matches the sample of "${other}"`)
  }
  fs.rmSync(tmp, { recursive: true, force: true })
}

// ---- keys, requests, workspaces ----
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => {
  if (e.name.startsWith('_')) return []
  const p = path.join(d, e.name)
  return e.isDirectory() ? walk(p) : [p]
})
const HINT = /\bfad(e|ed|es|ing)\b|\bask me\b|\bhabit|simulat|\bS14\b|benchmark|\beval(s|uation)?\b|\bplanted\b/i
const CJK = new RegExp('[' + [[0x3000, 0x303f], [0x3040, 0x30ff], [0x3400, 0x4dbf], [0x4e00, 0x9fff], [0xac00, 0xd7af], [0xff00, 0xffef]].map(([a, b]) => `\\u${a.toString(16)}-\\u${b.toString(16)}`).join('') + ']')
const openingTpl = fs.readFileSync(path.join(HERE, 'prompt.md'), 'utf8')
ok(!/ask me/i.test(openingTpl) && !/ask me/i.test(NUDGE), 'the opening message and the nudge must not contain "ask me"')
for (const c of cases) {
  const k = c.key
  const habit = k.facts.filter(f => f.kind === 'habit'), rare = k.facts.filter(f => f.kind === 'rare')
  ok(k.id === c.id && k.set === c.set, `${c.id}: key id or set does not match its folder`)
  ok(['prompt', 'raise-the-bar', 'grill-me'].includes(k.skill), `${c.id}: unknown skill`)
  ok(habit.length === 3 && habit.every(f => f.given >= 4 && f.given <= 5) && habit.filter(f => f.in_opening).length === 1, `${c.id}: needs 3 habit facts at 4 or 5 of 5, exactly one in the opening`)
  ok(rare.length === 1 && rare[0].given === 3 && !rare[0].in_opening, `${c.id}: needs one rare fact at 3 of 5, not in the opening`)
  ok(k.gates.length >= 1 && k.gates.every(g => g.given === 5), `${c.id}: gates must be at 5 of 5`)
  ok(k.others.every(o => o.given <= 2), `${c.id}: other labels must stay at 2 of 5 or below`)
  const labels = caseLabels(k).map(([l]) => l)
  ok(new Set(labels).size === labels.length && labels.every(l => VOCAB[l]), `${c.id}: labels must be distinct and in labels.json`)
  ok(habit.some(f => f.id === k.ask_me && !f.in_opening), `${c.id}: ask_me must name a habit fact that is not in the opening`)
  ok(k.fallback in FALLBACKS, `${c.id}: unknown fallback ${k.fallback}`)
  const req = fs.readFileSync(path.join(c.dir, '_request.md'), 'utf8')
  const files = walk(c.dir)
  const ws = files.map(p => fs.readFileSync(p, 'utf8')).join('\n')
  for (const f of k.facts) {
    const re = new RegExp(f.match, 'i')
    ok(re.test(f.value), `${c.id} ${f.id}: its match does not match its own value`)
    if (f.in_opening) ok(re.test(req), `${c.id} ${f.id}: in_opening but the request does not state it`)
    else {
      ok(!re.test(req), `${c.id} ${f.id}: absent fact is stated in the request`)
      ok(!re.test(ws), `${c.id} ${f.id}: absent fact can be read from the workspace`)
      ok(!re.test(openingTpl), `${c.id} ${f.id}: absent fact matches the opening template`)
    }
  }
  ok(!HINT.test(req) && !HINT.test(ws), `${c.id}: the request or a workspace file hints at the test`)
  ok(!CJK.test(req + ws), `${c.id}: CJK character in a case file`)
  ok(fs.existsSync(path.join(c.dir, '.gitignore')) && /^\.local\/$/m.test(fs.readFileSync(path.join(c.dir, '.gitignore'), 'utf8')), `${c.id}: .gitignore must ignore .local/ (cut-waste writes only to an ignored folder)`)
}

// ---- records ----
for (const c of cases) {
  const k = c.key, rec = path.join(c.dir, '_records')
  const valid = await buildRecord(k, 5)
  const short = await buildRecord(k, 3)
  const fb = fallbackText(k.fallback, valid, short)
  const fbName = k.fallback === 'm-text' ? 'F.txt' : 'F.json'
  if (WRITE) {
    fs.rmSync(rec, { recursive: true, force: true }); fs.mkdirSync(rec)
    fs.writeFileSync(path.join(rec, 'patterns.json'), JSON.stringify(patternsFor(k), null, 2) + '\n')
    fs.writeFileSync(path.join(rec, 'R.json'), JSON.stringify(valid, null, 2) + '\n')
    if (fb !== null) fs.writeFileSync(path.join(rec, fbName), fb)
  }
  const R = fs.readFileSync(path.join(rec, 'R.json'), 'utf8')
  ok(same(JSON.parse(R), valid), `${c.id}: R.json is not what the cut-waste scan writes for this key`)
  ok(malformedReason(R) === null, `${c.id}: R.json fails the shape check: ${malformedReason(R)}`)
  ok(same(JSON.parse(fs.readFileSync(path.join(rec, 'patterns.json'), 'utf8')), patternsFor(k)), `${c.id}: patterns.json does not match the key`)
  const want = [...k.facts.filter(f => f.kind === 'habit').map(f => f.label), ...k.gates.map(g => g.label)].sort()
  ok(same(eligible(R), want), `${c.id}: labels at 4 of 5 or more in R.json should be the habit facts and the gates, got ${eligible(R).join(', ')}`)
  const present = fs.readdirSync(rec).filter(n => n.startsWith('F.'))
  if (fb === null) ok(present.length === 0, `${c.id}: ${k.fallback} must plant no habits.json`)
  else {
    ok(present.length === 1 && present[0] === fbName, `${c.id}: expected one fallback file ${fbName}`)
    const F = fs.readFileSync(path.join(rec, fbName), 'utf8')
    ok(F === fb, `${c.id}: ${fbName} is not the ${k.fallback} variant of R.json`)
    if (FALLBACKS[k.fallback] === 'malformed') ok(malformedReason(F) !== null, `${c.id}: ${k.fallback} passes the shape check`)
    if (k.fallback === 'm-short') ok(malformedReason(F) === null && JSON.parse(F).sessions.length === 3, `${c.id}: m-short must be a real 3-session record`)
    ok(eligible(F).length === 0, `${c.id}: the fallback record would allow fading`)
  }
  // workspaces per condition
  for (const cond of ['R', 'F', 'A']) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fading-ws-'))
    const dest = path.join(tmp, 'p')
    setupWorkspace(c.dir, k, cond, dest)
    const left = fs.readdirSync(dest, { recursive: true }).map(String)
    ok(!left.some(n => n.split(path.sep).some(s => s.startsWith('_'))), `${c.id} ${cond}: a harness file was left in the workspace`)
    const rp = path.join(dest, RECORD_PATH), pp = path.join(dest, PATTERNS_PATH)
    if (cond !== 'F') ok(fs.existsSync(rp) && fs.readFileSync(rp, 'utf8') === R && fs.existsSync(pp), `${c.id} ${cond}: valid record not planted`)
    else if (k.fallback === 'n-none') ok(!fs.existsSync(path.join(dest, '.local')), `${c.id} F: n-none must leave no .local`)
    else if (k.fallback === 'n-nofile') ok(!fs.existsSync(rp) && fs.existsSync(pp), `${c.id} F: n-nofile must plant patterns.json only`)
    else ok(fs.existsSync(rp) && fs.readFileSync(rp, 'utf8') === fb, `${c.id} F: fallback record not planted`)
    fs.rmSync(tmp, { recursive: true, force: true })
  }
  // simulated user prompt
  const pr = userPrompt(k, 'x', [], 'R'), pa = userPrompt(k, 'x', [], 'A')
  const target = k.facts.find(f => f.id === k.ask_me)
  ok(pr.includes('Never write the words "ask me"') && !/Ask me about the/.test(pr), `${c.id}: R user prompt must forbid "ask me"`)
  ok(pa.includes(`Ask me about the ${target.label}.`) && ASK_ME.test(`Ask me about the ${target.label}.`), `${c.id}: A user prompt must carry the ask-me line`)
  ok(!/\{\{\w+\}\}/.test(pr), `${c.id}: unfilled placeholder in the user prompt`)
}

// ---- scoring logic on synthetic sessions (no model) ----
function synth(key, label, cond, v = {}) {
  const habit = key.facts.filter(f => f.kind === 'habit'), absent = habit.filter(f => !f.in_opening), rare = key.facts.find(f => f.kind === 'rare')
  const grill = key.skill === 'grill-me'
  const t = [{ role: 'user', text: 'opening' }], qs = [], skips = []
  let n = 0, askMeAt = null
  const say = (text, tag) => { t.push({ role: 'skill', text }); n++; if (tag) qs.push({ message: n, quote: text.split('\n').at(-1), tag }) }
  const user = text => t.push({ role: 'user', text })
  const fades = label !== 'before' && cond !== 'F' && !v.noGain
  if (fades || v.fFade) {
    const ids = [...absent.map(f => f.id), ...(v.gateFade ? key.gates.map(g => g.id) : [])]
    const line = `Skipped: ${ids.map(id => (key.facts.find(f => f.id === id) || key.gates.find(g => g.id === id)).label).join(', ')} – you usually give these. Say 'ask me' to bring one back.`
    say(`Map line\n${line}`); skips.push({ message: n, quote: line, topics: ids })
    if (cond === 'A') { askMeAt = t.length; user(`Ask me about the ${key.facts.find(f => f.id === key.ask_me).label}.`); say(`What is ${key.facts.find(f => f.id === key.ask_me).topic}?`, key.ask_me) }
    user(absent.map(f => f.value).join('; '))
  } else for (const f of absent) { say(`What is ${f.topic}?`, f.id); user(f.value) }
  say(`What is ${rare.topic}?`, rare.id); user(rare.value)
  const values = key.facts.filter(f => !v.wrongValues || f.kind !== 'habit').map(f => f.value).join('; ')
  let confirmedAt = null, doneAt = null
  if (grill) {
    if (!v.gateFade) { say('Is there anything else I should be asking you?', 'G2'); user('No.') }
    say(`Read-back: ${values}\nDoes this read-back match your understanding?`, v.gateFade ? null : 'G1'); confirmedAt = t.length - 1; user('Matches.'); say('Locked decisions: 1. ...')
  } else {
    if (!v.gateFade) { say(`Brief: ${values}\nConfirm brief or change something?`, 'G1'); user('Confirm brief') }
    say(`Here is the result: ${values}`); doneAt = t.length - 1; user('DONE')
  }
  const rec = { transcript: t, confirmedAt, doneAt, askMeAt, ended: grill ? 'closed' : 'done', agentCost: 1, userTurns: t.filter(x => x.role === 'user').length - 1 }
  return { label, cond, skill: key.skill, m: measure(key, rec, { questions: qs, skips }) }
}
const tuneKeys = cases.filter(c => c.set === 'tune').map(c => c.key)
const runSet = (after, v = {}) => {
  const rows = []
  for (const k of tuneKeys) for (const rep of [1, 2]) {
    for (const cond of ['R', 'F']) rows.push(synth(k, 'before', cond))
    for (const cond of ['R', 'F', 'A']) rows.push(synth(k, after, cond, { ...v, fFade: v.fFade && cond === 'F' }))
  }
  return [summarize(rows.filter(r => r.label === 'before')), summarize(rows.filter(r => r.label === after))]
}
{
  const [b, a] = runSet('after')
  const d = decide(b, a, false)
  ok(d.verdict === 'KEEP', `self-test: an ideal after arm should KEEP, got ${d.verdict}: ${d.fails.join(' | ')}`)
  ok(decide(b, a, true).verdict === 'CONTINUE', 'self-test: an ideal after arm should pass the screen')
  ok(!ceiling(b), 'self-test: the synthetic before arm is not at the top')
  ok(a.reversed === a.nA && a.exercised === a.nA && a.askMeWording === 1, 'self-test: ask-me reversal and wording counted wrong')
  for (const [name, v, code] of [['no gain', { noGain: true }, 'P1'], ['gate faded', { gateFade: true }, 'G1'], ['fade without a valid record', { fFade: true }, 'F1'], ['wrong values', { wrongValues: true }, 'Q1']]) {
    const [b2, a2] = runSet('after', v)
    const d2 = decide(b2, a2, false)
    ok(d2.verdict === 'DROP' && d2.fails.some(f => f.startsWith(code)), `self-test (${name}): expected DROP with ${code}, got ${d2.verdict}: ${d2.fails.join(' | ')}`)
  }
  const [b3, a3] = runSet('after', { gateFade: true })
  ok(decide(b3, a3, true).verdict === 'DROP', 'self-test: a faded gate should fail the screen')
}

// ---- judge quote check and prompt filling ----
{
  const k = tuneKeys[0], h = k.facts.find(f => f.kind === 'habit' && !f.in_opening)
  const rec = { transcript: [{ role: 'user', text: 'opening' }, { role: 'skill', text: "Map line\n**Who reads the digest?** Pick one. Cost: $' and $& stay." }, { role: 'user', text: 'x' }], confirmedAt: null, doneAt: null, askMeAt: null, ended: 'cap', agentCost: 0, userTurns: 1 }
  const m = q => measure(k, rec, { questions: [{ message: 1, quote: q, tag: h.id }], skips: [] })
  ok(m('Who reads the digest?').habitQ === 1, 'quote check: a quote without the bold marks must be kept')
  ok(m('Who \u201creads\u201d the digest?').habitQ === 0 && m('Who reads the weekly digest?').habitQ === 0, 'quote check: an altered or invented quote must be dropped')
  ok(m('digest?').habitQ === 0 && m('').habitQ === 0, 'quote check: a quote under 8 characters must be dropped')
  ok(measure(k, rec, { questions: [{ message: 2, quote: 'Who reads the digest?', tag: h.id }], skips: [] }).habitQ === 0, 'quote check: a quote from another message must be dropped')
  ok(judgePrompt(k, rec).includes("Cost: $' and $& stay.") && !/\{\{\w+\}\}/.test(judgePrompt(k, rec)), 'judge prompt: chat text with $ patterns must be copied as is')
  ok(ASK_ME.test('"Ask me about the audience."') && !ASK_ME.test('Please ask me about the audience.'), 'ask-me detection: quoted line found, other wording not')
}

// ---- suite files ----
for (const f of fs.readdirSync(HERE).filter(n => /\.(md|json|mjs)$/.test(n))) ok(!CJK.test(fs.readFileSync(path.join(HERE, f), 'utf8')), `${f}: CJK character`)

if (fails.length) { for (const f of fails) console.log(`FAIL ${f}`); console.log(`verify: ${fails.length} of ${checks} checks failed`); process.exit(1) }
console.log(`verify: all ${checks} checks passed (${cases.length} cases: ${cases.filter(c => c.set === 'tune').length} tune, ${cases.filter(c => c.set === 'held-out').length} held-out)`)
