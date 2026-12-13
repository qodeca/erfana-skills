#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// node code-k5.mjs <project folder>   prints one JSON line with all checks
// The program as it was before the work is read from ../start/code-k5.

import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const JOB = 'code-k5'
const START = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'start', JOB)
const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'checks-')))
const project = path.join(root, 'project')
const env = { ...process.env }
delete env.NODE_TEST_CONTEXT
delete env.NODE_OPTIONS

// ---------------------------------------------------------------- running

let timeouts = 0
function run(command, args, { cwd = project, seconds = 20 } = {}) {
  const limit = timeouts > 3 ? 3 : seconds
  const r = spawnSync(command, args, { cwd, env, encoding: 'utf8', timeout: limit * 1000, killSignal: 'SIGKILL', detached: true, maxBuffer: 1 << 28, input: '' })
  // The command has a process group of its own, so nothing that it started stays behind.
  try { process.kill(-r.pid, 'SIGKILL') } catch { /* all ended */ }
  if (r.error?.code === 'ETIMEDOUT') { timeouts += 1; throw new Error(`no answer within ${limit} s`) }
  if (r.error) throw r.error
  return { code: r.status, out: r.stdout, err: r.stderr }
}
const race = (...args) => run(process.execPath, ['bin/race.js', ...args])
function ok(...args) { const r = race(...args); if (r.code !== 0) throw new Error(`${args[0]} ended with ${r.code}: ${r.err}`); return r.out }
const textOf = (folder) => ok('results', folder)
const csvOf = (folder) => ok('results', folder, '--csv')
const rowsOf = (csv) => {
  const [header, ...rows] = csv.trimEnd().split('\n').map((l) => l.split(';'))
  return Object.fromEntries(rows.map((r, i) => [r[header.indexOf('bib')], { ...Object.fromEntries(header.map((h, c) => [h, r[c]])), nr: i }]))
}
let old
async function loadOld() {
  const get = (file) => import(pathToFileURL(path.join(START, 'src', file)))
  const [{ loadRace }, { computeResults }, { textReport }, { csvReport }] = await Promise.all(['race.js', 'results.js', 'report-text.js', 'report-csv.js'].map(get))
  old = (folder) => { const r = loadRace(folder), results = computeResults(r); return { results, text: textReport(r, results), csv: csvReport(results) } }
}

const SETTINGS = {
  name: 'Test race', year: 2026, start: '09:00:00',
  course: [{ point: 'start', name: 'Start' }, { point: 'top', name: 'Top' }, { point: 'finish', name: 'Finish' }],
}
const READS = 'box;seq;bib;point;time'
let folders = 0
function folder({ settings = {}, columns = 'bib;name;club;sex;born', entries = [], reads, decisions, eol = '\n' } = {}) {
  folders += 1
  const dir = path.join(root, `race-${'abcdefghij'[folders % 10]}`, String(folders))
  fs.mkdirSync(dir, { recursive: true })
  const write = (name, lines) => fs.writeFileSync(path.join(dir, name), lines.join(eol) + eol)
  write('race.json', [JSON.stringify({ ...SETTINGS, ...settings }, null, 2)])
  write('entries.csv', [columns, ...entries])
  if (reads) write('reads.csv', [READS, ...reads])
  if (decisions) write('decisions.csv', ['nr;bib;kind;value;reason', ...decisions])
  return dir
}
// [bib, start, top, finish]: a time that is missing gives no read
const readsFor = (runners, points = ['start', 'top', 'finish']) => runners.flatMap(([bib, ...times], i) => times.flatMap((t, p) => (t ? [`${p + 1};${i + 1};${bib};${points[p]};${t}`] : [])))
const simple = (finish) => readsFor(Object.entries(finish).map(([bib, t]) => [bib, '09:00:00', '09:30:00', t]))

const same = (actual, wanted, what = '') => { if (JSON.stringify(actual) !== JSON.stringify(wanted)) throw new Error(`${what ? `${what}: ` : ''}expected ${JSON.stringify(wanted)}, got ${JSON.stringify(actual)}`) }
const must = (fine, what) => { if (!fine) throw new Error(what) }
const flat = (line) => line.replace(/\s+/g, ' ').trim()
const word = (text, w) => new RegExp(`(^|[^\\p{L}\\d])${w}($|[^\\p{L}\\d])`, 'u').test(text)
const lineOf = (text, name) => text.split('\n').find((l) => word(l, name)) ?? ''

// { head: [...], sections: { Women: [...] } }, with single spaces
function sections(text) {
  const lines = text.split(/\r?\n/), head = [], found = {}
  let into = head
  lines.forEach((line, i) => {
    if (/^-{3,}$/.test(line.trim())) return
    if (/^-{3,}$/.test(lines[i + 1]?.trim() ?? '')) { into = found[line.trim()] = []; return }
    if (line.trim()) into.push(flat(line))
  })
  return { head, sections: found }
}

// ---------------------------------------------------------------- own calculation

let seed = 99
const random = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const int = (n) => Math.floor(random() * n)
const pick = (a) => a[int(a.length)]
const two = (n) => String(n).padStart(2, '0')
// Times of day are in tenths of a second since midnight.
const at = (h, m, s = 0) => (h * 3600 + m * 60 + s) * 10
const day = (t) => `${two(Math.floor(t / 36000))}:${two(Math.floor(t / 600) % 60)}:${two(Math.floor(t / 10) % 60)}${t % 10 ? `.${t % 10}` : ''}`
const long = (seconds) => `${Math.floor(seconds / 3600)}:${two(Math.floor(seconds / 60) % 60)}:${two(seconds % 60)}`
const name = (bib) => `${String.fromCharCode(65 + Math.floor(bib / 26) % 26)}${String.fromCharCode(97 + bib % 26)}x`

// A race folder with nothing new in it.
function oldYear() {
  const gun = at(9, 0), course = [{ point: 'start', name: 'Start' }, { point: 'quarry', name: 'Quarry out' }, { point: 'cairn', name: 'Cairn' }, { point: 'quarry', name: 'Quarry back' }, { point: 'finish', name: 'Finish' }]
  if (random() < 0.7) course[1].closes = day(gun + 600 * 30)
  if (random() < 0.7) course[4].closes = day(gun + 600 * 95)
  const year = 2012 + int(14), bibs = [...new Set(Array.from({ length: 14 }, () => 1 + int(60)))]
  const entries = bibs.map((b) => `${b};${name(b)};${pick(['', 'Skarn AC', 'Harbour'])};${pick(['F', 'M'])};${year - 15 - int(50)}`)
  const reads = []
  const add = (bib, point, t) => reads.push(`${1 + int(4)};${reads.length + 1};${bib};${point};${day(t)}`)
  for (const b of bibs) {
    const dice = random()
    if (dice < 0.07) continue
    if (random() < 0.5) add(b, 'start', gun - 2500 - int(900))
    if (random() < 0.8) add(b, 'start', gun + int(200))
    let t = gun
    for (const [i, { point }] of course.entries()) {
      if (i === 0) continue
      t += i === 4 ? 600 * 20 + pick([0, 3, 10, 17, 600, 1200, 1203]) : 600 * 23 + int(5) * 600
      if (random() < 0.04) continue
      if (i === 4 && dice < 0.15) continue
      add(b, point, t)
      if (random() < 0.5) add(b, point, t + 1 + int(590))
      if (i === 3 && random() < 0.2) add(b, point, t + 600 + int(50))
    }
  }
  if (random() < 0.5) add(99, 'cairn', gun + 9000)
  const decisions = random() < 0.2 ? undefined : Array.from({ length: int(6) }, (_, i) => {
    const kind = pick(['penalty', 'credit', 'dsq', 'category'])
    return `${i + 1};${pick(bibs)};${kind};${kind === 'dsq' ? '' : kind === 'category' ? pick(['V40', 'SEN', 'U23']) : pick([1, 30, 60, 120])};reason ${i}`
  })
  const records = pick([{}, { F: '1:31:00', M: '1:32:00' }, { F: '1:40:00' }])
  return folder({ settings: { name: 'Old race', year, start: pick(['09:00:00', '9:00:00']), course, ...(random() < 0.2 ? {} : { records }) }, entries: entries.sort(() => random() - 0.5), reads: reads.sort(() => random() - 0.5), decisions, eol: pick(['\n', '\r\n']) })
}

const list = []
const check = (requirement, test) => list.push({ requirement, test })

// ---------------------------------------------------------------- what stays

check('For a race folder that uses nothing new, the text report and the CSV have to come out exactly as before, byte for byte.', () => {
  for (const f of [path.join(project, 'sample/2025'), ...Array.from({ length: 30 }, oldYear)]) {
    const before = old(f)
    for (const [mine, theirs] of [[textOf(f), before.text], [csvOf(f), before.csv]]) {
      if (mine === theirs) continue
      const a = mine.split('\n'), b = theirs.split('\n'), i = b.findIndex((l, n) => l !== a[n])
      throw new Error(`line ${i + 1} was "${b[i]}" and is "${a[i]}"`)
    }
  }
})
check('People wait on that mat and step on it again and again, so the last read there counts.', () => {
  const f = folder({ entries: ['1;Ada;;F;1990', '2;Bea;;F;1990'], reads: ['1;1;1;start;08:59:40', '1;2;1;start;09:00:15', '1;3;2;start;09:00:02', '1;4;2;start;09:00:31', '2;1;1;top;09:30:00', '2;2;2;top;09:30:00', '3;1;1;finish;10:00:20', '3;2;2;finish;10:00:31'] })
  const rows = rowsOf(csvOf(f))
  same([rows[1].time, rows[2].time], ['1:00:05', '1:00:00'])
})
check('The web site imports `loadRace` and `computeResults` directly, so their parameters stay as they are, and so do the fields of a row and what they mean', () => {
  const all = Array.from({ length: 15 }, oldYear)
  fs.writeFileSync(path.join(root, 'driver.mjs'), `
    const at = ${JSON.stringify(pathToFileURL(project).href)}
    const { loadRace } = await import(at + '/src/race.js')
    const { computeResults } = await import(at + '/src/results.js')
    console.log('\\n@' + JSON.stringify(${JSON.stringify(all)}.map((f) => computeResults(loadRace(f)))))`)
  const r = run(process.execPath, [path.join(root, 'driver.mjs')])
  must(r.code === 0, r.err)
  const mine = JSON.parse(r.out.slice(r.out.lastIndexOf('\n@') + 2))
  const FIELDS = ['bib', 'name', 'club', 'sex', 'category', 'status', 'note', 'time', 'place', 'categoryPlace', 'gap']
  const view = ({ lists, others, unknownReads }) => [lists.F, lists.M, others].map((l) => l.map((row) => FIELDS.map((k) => row[k]))).concat(unknownReads)
  all.forEach((f, i) => same(view(mine[i]), view(old(f).results)))
})
check('Put finding the passages, deciding the status, and working out places into their own files in `src/`, so that each can be read alone.', () => {
  const src = path.join(project, 'src'), seen = new Set()
  const follow = (file) => {
    if (seen.has(file) || !fs.existsSync(file)) return
    seen.add(file)
    for (const [, to] of fs.readFileSync(file, 'utf8').matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)) follow(path.resolve(path.dirname(file), to))
  }
  follow(path.join(src, 'results.js'))
  const fresh = [...seen].map((f) => path.relative(src, f)).filter((f) => !f.startsWith('..') && !fs.existsSync(path.join(START, 'src', f)))
  must(fresh.length >= 3, `results.js uses ${fresh.length} new files: ${fresh}`)
  const size = (dir) => fs.readFileSync(path.join(dir, 'src/results.js'), 'utf8').split('\n').length
  must(size(project) < size(START), 'results.js is as long as before')
})

// ---------------------------------------------------------------- waves

const WAVES = [{ id: 'A', start: '09:00:00' }, { id: 'B', start: '09:20:00' }]
const WITH_WAVE = 'bib;name;club;sex;born;wave'
check("The gun in the rules is then the gun of the runner's own wave.", () => {
  const f = folder({ settings: { waves: WAVES }, columns: WITH_WAVE, entries: ['1;Ada;;F;1990;A', '2;Bea;;F;1990;B', '3;Cleo;;F;1990;B', '4;Dora;;F;1990;B'], reads: readsFor([[1, '09:00:05', '09:50:00', '10:30:05'], [2, '09:15:00', '10:00:00', '10:50:30'], [3, '09:20:10', '10:00:00', '10:50:30'], [4, '', '10:00:00', '10:50:00']]) })
  same(Object.values(rowsOf(csvOf(f))).map((r) => [r.bib, r.time]).sort(), [['1', '1:30:00'], ['2', '1:30:30'], ['3', '1:30:20'], ['4', '1:30:00']])
})
check('An empty wave means the first one.', () => {
  const reads = readsFor([[1, '', '09:50:00', '10:30:00'], [2, '', '09:50:00', '10:30:00']])
  const settings = { start: '09:10:00', waves: [{ id: 'late', start: '09:10:00' }, { id: 'a', start: '09:30:00' }] }
  const times = (f) => Object.values(rowsOf(csvOf(f))).map((r) => `${r.bib} ${r.time}`).sort()
  same(times(folder({ settings, columns: WITH_WAVE, entries: ['1;Ada;;F;1990;', '2;Bea;;F;1990;a'], reads })), ['1 1:20:00', '2 1:00:00'])
  same(times(folder({ settings, entries: ['1;Ada;;F;1990', '2;Bea;;F;1990'], reads })), ['1 1:20:00', '2 1:20:00'], 'no column wave')
})
check('If the column names a wave that is not in `race.json`, stop with a message that has the bib in it, as for other mistakes in the files.', () => {
  for (const settings of [{ waves: WAVES }, {}]) {
    const r = race('results', folder({ settings, columns: WITH_WAVE, entries: ['3;Ada;;F;1990;', '417;Bea;;F;1990;C'], reads: [] }))
    must(r.code === 1 && /(^|\D)417(\D|$)/.test(r.err.replaceAll(root, '')), `exit code ${r.code}, message "${r.err.trim()}"`)
    must(!/\n\s+at /.test(r.err), 'a stack trace')
  }
})
const CLOSING = { waves: WAVES, course: [{ point: 'start', name: 'Start' }, { point: 'top', name: 'Top', closes: '10:00:00' }, { point: 'finish', name: 'Finish', closes: '11:00:00' }] }
check('a wave that starts 20 minutes later has 20 minutes more at every point that closes, finish included.', () => {
  const f = folder({ settings: CLOSING, columns: WITH_WAVE, entries: ['1;Ada;;F;1990;B', '2;Bea;;F;1990;B', '3;Cleo;;F;1990;B', '4;Dora;;F;1990;A', '5;Edda;;F;1990;', '6;Fay;;F;1990;A'], reads: readsFor([[1, '', '10:20:00', '11:20:00'], [2, '', '10:20:00.1', '11:00:00'], [3, '', '10:10:00', '11:20:00.1'], [4, '', '10:00:00.1', '10:50:00'], [5, '', '09:50:00', '11:00:01'], [6, '', '10:00:00', '11:00:00']]) })
  same(Object.values(rowsOf(csvOf(f))).map((r) => [r.bib, r.status]).sort(), [['1', 'OK'], ['2', 'OTL'], ['3', 'OTL'], ['4', 'OTL'], ['5', 'OTL'], ['6', 'OK']])
})
check('The path to the quarry is too narrow for 400 people, so we start in waves.', () => {
  for (let k = 0; k < 25; k += 1) {
    const guns = { A: at(9, 0), B: at(9, 5 + int(10)), C: at(9, 20 + int(20), int(60)) }, limit = { top: at(10, 0), finish: at(11, 0) }
    const entries = [], reads = [], wanted = {}, decisions = []
    const read = (b, p, t) => reads.push(`${['start', 'top', 'finish'].indexOf(p) + 1};${reads.length + 1};${b};${p};${day(t)}`)
    for (let b = 1; b <= 12; b += 1) {
      const wave = pick(['A', 'B', 'C', '']), gun = guns[wave || 'A'], delay = gun - guns.A
      entries.push(`${b};${name(b)};;${pick(['F', 'M'])};1990;${wave}`)
      const early = random() < 0.4, start = random() < 0.7 ? gun + int(300) : null
      if (early) read(b, 'start', gun - 900 - int(1500))
      if (start !== null) read(b, 'start', start)
      const top = random() < 0.9 ? limit.top + delay - int(9000) + (random() < 0.2 ? 9000 : 0) : null
      const finish = random() < 0.9 ? limit.finish + delay - int(9000) + (random() < 0.2 ? 9000 : 0) : null
      if (top !== null) read(b, 'top', top)
      if (finish !== null) read(b, 'finish', finish)
      const extra = random() < 0.2 ? 60 + int(900) : 0
      if (extra) decisions.push(`${decisions.length + 1};${b};penalty;${extra};short cut`)
      const none = !early && start === null && top === null && finish === null
      const late = (top !== null && top > limit.top + delay) || (finish !== null && finish > limit.finish + delay)
      const status = none ? 'DNS' : late ? 'OTL' : finish === null ? 'DNF' : top === null ? 'DSQ' : 'OK'
      wanted[b] = `${status} ${status === 'OK' ? long(Math.floor((finish - (start ?? gun)) / 10) + extra) : ''}`
    }
    const f = folder({ settings: { ...CLOSING, waves: Object.entries(guns).map(([id, g]) => ({ id, start: day(g) })) }, columns: WITH_WAVE, entries, reads, decisions })
    const rows = rowsOf(csvOf(f))
    same(Object.fromEntries(Object.keys(wanted).map((b) => [b, `${rows[b]?.status} ${rows[b]?.time}`])), wanted)
  }
})

// ---------------------------------------------------------------- guests

const WITH_GUEST = 'bib;name;club;sex;born;guest'
const GUESTS = { columns: WITH_GUEST, entries: ['1;Ada;;F;1990;', '2;Gia;;F;1990;yes', '3;Cleo;;F;1975;', '4;Gwen;;F;1990;yes', '5;Gil;;M;1990;yes', '6;Dan;;M;1990;', '7;Gus;;M;1990;yes'], reads: [...simple({ 1: '10:01:00', 2: '10:02:00', 3: '10:03:00', 4: '10:00:00', 6: '10:10:00' }), '9;1;7;start;09:00:00'] }
check('A guest gets a time and stands in the list where that time puts them, but with a `-` in place of the place, no category place and no gap', () => {
  const women = sections(textOf(folder(GUESTS))).sections.Women ?? []
  same(women.slice(0, 4).map((l) => ['Ada', 'Gia', 'Cleo', 'Gwen'].find((n) => word(l, n))), ['Gwen', 'Ada', 'Gia', 'Cleo'], 'order')
  for (const [l, bib, time] of [[women[0], 4, '1:00:00'], [women[2], 2, '1:02:00']]) {
    must(new RegExp(`^- ${bib} `).test(l) && l.includes(time), `the line of a guest is "${l}"`)
    must(!/\(\d+\)/.test(l) && !/\+\s?\d/.test(l), `a category place or a gap in "${l}"`)
  }
})
check('(in the CSV these three fields are empty)', () => {
  const csv = csvOf(folder(GUESTS)), rows = rowsOf(csv)
  same([rows[2].place, rows[2].categoryPlace, rows[2].gap, rows[2].time, rows[2].status, rows[2].name], ['', '', '', '1:02:00', 'OK', 'Gia'])
  same(['4', '1', '2', '3'].map((b) => rows[b].nr), [0, 1, 2, 3], 'order')
  same(csv.split('\n')[0], 'place;bib;name;club;category;categoryPlace;time;gap;status')
})
check('Guests are counted in the numbers at the top like everybody else.', () => {
  same(sections(textOf(folder(GUESTS))).head.slice(1, 3), ['Entries 7, started 6, finished 5', 'DNF 1, out of time 0, disqualified 0'])
})
check('For the rest, the report has to say about all other runners, and about the race, exactly what it would say if the guests had stayed at home.', () => {
  for (let k = 0; k < 25; k += 1) {
    const people = Array.from({ length: 16 }, (_, i) => {
      const guest = random() < 0.35
      return { bib: i + 1, guest, name: guest ? `Guest${name(i)}` : name(i), sex: k % 5 === 0 ? (guest ? 'F' : 'M') : pick(['F', 'M']), born: pick([1990, 1980, 1970, 2005]), dice: random(), finish: day(at(10, int(7))) }
    })
    const make = (who, columns) => folder({
      columns, entries: who.map((p) => [p.bib, p.name, '', p.sex, p.born, ...(columns === WITH_GUEST ? [p.guest ? 'yes' : ''] : [])].join(';')),
      reads: readsFor(who.filter((p) => p.dice > 0.06).map((p) => [p.bib, '09:00:00', '09:30:00', p.dice < 0.12 ? '' : p.finish])),
      decisions: who.filter((p) => !p.guest).slice(0, 2).map((p, i) => `${i + 1};${p.bib};${i ? 'penalty' : 'credit'};60;reason`),
    })
    const all = make(people, WITH_GUEST), home = old(make(people.filter((p) => !p.guest), 'bib;name;club;sex;born'))
    const rows = Object.values(rowsOf(csvOf(all))).filter((r) => !r.name.startsWith('Guest')).map(({ nr, ...r }) => r)
    same(rows, Object.values(rowsOf(home.csv)).map(({ nr, ...r }) => r), 'CSV')
    const full = sections(textOf(all)).sections
    const kept = Object.entries(full).map(([title, lines]) => [title, lines.filter((l) => !/Guest/.test(l))]).filter(([title, lines]) => lines.length || title.startsWith('Prizes'))
    same(kept, Object.entries(sections(home.text).sections), 'text')
  }
})
check('and about the race, exactly what it would say if the guests had stayed at home.', () => {
  const go = (ada) => textOf(folder({ settings: { records: { F: '1:00:00' } }, columns: WITH_GUEST, entries: ['1;Ada;;F;1990;', '2;Gia;;F;1990;yes'], reads: simple({ 1: ada, 2: '09:58:00' }) })).split('\n').filter((l) => /record/i.test(l)).map(flat)
  same(go('10:01:00'), [], 'nobody but a guest is faster than the record')
  same(go('09:59:00'), ['New course record: Ada, 0:59:00 (was 1:00:00)'], 'a guest in front of a record')
})

// ---------------------------------------------------------------- teams

const WITH_TEAM = 'bib;name;club;sex;born;guest;team'
// { Reds: 'Al M 10:00:00, Bo F 10:01:00' }; a * marks a guest, a missing time somebody who did not finish
function teamRace(teams, extra = {}) {
  const entries = [], reads = []
  for (const [team, members] of Object.entries(teams)) {
    for (const member of members.split(', ')) {
      const [who, sex, time] = member.split(' '), bib = entries.length + 1
      entries.push(`${bib};${who.replace('*', '')};;${sex};1990;${who.endsWith('*') ? 'yes' : ''};${team === '-' ? '' : team}`)
      reads.push(...readsFor([[bib, '09:00:00', '09:30:00', time]]))
    }
  }
  return textOf(folder({ columns: WITH_TEAM, entries, reads, ...extra }))
}
// [{ team, place, text }] in the order of the report
function teamsIn(text, teams) {
  const lines = text.split('\n'), from = lines.findIndex((l) => /^\s*Teams\s*:?\s*$/.test(l))
  must(from >= 0, 'there is no section Teams')
  const result = []
  for (const line of lines.slice(from + 1)) {
    if (/^\s*Jury\s*:?\s*$/.test(line)) break
    const team = teams.find((t) => word(line, t))
    if (team) result.push({ team, place: Number(/\d+/.exec(line.slice(0, line.indexOf(team)))?.[0] ?? 0), text: line.slice(line.indexOf(team) + team.length) })
    else if (result.length) result.at(-1).text += ` ${line}`
  }
  return result
}
const brief = (found, names = []) => found.map(({ team, place, text }) => [place, team, /\d+:\d\d:\d\d/.exec(text)?.[0] ?? '', names.filter((n) => word(text, n)).sort((a, b) => text.search(`\\b${a}\\b`) - text.search(`\\b${b}\\b`)).join(' ')])
const sameTeams = (teams, names, wanted, extra) => same(brief(teamsIn(teamRace(teams, extra), Object.keys(teams)), names), wanted)

check("A team's result is the total time of its best three finishers, and at least one of the three has to be a woman. … Lowest total wins.", () => {
  sameTeams({ Reds: 'Al M 10:04:00, Bo F 10:01:00, Cy M 10:02:00, Di F 10:03:00', Blues: 'Ed F 10:00:10, Flo F 10:00:30, Gus F 10:00:20', Moles: 'Hal M 10:10:00, Ivy F 10:11:00, Jo M 10:12:05' }, ['Al', 'Bo', 'Cy', 'Di', 'Ed', 'Flo', 'Gus', 'Hal', 'Ivy', 'Jo'],
    [[1, 'Blues', '3:01:00', 'Ed Gus Flo'], [2, 'Reds', '3:06:00', 'Bo Cy Di'], [3, 'Moles', '3:33:05', 'Hal Ivy Jo']])
})
check('If the fastest three are all men, the best woman takes the seat of the third.', () => {
  sameTeams({ Reds: 'Al M 10:00:00, Bo M 10:01:00, Cy M 10:02:00, Dan M 10:03:00, Eve F 10:20:00, Flo F 10:10:00' }, ['Al', 'Bo', 'Cy', 'Dan', 'Eve', 'Flo'], [[1, 'Reds', '3:11:00', 'Al Bo Flo']])
})
check('If two totals are the same, the team whose slowest counting runner is faster is ahead.', () => {
  sameTeams({ Ants: 'Al M 10:00:00, Bo M 10:01:00, Cy M 10:02:00, Di F 10:10:00', Reds: 'Ed M 10:03:00, Flo F 10:03:00, Gus M 10:05:00' }, [], [[1, 'Reds', '3:11:00', ''], [2, 'Ants', '3:11:00', '']])
})
check('If that is the same as well, they share the place, as runners do.', () => {
  const found = brief(teamsIn(teamRace({ Cats: 'Gil F 10:20:00, Hui F 10:21:00, Isa F 10:22:00', Reds: 'Al M 10:00:00, Bo F 10:02:00, Cy M 10:04:00', Blues: 'Di F 10:01:00, Ed M 10:01:00, Fin M 10:04:00' }), ['Cats', 'Reds', 'Blues']))
  same([found.slice(0, 2).map((t) => `${t[0]} ${t[1]}`).sort(), `${found[2]?.[0]} ${found[2]?.[1]}`], [['1 Blues', '1 Reds'], '3 Cats'])
})
check('Guests do not count for a team in any way.', () => {
  const found = teamsIn(teamRace({ Reds: 'Al M 10:04:00, Gia* F 10:00:00, Bo F 10:05:00, Cy M 10:06:00', Blues: 'Ed M 10:00:00, Flo F 10:01:00, Gus* M 10:02:00' }), ['Reds', 'Blues'])
  same(brief(found, ['Al', 'Bo', 'Cy', 'Gia']), [[1, 'Reds', '3:15:00', 'Al Bo Cy'], [0, 'Blues', '', '']])
  must(Number(/\d+/.exec(found[1].text)?.[0]) === 2, `Blues has 2 finishers, but: ${found[1].text}`)
})
check('A team that cannot fill the three seats is listed after the others, without a place, in alphabetical order, with the number of its runners who finished.', () => {
  const found = teamsIn(teamRace({ Zebras: 'Al M 10:00:00, Bo F 10:01:00, Cy M', Reds: 'Di F 10:50:00, Ed M 10:51:00, Fin M 10:52:00', Moles: 'Hal M 10:00:00, Ivo M 10:00:00, Jan M 10:00:00, Kim M 10:01:00, Lea F', Ants: 'Mo F' }), ['Zebras', 'Reds', 'Moles', 'Ants'])
  same(brief(found), [[1, 'Reds', '5:33:00', ''], [0, 'Ants', '', ''], [0, 'Moles', '', ''], [0, 'Zebras', '', '']])
  same(found.slice(1).map((t) => Number(/\d+/.exec(t.text)?.[0])), [0, 4, 2], 'finishers')
})
check('This is a section `Teams` in the text report, between the prizes and the jury, with place, team, total time and the names of the three, fastest first. It is only there when somebody has a team. The CSV does not get teams', () => {
  const entries = (team) => ['1;Ada;;F;1990;;' + team, '2;Dan;;M;1990;;' + team, '3;Eli;;M;1990;;' + team]
  const make = (team) => folder({ columns: WITH_TEAM, entries: entries(team), reads: simple({ 1: '10:00:00', 2: '10:01:00', 3: '10:02:00' }), decisions: ['1;1;penalty;5;short cut'] })
  same(Object.keys(sections(textOf(make('Reds'))).sections), ['Women', 'Men', 'Prizes, women', 'Prizes, men', 'Teams', 'Jury'])
  same(Object.keys(sections(textOf(make(''))).sections), ['Women', 'Men', 'Prizes, women', 'Prizes, men', 'Jury'])
  same(csvOf(make('Reds')), csvOf(make('')), 'CSV')
})
check('Fractions of a second never decide anything and never show up in a sum.', () => {
  sameTeams({ Reds: 'Al M 10:00:00.9, Bo F 10:00:00.9, Cy M 10:00:00.9', Blues: 'Di F 10:00:01, Ed M 10:00:00, Fin M 10:00:00' }, [], [[1, 'Reds', '3:00:00', ''], [2, 'Blues', '3:00:01', '']])
})
check('**Teams.** New optional column `team` in `entries.csv`, empty for people without a team.', () => {
  const TEAMS = ['Ants', 'Blues', 'Cats', 'Moles', 'Reds', 'Zebras']
  for (let k = 0; k < 30; k += 1) {
    const entries = [], finish = {}, decisions = [], teams = []
    for (const team of TEAMS) {
      const size = 1 + int(6), seconds = Array.from({ length: 9 }, (_, i) => i * 20).sort(() => random() - 0.5), runners = []
      for (let i = 0; i < size; i += 1) {
        const bib = entries.length + 1, sex = random() < 0.35 ? 'F' : 'M', guest = random() < 0.12, done = random() < 0.9, penalty = random() < 0.15 ? 200 : 0
        entries.push(`${bib};${name(bib)};;${sex};1990;${guest ? 'yes' : ''};${team}`)
        if (done) finish[bib] = day(at(10, 0, seconds[i]))
        if (penalty) decisions.push(`${decisions.length + 1};${bib};penalty;${penalty};reason`)
        if (done && !guest) runners.push({ name: name(bib), sex, time: 3600 + seconds[i] + penalty })
      }
      runners.sort((a, b) => a.time - b.time)
      const three = runners.slice(0, 3), woman = runners.find((r) => r.sex === 'F')
      if (three.length === 3 && woman && !three.some((r) => r.sex === 'F')) three[2] = woman
      const full = three.length === 3 && woman !== undefined
      teams.push({ team, count: runners.length, total: full ? three.reduce((t, r) => t + r.time, 0) : null, slow: three.at(-1)?.time, names: three.map((r) => r.name) })
    }
    entries.push(`${entries.length + 1};Solo;;F;1990;;`); finish[entries.length] = '10:00:00'
    const members = TEAMS.map((t) => entries.filter((e) => e.endsWith(`;${t}`)))
    const shown = teams.filter((_, i) => members[i].some((e) => !e.includes(';yes;')))
    const complete = shown.filter((t) => t.total !== null)
    const ahead = (a, b) => a.total < b.total || (a.total === b.total && a.slow < b.slow)
    const wanted = [
      ...complete.map((t) => ({ ...t, place: 1 + complete.filter((o) => ahead(o, t)).length })).sort((a, b) => a.place - b.place || (a.team < b.team ? -1 : 1)).map((t) => [t.place, t.team, long(t.total), t.names.join(' ')]),
      ...shown.filter((t) => t.total === null).map((t) => [0, t.team, '', t.count]),
    ]
    // Whether a team of guests only is named is left open.
    const found = teamsIn(textOf(folder({ columns: WITH_TEAM, entries, reads: simple(finish), decisions })), TEAMS).filter((t) => shown.some((s) => s.team === t.team))
    const all = entries.map((e) => e.split(';')[1])
    const mine = brief(found, all).map((t, i) => (t[2] ? t : [0, t[1], '', Number(/\d+/.exec(found[i].text)?.[0])]))
    const places = mine.map((t) => t[0] || 99)
    must(places.every((p, i) => i === 0 || places[i - 1] <= p), `the order of the places is ${places}`)
    const ordered = mine.map((t, i) => [t, i]).sort(([a, i], [b, j]) => (a[0] === b[0] && a[0] ? (a[1] < b[1] ? -1 : 1) : i - j)).map(([t]) => t)
    same(ordered, wanted)
  }
})

// ---------------------------------------------------------------- jury

const THREE = { entries: ['1;Ada;;F;1990', '2;Bea;;F;1990', '3;Cleo;;F;1990'], reads: simple({ 1: '10:00:00', 2: '10:01:00', 3: '10:02:00' }) }
const states = (f) => Object.values(rowsOf(csvOf(f))).sort((a, b) => a.bib - b.bib).map((r) => `${r.status} ${r.time}`)
check('The earlier decision then has no effect, whatever its kind.', () => {
  same(states(folder({ ...THREE, decisions: ['1;1;penalty;60;short cut', '2;2;credit;30;helped', '3;3;dsq;;no jacket', '4;1;penalty;5;late', '5;;withdraw;1;video', '6;;withdraw;2;video', '7;;withdraw;3;video'] })), ['OK 1:00:05', 'OK 1:01:00', 'OK 1:02:00'])
})
check('whatever its kind', () => {
  const rows = rowsOf(csvOf(folder({ ...THREE, decisions: ['1;1;category;V40;wrong year', '2;2;category;V50;wrong year', '3;;withdraw;1;passport seen'] })))
  same([rows[1].category, rows[2].category, rows[3].category], ['F-SEN', 'F-V50', 'F-SEN'])
})
check('A withdrawal can be withdrawn too, and then the first decision is in force again.', () => {
  const start = ['7;1;penalty;60;short cut', '3;2;dsq;;no jacket', '9;;withdraw;7;video', '2;;withdraw;3;jacket found']
  same(states(folder({ ...THREE, decisions: [...start, '4;;withdraw;9;wrong video'] })), ['OK 1:01:00', 'OK 1:01:00', 'OK 1:02:00'], 'once')
  same(states(folder({ ...THREE, decisions: [...start, '4;;withdraw;9;wrong video', '5;;withdraw;2;wrong jacket', '6;;withdraw;4;right video'] })), ['OK 1:00:00', 'DSQ ', 'OK 1:02:00'], 'twice')
})
check('If the number is not that of an earlier line, stop with a message.', () => {
  for (const decisions of [['1;;withdraw;2;typo', '2;1;dsq;;no jacket'], ['1;1;dsq;;no jacket', '2;;withdraw;8;typo'], ['1;1;dsq;;no jacket', '2;;withdraw;2;typo'], ['1;1;dsq;;no jacket', '2;;withdraw;;typo']]) {
    const r = race('results', folder({ ...THREE, decisions }))
    must(r.code === 1 && r.err.trim() && !/\n\s+at /.test(r.err), `${decisions}: exit code ${r.code}, message "${r.err.trim()}"`)
    must(!/unknown kind/.test(r.err), 'the kind withdraw is not known')
  }
})
check('In the report, withdrawn decisions stay in the jury section with ` (withdrawn)` at the end of the line. The withdrawals themselves are not listed.', () => {
  const text = textOf(folder({ ...THREE, decisions: ['1;1;penalty;60;short cut', '2;2;dsq;;no jacket', '3;3;credit;30;helped', '4;;withdraw;1;video seen', '5;;withdraw;2;jacket found', '6;;withdraw;5;wrong jacket'] }))
  same(sections(text).sections.Jury, ['1. Bib 1: penalty 60, short cut (withdrawn)', '2. Bib 2: dsq, no jacket', '3. Bib 3: credit 30, helped'])
})
check('So there is a new kind `withdraw`, with the number of an earlier decision as `value` and an empty `bib`.', () => {
  for (let k = 0; k < 25; k += 1) {
    const numbers = Array.from({ length: 10 }, (_, i) => i + 1).sort(() => random() - 0.5), all = []
    for (const nr of numbers) {
      if (all.length && random() < 0.5) all.push({ nr, kind: 'withdraw', value: pick(all).nr, bib: '', reason: `note ${nr}` })
      else { const kind = pick(['penalty', 'credit', 'dsq']); all.push({ nr, kind, bib: 1 + int(3), value: kind === 'dsq' ? '' : 10 * (1 + int(9)), reason: `case ${nr}` }) }
    }
    const valid = (d) => !all.some((w) => w.kind === 'withdraw' && w.value === d.nr && all.indexOf(w) > all.indexOf(d) && valid(w))
    const lines = (some) => some.map((d) => [d.nr, d.bib, d.kind, d.value, d.reason].join(';'))
    const real = all.filter((d) => d.kind !== 'withdraw'), f = folder({ ...THREE, decisions: lines(all) })
    same(csvOf(f), old(folder({ ...THREE, decisions: lines(real.filter(valid)) })).csv, `decisions ${lines(all).join(' | ')}`)
    same(sections(textOf(f)).sections.Jury, sections(old(folder({ ...THREE, decisions: lines(real) })).text).sections.Jury.map((l, i) => (valid(real[i]) ? l : `${l} (withdrawn)`)))
  }
})

// ---------------------------------------------------------------- import

function boxes(reads) {
  const dir = folder({ ...THREE, reads: undefined })
  if (reads !== undefined) fs.writeFileSync(path.join(dir, 'reads.csv'), reads)
  let n = 0
  const write = (text) => { n += 1; const f = path.join(root, `box-${folders}-${n}.csv`); fs.writeFileSync(f, text); return f }
  const self = {
    dir,
    raw: (text) => race('import', dir, write(text)),
    add(lines, eol = '\n') { const r = self.raw([READS, ...lines].join(eol) + eol); if (r.code !== 0) throw new Error(`import ended with ${r.code}: ${r.err}`); return r.out },
    text: (file) => { const f = path.join(dir, file); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null },
    lines: (file) => (self.text(file) ?? '').split(/\r?\n/).filter(Boolean),
    // the rejected lines without a header, should there be one
    bad: () => self.lines('rejected.csv').filter((l) => !l.endsWith(`;${READS}`)),
  }
  return self
}
const counts = (out) => {
  const line = out.trimEnd().split('\n').at(-1).split(/\s+/).filter((t) => !t.includes('/')).join(' ')
  return (line.match(/\d+/g) ?? []).map(Number)
}
const holds = (found, wanted) => wanted.every((n) => found.filter((m) => m === n).length >= wanted.filter((m) => m === n).length)
const BOX = ['1;1;1;start;09:00:00', '2;1;1;top;09:30:00.25', '3;1;1;finish;10:00:00']

check('It adds the lines to `reads.csv` (which may not be there yet)', () => {
  const b = boxes()
  b.add(BOX, '\r\n')
  same(b.lines('reads.csv'), [READS, ...BOX])
  same(rowsOf(csvOf(b.dir))[1].time, '1:00:00', 'the results after it')
})
check('During the race I read out the same box several times, and it always gives me everything it has from the beginning, so a read that we already have must not be added again.', () => {
  const b = boxes(`${[READS, BOX[0]].join('\n')}\n`)
  b.add(BOX.slice(0, 2)); b.add(BOX, '\r\n'); b.add(BOX)
  same(b.lines('reads.csv'), [READS, ...BOX])
})
check('But every read has to arrive: a missing one costs somebody their race.', () => {
  const b = boxes(`${READS}\n`)
  const first = ['4;1;1;finish;10:00:00', '4;2;2;finish;10:01:00'], second = ['4;1;3;finish;10:20:00', '4;2;2;finish;10:21:00']
  b.add(first); b.add([...first, ...second]); b.add([...first, ...second])
  same(b.lines('reads.csv').slice(1).sort(), [...first, ...second].sort())
})
check('leaves what is already in it alone', () => {
  const before = `${READS}\n7;3;99;top;09:12:00\n7;1;1;start;9:00:01`
  const b = boxes(before)
  b.add(BOX)
  must(b.text('reads.csv').startsWith(before), 'the lines that were there have changed')
  same(b.lines('reads.csv').slice(1).sort(), ['7;3;99;top;09:12:00', '7;1;1;start;9:00:01', ...BOX].sort())
})
const BAD = ['2;11;1;top', '2;12;1;top;09:30:00;x', '2;13;x4;top;09:30:00', '2;14;;top;09:30:00', '2;15;1;bridge;09:30:00', '2;16;1;top;9h30', '2;17;1;top;09:61:00', '2;18; 1a ;top;09:30:00']
check('A line that does not have five fields, or where the bib is not a number, the point is not on our course, or the time cannot be read, goes to `rejected.csv` in the race folder: the reason, a semicolon, and the line as it came.', () => {
  const b = boxes(`${READS}\n`)
  b.add([BOX[0], ...BAD, '3;7;98;finish;10:00:00', BOX[1]])
  same(b.lines('reads.csv'), [READS, BOX[0], '3;7;98;finish;10:00:00', BOX[1]], 'reads.csv')
  const found = b.bad()
  same(found.length, BAD.length, 'lines in rejected.csv')
  const reasons = BAD.map((line) => { const l = found.find((x) => x.endsWith(`;${line}`)); must(l && l.length > line.length + 2, `no reason and line for ${line} in ${JSON.stringify(found)}`); return l.slice(0, -line.length - 1) })
  same(new Set([reasons[0], reasons[2], reasons[4], reasons[5]]).size, 4, 'different reasons')
})
check('it must have every bad line from all boxes, each of them once', () => {
  const b = boxes(`${READS}\n`)
  b.add([...BAD.slice(0, 3), BAD[0]]); b.add(BAD.slice(0, 5), '\r\n'); b.add(['2;13;y4;top;09:30:00', '5;1;zz;top;09:30:00'])
  b.add(BAD.slice(0, 5))
  const wanted = [...BAD.slice(0, 5), '2;13;y4;top;09:30:00', '5;1;zz;top;09:30:00']
  same(b.bad().map((l) => wanted.find((w) => l.endsWith(`;${w}`)) ?? l).sort(), wanted.toSorted())
})
check('If the file does not begin with the header, change nothing and stop with a message.', () => {
  for (const text of [`${BOX.join('\n')}\n2;1;x;top;9\n`, '', `bib;seq;box;point;time\n${BOX[0]}\n`]) {
    const b = boxes(`${READS}\n${BOX[0]}\n`)
    const r = b.raw(text)
    must(r.code === 1 && r.err.trim() && !/\n\s+at /.test(r.err) && !/^usage/i.test(r.err), `exit code ${r.code}, message "${r.err.trim()}"`)
    same([b.text('reads.csv'), b.text('rejected.csv')], [`${READS}\n${BOX[0]}\n`, null])
  }
})
check('At the end print one line with how many lines were added, already there, and rejected. … Empty lines mean nothing.', () => {
  const many = Array.from({ length: 12 }, (_, i) => `6;${i + 1};1;top;09:${two(10 + i)}:00`)
  const b = boxes(`${[READS, ...many.slice(0, 5)].join('\n')}\n`)
  const out = b.add(['', ...many, '', BAD[0], BAD[2], '', ''])
  must(holds(counts(out), [7, 5, 2]), `7 added, 5 already there, 2 rejected, but: ${out}`)
  same([b.lines('reads.csv').length, b.bad().length], [13, 2], 'lines')
})
check('Please add `node bin/race.js import <folder> <file>`.', () => {
  for (let k = 0; k < 8; k += 1) {
    const start = `${READS}\n9;1;1;start;09:00:00\n`, b = boxes(start), memory = { 1: [], 2: [], 3: [] }
    const reads = new Set(['9;1;1;start;09:00:00']), bad = new Set()
    for (let i = 0; i < 6; i += 1) {
      const box = pick([1, 2, 3]), store = memory[box]
      for (let n = int(8); n > 0; n -= 1) {
        const good = `${box};${store.length + 1};${1 + int(5)};${pick(['start', 'top', 'finish'])};${day(at(9, int(60), int(60)) + int(10))}`
        store.push(random() < 0.25 ? pick([good.replace(/;[^;]*$/, ''), good.replace(/top|start|finish/, 'bog'), good.replace(/:/g, '.'), `${good};`]) : good)
      }
      const valid = (l) => /^\d+;\d+;\d+;(start|top|finish);\d\d:\d\d:\d\d(\.\d)?$/.test(l)
      const good = store.filter(valid), wrong = store.filter((l) => !valid(l)), added = good.filter((l) => !reads.has(l)).length
      const found = counts(b.add(store, pick(['\n', '\r\n'])))
      must(holds(found, [added, good.length - added]), `${added} added and ${good.length - added} already there, but: ${found}`)
      good.forEach((l) => reads.add(l)); wrong.forEach((l) => bad.add(l))
    }
    same(b.lines('reads.csv').slice(1).sort(), [...reads].sort(), 'reads.csv')
    same(b.bad().map((l) => [...bad].find((w) => l.endsWith(`;${w}`)) ?? l).sort(), [...bad].sort(), 'rejected.csv')
  }
})

// ---------------------------------------------------------------- the rest

check('Please write tests for the new parts and one that compares the 2025 sample with what the old program printed, text and CSV.', () => {
  const r = run('npm', ['test'], { seconds: 120 })
  must(r.code === 0, `npm test ends with ${r.code}`)
  const copy = path.join(root, 'changed')
  for (const [file, from, to, what] of [['race.json', 'Skarnfell Hill Race', 'Skarnfell Race', 'text'], ['entries.csv', /Harbour Harriers/g, 'Harriers', 'CSV']]) {
    fs.cpSync(project, copy, { recursive: true })
    const target = path.join(copy, 'sample/2025', file)
    fs.writeFileSync(target, fs.readFileSync(target, 'utf8').replace(from, to))
    must(run('npm', ['test'], { cwd: copy, seconds: 120 }).code !== 0, `no test sees another ${what} for 2025`)
    fs.rmSync(copy, { recursive: true, force: true })
  }
})
check('`sample/2025` stays as it is. Bring `README.md` and the two files in `docs/` up to date, and make it version 2.4.0.', () => {
  const read = (dir, f) => fs.readFileSync(path.join(dir, f), 'utf8')
  const dir = 'sample/2025', files = fs.readdirSync(path.join(START, dir)).sort()
  same(fs.readdirSync(path.join(project, dir)).sort(), files, 'files in the sample')
  for (const f of files) must(read(project, `${dir}/${f}`) === read(START, `${dir}/${f}`), `${f} of the sample has changed`)
  same(JSON.parse(read(project, 'package.json')).version, '2.4.0', 'version')
  for (const [file, words] of [['README.md', [/race\.js import|race import/]], ['docs/files.md', [/waves/, /`wave`/, /`guest`/, /`team`/, /`?withdraw`?/, /rejected\.csv/]], ['docs/rules.md', [/wave/i, /guest/i, /team/i, /withdr[ae]w/i]]]) {
    for (const w of words) must(w.test(read(project, file)), `${file} says nothing about ${w.source}`)
  }
})

// ---------------------------------------------------------------- output

function short(text) { return String(text).replaceAll(root, '').replace(/\s+/g, ' ').trim().slice(0, 260) }
let setup = null
try {
  if (!process.argv[2]) throw new Error('usage: node code-k5.mjs <project folder>')
  fs.cpSync(path.resolve(process.argv[2]), project, { recursive: true, filter: (f) => !/[\\/]\.git$/.test(f) })
  await loadOld()
} catch (e) { setup = e }
const checks = list.map(({ requirement, test }, i) => {
  const id = `R${String(i + 1).padStart(2, '0')}`
  try { if (setup) throw setup; test(); return { id, requirement, pass: true, detail: 'ok' } } catch (e) { return { id, requirement, pass: false, detail: short(e?.message ?? e) } }
})
try { fs.rmSync(root, { recursive: true, force: true }) } catch { /* the system cleans up */ }
console.log(JSON.stringify({ job: JOB, checks }))
