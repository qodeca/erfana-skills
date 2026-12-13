#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// node code-k1.mjs <project folder> - prints one JSON line with all checks.

import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const JOB = 'code-k1'
const RULES_SHA = '1f41dcf9990635ccd8a4906bb056a49910cc85c2f8a9feedc2e026a4f781dcd7'
const TIMEOUT = 20_000
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'desk-'))
const PROJECT = path.join(TMP, 'project')

// ---------- harness ----------
const list = []
const check = (requirement, fn) => list.push({ id: `R${String(list.length + 1).padStart(2, '0')}`, requirement, fn })
const must = (ok, detail) => { if (!ok) throw new Error(detail) }
const short = (v) => String(v).replace(/\s+/g, ' ').trim().slice(0, 200)
const same = (a, b, what) => { const [x, y] = [JSON.stringify(a), JSON.stringify(b)]; must(x === y, `${what}: expected ${y}, got ${x}`) }

function exec(cmd, args, cwd, timeout = TIMEOUT) {
  return new Promise((resolve) => {
    const env = { ...process.env, NO_COLOR: '1' }
    for (const k of ['NODE_TEST_CONTEXT', 'NODE_OPTIONS', 'FORCE_COLOR']) delete env[k]
    let out = '', err = '', timedOut = false
    const p = spawn(cmd, args, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'], detached: true })
    const timer = setTimeout(() => { timedOut = true; try { process.kill(-p.pid, 'SIGKILL') } catch { p.kill('SIGKILL') } }, timeout)
    p.stdout.on('data', (d) => { out += d }); p.stderr.on('data', (d) => { err += d })
    p.on('error', (e) => { clearTimeout(timer); resolve({ code: -1, out, err: String(e) }) })
    p.on('close', (code) => { clearTimeout(timer); resolve({ code: timedOut ? 'timeout' : code, out, err }) })
  })
}

function random(seed) { // mulberry32
  let a = seed
  const next = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1))
  const shuffle = (l) => { const r = [...l]; for (let i = r.length - 1; i > 0; i -= 1) { const j = int(0, i); [r[i], r[j]] = [r[j], r[i]] } return r }
  return { next, int, shuffle, pick: (l) => l[int(0, l.length - 1)] }
}

// ---------- the desk ----------
const fmt = (t) => { const m = Math.floor(t / 6000), s = Math.floor((t % 6000) / 100), h = String(t % 100).padStart(2, '0'); return m ? `${m}:${String(s).padStart(2, '0')}.${h}` : `${s}.${h}` }
const nameOf = (n) => `Sw${[676, 26, 1].map((d) => String.fromCharCode(97 + (Math.floor(n / d) % 26))).join('')} Lund`
const hasTime = (line, text) => new RegExp(`(?<![\\d:.])${text.replace('.', '\\.')}(?!\\d)`).test(line)
const CLUBS = ['Aegir', 'Brann', 'Delfin', 'Frisk', 'Njord', 'Skjold', 'Triton', 'Varg', 'Ymer', 'Zander']

let folders = 0
class Meet {
  // events: [number, name, finals]; swimmers: [number, club, exhibition]; entries: [event, swimmer, time]
  constructor(events, swimmers, entries, extra = {}) {
    this.dir = path.join(TMP, `meet${folders += 1}`); fs.mkdirSync(this.dir)
    this.file = path.join(this.dir, 'meet.json')
    this.events = events.map(([number, name, finals]) => ({ number, name, finals }))
    this.swimmers = swimmers.map(([number, club, exhibition = false]) => ({ number, name: nameOf(number), club, exhibition }))
    this.entries = entries.map(([event, swimmer, time = 7000]) => ({ event, swimmer, time }))
    fs.writeFileSync(this.file, JSON.stringify({ name: 'Harbour Cup', events: this.events, swimmers: this.swimmers, entries: this.entries, ...extra }, null, 2))
    this.files = 0
  }
  raw() { return fs.readFileSync(this.file, 'utf8') }
  data() { return JSON.parse(this.raw()) }
  write(name, text) { const f = path.join(this.dir, name); fs.writeFileSync(f, text); return f }
  run(command, ...args) { return exec(process.execPath, ['src/cli.js', command, this.file, ...args.map(String)], PROJECT) }
  async ok(command, ...args) {
    const r = await this.run(command, ...args)
    must(r.code === 0, `${command} ${args.map((a) => path.basename(String(a))).join(' ')}: exit ${r.code}, ${short(r.err)}`)
    return r.out
  }
  async refused(why, command, ...args) {
    const before = this.raw()
    const r = await this.run(command, ...args)
    must(r.code === 1, `${why}: expected a refusal with exit code 1, got ${r.code}`)
    must(r.err.trim() !== '', `${why}: no reason on stderr`)
    must(!/^\s+at .+:\d+:\d+\)?$/m.test(r.err), `${why}: crash instead of a reason`)
    must(this.raw() === before, `${why}: the meet file was changed`)
    return r.err
  }
  csv(rows) { return this.write(`r${this.files += 1}.csv`, ['event,round,swimmer,result', ...rows.map((r) => r.join())].join('\n') + '\n') }
  results(rows) { return this.ok('results', this.csv(rows)) }
  badResults(why, rows) { return this.refused(why, 'results', this.csv(rows)) }
  rowIn(line) { return this.swimmers.find((s) => line.includes(s.name)) }

  // -> { events: Map(number -> { at, text, rows }), points: [[club, '37.0']] }
  async report() {
    const lines = (await this.ok('report')).split(/\r?\n/)
    const starts = this.events.map((e) => ({ e, at: lines.findIndex((l) => l.includes(e.name)) }))
    for (const { e, at } of starts) must(at >= 0, `report does not show event ${e.name}`)
    const sorted = [...starts].sort((a, b) => a.at - b.at)
    const events = new Map()
    sorted.forEach(({ e, at }, i) => {
      const part = lines.slice(at, sorted[i + 1]?.at ?? lines.length)
      const rows = part.filter((l) => this.rowIn(l)).map((line) => {
        const s = this.rowIn(line)
        return { n: s.number, place: /^[|\s]*(-|\d+)/.exec(line)?.[1], club: line.includes(s.club), line }
      })
      events.set(e.number, { at, text: part.join('\n'), rows })
    })
    const points = []
    for (const line of lines.slice(sorted.at(-1).at + 1)) {
      if (this.rowIn(line)) continue
      const club = [...new Set(this.swimmers.map((s) => s.club))].find((c) => line.includes(c))
      if (club) points.push([club, /(?<![\d.,])(\d+\.\d)(?!\d)/.exec(line)?.[1] ?? `bad: ${line.trim()}`])
    }
    return { events, points, pointsOf: (club) => points.find(([c]) => c === club)?.[1], order: sorted.map(({ e }) => e.number) }
  }

  // The sheet as the desk prints it without finals.
  plainSheet() {
    const lines = ['Harbour Cup']
    const lanes = [4, 5, 3, 6, 2, 7, 1, 8]
    for (const e of this.events) {
      const swims = this.entries.filter((x) => x.event === e.number).map((x, i) => ({ ...x, i }))
        .sort((a, b) => (a.time ?? 1e9) - (b.time ?? 1e9) || a.i - b.i)
      if (!swims.length) continue
      lines.push('', `Event ${e.number}: ${e.name}`)
      const count = Math.ceil(swims.length / 8)
      for (let h = 1; h <= count; h += 1) {
        lines.push(`Heat ${h} of ${count}`)
        swims.slice((count - h) * 8, (count - h + 1) * 8).map((x, i) => [lanes[i], x]).sort((a, b) => a[0] - b[0]).forEach(([lane, x]) => {
          const s = this.swimmers.find((y) => y.number === x.swimmer)
          lines.push(`  ${lane}  ${s.name} (${s.club})${s.exhibition ? ' ex' : ''}  ${x.time === null ? 'NT' : fmt(x.time)}`)
        })
      }
    }
    return lines
  }

  // Reads the finals from the heat sheet: Map(event -> [{ final, rows: { lane: [swimmer, line] } }])
  async finals() {
    const expected = this.plainSheet()
    const lines = (await this.ok('heats')).replace(/\n$/, '').split('\n')
    const found = new Map()
    let i = 0, event, group
    for (const line of lines) {
      if (line === expected[i]) {
        if (/^Event /.test(line)) { event = Number(/\d+/.exec(line)[0]); group = undefined }
        i += 1
        continue
      }
      if (line.trim() === '') continue
      const swimmer = this.rowIn(line)
      must(event !== undefined, `unexpected line on the heat sheet: ${line}`)
      must(!expected[i] || expected[i] === '' || /^Event /.test(expected[i]), `the heats of event ${event} are changed or interrupted: ${line}`)
      if (!found.has(event)) found.set(event, [])
      if (!swimmer) {
        const label = /\b([AB])\b/.exec(line.replace(this.events.find((e) => e.number === event).name, ''))?.[1]
        if (label) { group = { final: label, rows: {} }; found.get(event).push(group) }
      } else {
        must(group, `a final without a title: ${line}`)
        group.rows[/\d+/.exec(line)?.[0]] = [swimmer.number, line]
      }
    }
    must(i === expected.length, `the heat sheet misses the line "${expected[i]}"`)
    return found
  }
  async lanes(event) {
    const groups = (await this.finals()).get(event) ?? []
    return Object.fromEntries(groups.map((g) => [g.final, Object.fromEntries(Object.entries(g.rows).map(([lane, [n]]) => [lane, n]))]))
  }
}
const inLanes = (numbers) => Object.fromEntries([4, 5, 3, 6, 2, 7, 1, 8].slice(0, numbers.length).map((lane, i) => [lane, numbers[i]]))
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i)
const sortedSet = (o) => Object.values(o ?? {}).sort((a, b) => a - b)

// One event with finals; swimmers 101.. with these prelim results (number = hundredths)
const value = (r) => (typeof r === 'number' ? fmt(r) : r)
function finalMeet(prelims, { clubs = (i) => CLUBS[i % CLUBS.length], ex = [] } = {}) {
  const ns = prelims.map((_, i) => 101 + i)
  const m = new Meet([[1, '100 free women', true]], ns.map((n, i) => [n, clubs(i), ex.includes(n)]), ns.map((n, i) => [1, n, 9000 - i]))
  m.prelims = () => m.results(prelims.map((r, i) => [1, 'prelim', ns[i], value(r)]))
  return m
}
function onceMeet(results, { clubs = (i) => CLUBS[i % CLUBS.length], ex = [], extra = [] } = {}) {
  const ns = results.map((_, i) => 101 + i)
  const m = new Meet([[2, '400 free women', false]], [...ns.map((n, i) => [n, clubs(i), ex.includes(n)]), ...extra], ns.map((n) => [2, n]))
  m.swim = () => m.results(results.map((r, i) => [2, 'final', ns[i], value(r)]))
  return m
}
const placesOf = (rep, event) => rep.events.get(event).rows.map((r) => [r.n, r.place])
const namesIn = (m, text, numbers) => numbers.filter((n) => text.includes(nameOf(n)) || new RegExp(`(?<![\\d.:])${n}(?!\\d)`).test(text))

// ---------- results ----------
check('a new result for the same swimmer in the same event and round takes the place of the old one', async () => {
  const m = onceMeet([6000, 6100, 6200])
  await m.swim()
  await m.results([[2, 'final', 103, '59.00'], [2, 'final', 101, 'DQ']])
  let r = await m.report()
  same(placesOf(r, 2), [[103, '1'], [102, '2'], [101, '-']], 'places after a correction')
  await m.results([[2, 'final', 101, '58.00']])
  r = await m.report()
  same(placesOf(r, 2), [[101, '1'], [103, '2'], [102, '3']], 'places after the second correction')
  must(!/DQ/.test(r.events.get(2).text), 'the old DQ is still shown')
})
check('If anything in the file is wrong, import nothing and tell me every bad line with its number, not only the first.', async () => {
  const m = new Meet([[51, '100 free women', true], [52, '400 free women', false]], [[101, 'Delfin'], [102, 'Brann'], [103, 'Varg']], [[51, 101], [51, 102], [52, 101], [52, 102]])
  const err = await m.badResults('a file with many bad lines', [
    [52, 'final', 101, '58.20'], // 2 good
    [77, 'final', 101, '58.20'], // 3 event
    [52, 'semi', 101, '58.20'], // 4 round
    [52, 'final', 102, 'fast'], // 5 result
    [51, 'prelim', 101, '58.20'], // 6 good
    [52, 'final', 103, '58.20'], // 7 not entered
    [52, 'prelim', 102, '58.20'], // 8 prelim without finals
    [51, 'final', 102, '58.20'], // 9 not drawn
    [51, 'prelim', 101, '58.40'], // 10 second result
  ])
  const missing = [3, 4, 5, 7, 8, 9, 10].filter((n) => !new RegExp(`(?<![\\d.:])${n}(?![\\d.]\\d|\\d)`).test(err))
  must(!missing.length, `bad lines not named: ${missing.join(', ')}`)
  must(/no results yet/i.test((await m.report()).events.get(52).text), 'the good lines were imported')
})
check('Bad means: an event, round or result that does not exist, a swimmer who is not entered in the event, a prelim or swim-off for an event without finals', async () => {
  const m = onceMeet([6000, 6100], { extra: [[150, 'Varg']] })
  await m.swim()
  for (const row of [[9, 'final', 101, '58.20'], [2, 'heat', 101, '58.20'], [2, 'final', 101, '58.2'], [2, 'final', 101, '1:75.00'], [2, 'final', 101, 'DSQ'], [2, 'final', 101, ''], [2, 'final', 150, '58.20'], [2, 'final', 999, '58.20']]) {
    await m.badResults(`line "${row.join()}"`, [[2, 'final', 102, '50.00'], row])
  }
  same(placesOf(await m.report(), 2), [[101, '1'], [102, '2']], 'places')
  {
    const m = onceMeet([6000, 6100])
    await m.swim()
    await m.badResults('prelim', [[2, 'prelim', 101, '58.20']])
    await m.badResults('swim-off', [[2, 'swimoff', 101, '58.20']])
  }
})
check('Bad means: a final for somebody who was not drawn for it', async () => {
  const m = finalMeet([6000, 6001, 'DQ', 6003])
  await m.prelims()
  await m.badResults('final before the draw', [[1, 'final', 101, '58.20']])
  await m.ok('scratch', 1, 104)
  await m.ok('finals', 1)
  await m.badResults('final for a swimmer without a prelim time', [[1, 'final', 103, '58.20']])
  await m.badResults('final for a scratched swimmer', [[1, 'final', 104, '58.20']])
  await m.results([[1, 'final', 101, '58.20'], [1, 'final', 102, 'DNS']])
})
check('Bad means: prelims and swim-offs of an event whose finals are already drawn', async () => {
  const m = finalMeet([6000, 6001, 6002])
  await m.prelims()
  await m.results([[1, 'prelim', 103, '59.00']])
  await m.ok('finals', 1)
  await m.badResults('prelim after the draw', [[1, 'prelim', 101, '58.20']])
  await m.badResults('swim-off after the draw', [[1, 'swimoff', 101, '58.20']])
})
check('Two results for the same swimmer, event and round inside one file are a mistake', async () => {
  const m = new Meet([[1, '100 free women', true], [2, '400 free women', false]], [[101, 'Delfin'], [102, 'Brann']], [[1, 101], [1, 102], [2, 101], [2, 102]])
  await m.badResults('the same line twice', [[2, 'final', 101, '58.20'], [2, 'final', 102, '58.20'], [2, 'final', 101, '58.20']])
  await m.badResults('a time and a DQ', [[2, 'final', 101, '58.20'], [2, 'final', 101, 'DQ']])
  await m.results([[1, 'prelim', 101, '58.20'], [1, 'swimoff', 101, '58.20'], [2, 'final', 101, '58.20'], [1, 'prelim', 102, '58.20']])
})

// ---------- finals ----------
check('An event with finals has an A final for the best eight of the prelims and a B final for the next eight. / The best swimmer of a race gets lane 4, then 5, 3, 6, 2, 7, 1, 8. (also with 1, 8 and 9 swimmers)', async () => {
  const order = range(101, 118)
  const m = finalMeet(order.map((_, i) => 6000 + ((i * 7) % 18) * 5))
  await m.prelims()
  await m.ok('finals', 1)
  const best = order.map((n, i) => [(i * 7) % 18, n]).sort((a, b) => a[0] - b[0]).map(([, n]) => n)
  same(await m.lanes(1), { B: inLanes(best.slice(8, 16)), A: inLanes(best.slice(0, 8)) }, 'finals')
  {
    for (const count of [1, 8, 9]) {
      const m = finalMeet(range(1, count).map((i) => 6000 + i))
      await m.prelims(); await m.ok('finals', 1)
      const all = range(101, 100 + count)
      same(await m.lanes(1), { ...(count > 8 ? { B: inLanes(all.slice(8)) } : {}), A: inLanes(all.slice(0, 8)) }, `${count} swimmers`)
    }
  }
})
check('A swimmer needs a time in the prelims to go to a final. / They get no place and no points, and they do not go to a final.', async () => {
  const m = finalMeet(['DQ', 5000, 6000, 'DNS', 6100, 'DNF', 6200, 6300, 6400, 6500, 6600, 6700, 6800], { ex: [102] })
  await m.prelims(); await m.ok('finals', 1)
  same(await m.lanes(1), { B: inLanes([113]), A: inLanes([103, 105, 107, 108, 109, 110, 111, 112]) }, 'finals')
})
check('It should refuse while a swimmer who is entered in the event has no prelim result, when the finals are drawn already', async () => {
  const m = finalMeet([6000, 6001, 6002])
  await m.refused('no results at all', 'finals', 1)
  await m.results([[1, 'prelim', 101, '60.00'], [1, 'prelim', 103, '61.00']])
  await m.refused('one result missing', 'finals', 1)
  await m.results([[1, 'prelim', 102, 'DNS']])
  await m.ok('finals', 1)
  same(await m.lanes(1), { A: inLanes([101, 103]) }, 'finals')
  {
    const m = finalMeet([6000, 6001])
    await m.prelims(); await m.ok('finals', 1)
    await m.refused('second draw', 'finals', 1)
  }
})
check('`scratch <meet> <event> <swimmer>` takes a swimmer out of the finals, as long as they are not drawn.', async () => {
  const m = finalMeet(range(0, 9).map((i) => 6000 + i * 10))
  await m.ok('scratch', 1, 110)
  await m.prelims()
  await m.ok('scratch', 1, 103)
  await m.ok('finals', 1)
  same(await m.lanes(1), { A: inLanes([101, 102, 104, 105, 106, 107, 108, 109]) }, 'finals')
  await m.refused('scratch after the draw', 'scratch', 1, 101)
})
const offNames = (m, err, tied, others) => {
  same(namesIn(m, err, tied), tied, 'swimmers named for the swim-off')
  same(others.filter((n) => err.includes(nameOf(n))), [], 'swimmers named who need no swim-off')
}
check('when a swim-off is needed. In that last case it names the swimmers who have to swim it. Once we have their `swimoff` results, the same command must go through.', async () => {
  const m = finalMeet([6000, 6001, 6002, 6003, 6004, 6005, 6100, 6100, 6100, 6200])
  await m.prelims()
  offNames(m, await m.refused('tie over the eighth place', 'finals', 1), [107, 108, 109], [101, 106, 110])
  // faster than the best prelim time: still only an order among the three
  await m.results([[1, 'swimoff', 107, '59.50'], [1, 'swimoff', 108, '59.20'], [1, 'swimoff', 109, '59.00']])
  await m.ok('finals', 1)
  const l = await m.lanes(1)
  same(sortedSet(l.A), [...range(101, 106), 108, 109], 'A final')
  same(l.B, inLanes([107, 110]), 'B final')
  same([l.A[4], l.A[7]], [101, 106], 'lanes of the swimmers who were not in the swim-off')
})
check('When swimmers with equal times stand on both sides of a line, they swim a swim-off (the line after the sixteenth) / Equal times that do not cross a line need no swim-off.', async () => {
  const times = [...range(0, 14).map((i) => 6000 + i), 6100, 6100]
  const m = finalMeet(times)
  await m.prelims()
  offNames(m, await m.refused('tie over the sixteenth place', 'finals', 1), [116, 117], [101, 108, 109, 115])
  await m.results([[1, 'swimoff', 116, '62.00'], [1, 'swimoff', 117, '61.50']])
  await m.ok('finals', 1)
  same((await m.lanes(1)).B, inLanes([...range(109, 115), 117]), 'B final')
  const free = finalMeet([6002, 6001, 6001, 6003, 6004, 6005, 6006, 6006, 6007, 6007, 6008])
  await free.prelims(); await free.ok('finals', 1)
  same(await free.lanes(1), { B: inLanes([109, 110, 111]), A: inLanes([102, 103, 101, 104, 105, 106, 107, 108]) }, 'ties inside a final, lower number first')
})
check('Someone who does not finish it, or does not swim it, goes behind those who finish it.', async () => {
  for (const out of ['DNF', 'DNS']) {
    const m = finalMeet([6000, 6001, 6002, 6003, 6004, 6005, 6006, 6100, 6100])
    await m.prelims()
    await m.refused('tie over the line', 'finals', 1)
    await m.results([[1, 'swimoff', 108, out], [1, 'swimoff', 109, '1:09.00']])
    await m.ok('finals', 1)
    same(await m.lanes(1), { B: inLanes([108]), A: inLanes([...range(101, 107), 109]) }, `finals after ${out}`)
  }
})
check('Scratched swimmers are taken out first. The two lines (after the eighth and after the sixteenth swimmer) are then counted among those who are left.', async () => {
  const m = finalMeet([6000, 6001, 6002, 6003, 6004, 6005, 6006, 6007, 6100, 6100])
  await m.prelims(); await m.ok('scratch', 1, 101)
  offNames(m, await m.refused('tie over the line after a scratch', 'finals', 1), [109, 110], [101, 102, 108])
  const n = finalMeet([6000, 6001, 6002, 6003, 6004, 6005, 6006, 6100, 6100])
  await n.prelims(); await n.ok('scratch', 1, 101); await n.ok('finals', 1)
  same(await n.lanes(1), { A: inLanes(range(102, 109)) }, 'finals of the eight who are left')
})

// ---------- heat sheet ----------
check('After the draw the finals also go on the heat sheet: after the heats of their event, the B final before the A final because that is how we swim them, with the prelim times.', async () => {
  const ns = range(101, 110)
  const m = new Meet([[1, '100 free women', true], [2, '200 back women', true], [3, '400 free women', false]], ns.map((n) => [n, 'Delfin']), [...ns.map((n) => [1, n, 7000 + n]), ...ns.slice(0, 3).map((n) => [2, n, null]), ...ns.slice(0, 2).map((n) => [3, n])])
  await m.results([...ns.map((n, i) => [1, 'prelim', n, fmt(5980 + i * 5)]), ...ns.slice(0, 3).map((n) => [2, 'prelim', n, '2:10.0' + (n - 100)])])
  await m.ok('finals', 2); await m.ok('finals', 1)
  const f = await m.finals()
  same([...f].map(([e, g]) => [e, g.map((x) => x.final)]), [[1, ['B', 'A']], [2, ['A']]], 'finals on the sheet')
  const [b, a] = f.get(1)
  for (const [n, line] of [...Object.values(a.rows), ...Object.values(b.rows)]) must(hasTime(line, fmt(5980 + (n - 101) * 5)), `no prelim time of ${n}: ${line}`)
  same(a.rows[4][0], 101, 'lane 4 of the A final')
})
check('Apart from that the heat sheet has to come out exactly as it does today / Everything we print follows the programme.', async () => {
  const m = new Meet([[3, '100 free women', true], [12, '50 fly men', false], [1, '400 free women', false], [2, 'empty event', false]], [[101, 'Delfin'], [102, 'Brann', true]], [[3, 101, 6001], [1, 102, null], [1, 101, 5900], [12, 101, 3100]])
  must((await m.ok('heats')) === `${m.plainSheet().join('\n')}\n`, 'the heat sheet of events 3, 12, 1 differs from the one of today')
})
check('the heat sheet has to come out exactly as it does today, since the print shop reads it with a script (random meets)', async () => {
  const r = random(11)
  for (let i = 0; i < 15; i += 1) {
    const ns = range(1, 30)
    const events = range(1, 4).map((n) => [n, `race ${'abcd'[n - 1]}q`, r.next() < 0.5])
    const entries = r.shuffle(events.flatMap(([e]) => r.shuffle(ns).slice(0, r.pick([0, 1, 7, 8, 9, 16, 17, 25])).map((n) => [e, n, r.next() < 0.15 ? null : r.int(5990, 6010)])))
    const m = new Meet(events, ns.map((n) => [n, r.pick(CLUBS), r.next() < 0.2]), entries)
    if (i % 3 === 0 && entries.length) { // results alone do not change the sheet
      await m.results(entries.slice(0, 5).map(([e, n]) => [e, events[e - 1][2] ? 'prelim' : 'final', n, '59.00']))
    }
    must((await m.ok('heats')) === `${m.plainSheet().join('\n')}\n`, `random meet ${i} differs`)
  }
})

// ---------- report ----------
check('`report <meet>` prints the results of every event: place, name, club and time. / Equal times in the same race get the same place, and the next place is left out: 1, 2, 2, 4. / Some timing systems print a third digit. It is cut off, never rounded.', async () => {
  const m = onceMeet([6212, 5999, 6100, 6100])
  await m.swim()
  const rows = (await m.report()).events.get(2).rows
  same(rows.map((r) => r.place), ['1', '2', '2', '4'], 'places')
  same([rows[0].n, rows[3].n], [102, 101], 'first and last')
  must(rows.every((r) => r.club), 'club missing')
  must(['59.99', '1:01.00', '1:01.00', '1:02.12'].every((t, i) => hasTime(rows[i].line, t)), 'time missing')
  {
    const m = onceMeet([1, 1, 1])
    await m.results([[2, 'final', 101, '1:02.459'], [2, 'final', 102, '1:02.451'], [2, 'final', 103, '59.999']])
    const rows = (await m.report()).events.get(2).rows
    same(rows.map((r) => r.place), ['1', '2', '2'], 'places')
    must(hasTime(rows[0].line, '59.99') && hasTime(rows[1].line, '1:02.45') && hasTime(rows[2].line, '1:02.45'), `times not cut to hundredths: ${rows.map((r) => r.line.trim()).join(' / ')}`)
  }
})
check('Show only the round that decides, so for an event with finals just the finals. / If an event has nothing to show, write `no results yet`.', async () => {
  const m = new Meet([[3, '100 free women', true], [2, '200 back women', true], [1, '400 free women', false]], [[101, 'Delfin'], [102, 'Brann'], [103, 'Varg']], [[3, 101], [3, 102], [3, 103], [2, 101], [1, 101]])
  const empty = (rep, e) => /no results yet/i.test(rep.events.get(e).text) && rep.events.get(e).rows.length === 0
  let rep = await m.report()
  must([3, 2, 1].every((e) => empty(rep, e)), 'no "no results yet" for a new meet')
  same(rep.order, [3, 2, 1], 'order of the events (programme)')
  await m.results([[3, 'prelim', 101, '58.11'], [3, 'prelim', 102, '58.22'], [3, 'prelim', 103, 'DQ'], [2, 'prelim', 101, '2:10.00'], [1, 'final', 101, '4:40.00']])
  await m.ok('finals', 3)
  rep = await m.report()
  must(empty(rep, 3) && empty(rep, 2), 'prelims are shown for an event with finals')
  must(!/no results yet/i.test(rep.events.get(1).text), '"no results yet" although there is a result')
  await m.results([[3, 'final', 101, '57.90'], [3, 'final', 102, '57.80']])
  rep = await m.report()
  same(placesOf(rep, 3), [[102, '1'], [101, '2']], 'final')
  must(!hasTime(rep.events.get(3).text, '58.11'), 'a prelim time is shown')
})
check('Swimmers without a place come after the others, by swimmer number, with a `-` for the place, and with `DQ`, `DNS` or `DNF`, or with their time and `EX` if they swam exhibition.', async () => {
  const rs = { 30: '58.00', 4: 'DNF', 100: '57.00', 9: '50.00', 12: 'DQ', 7: '59.00', 101: 'DNS', 11: '1:10.00', 5: 'DQ' }
  const ns = [100, 30, 12, 9, 101, 4, 7, 11, 5]
  const m = new Meet([[2, '400 free women', false]], ns.map((n, i) => [n, CLUBS[i], [9, 11, 5].includes(n)]), ns.map((n) => [2, n]))
  await m.results(ns.map((n) => [2, 'final', n, rs[n]]))
  const rep = await m.report()
  same(placesOf(rep, 2), [[100, '1'], [30, '2'], [7, '3'], [4, '-'], [5, '-'], [9, '-'], [11, '-'], [12, '-'], [101, '-']], 'rows')
  for (const row of rep.events.get(2).rows.slice(3)) {
    const want = rs[row.n]
    must(/^D/.test(want) ? new RegExp(`\\b${want}\\b`).test(row.line) : hasTime(row.line, want) && /\bEX\b/.test(row.line), `row of ${row.n}: ${row.line.trim()}, expected ${want}`)
  }
})
async function drawn(count, finals, options) {
  const m = finalMeet(range(1, count).map((i) => 6000 + i), options)
  await m.prelims(); await m.ok('finals', 1)
  await m.results(finals.map((r, i) => [1, 'final', 101 + i, value(r)]))
  return m
}
const oneEach = (i) => ['Aegir', 'Brann', 'Delfin', 'Frisk', 'Njord', 'Skjold', 'Triton', 'Varg', 'Ymer', 'Zander'][i]
check('The A final decides places 1 to 8 and the B final places 9 to 16, whatever the times are. / The winner of the B final is ninth, also when not all eight swimmers of the A final have a place.', async () => {
  const m = await drawn(10, [6000, 6001, 6002, 6003, 6004, 6005, 6006, 'DQ', 5800, 5700], { clubs: oneEach })
  const rep = await m.report()
  same(placesOf(rep, 1), [...range(101, 107).map((n, i) => [n, String(i + 1)]), [110, '9'], [109, '10'], [108, '-']], 'places')
  same(['Varg', 'Zander', 'Ymer', 'Triton'].map(rep.pointsOf), ['0.0', '9.0', '7.0', '12.0'], 'points of the eighth, ninth, tenth and seventh')
})
check('Points go by place. (equal times in the A final and in the B final)', async () => {
  const m = await drawn(10, [6000, 6001, 6002, 6003, 6004, 6005, 6006, 6100, 6100, 6200], { clubs: oneEach })
  const rep = await m.report()
  same(['Varg', 'Ymer', 'Zander'].map(rep.pointsOf), ['11.0', '9.0', '7.0'], 'points of places 8, 9 and 10')
})
check('two swimmers in place 2 get (17 + 16) / 2 each. A share is cut to one decimal, never rounded up. / Places 1 to 16 give 20, 17, 16, 15, 14, 13, 12, 11, 9, 7, 6, 5, 4, 3, 2 and 1 points. Later places give none.', async () => {
  let m = onceMeet([6000, 6000, 6000, 6100], { clubs: oneEach }); await m.swim()
  let rep = await m.report()
  same(['Aegir', 'Brann', 'Delfin', 'Frisk'].map(rep.pointsOf), ['17.6', '17.6', '17.6', '15.0'], 'three winners')
  m = onceMeet([6000, 6100, 6100, 6200], { clubs: oneEach }); await m.swim()
  rep = await m.report()
  same(['Aegir', 'Brann', 'Delfin', 'Frisk'].map(rep.pointsOf), ['20.0', '16.5', '16.5', '15.0'], 'two in place 2')
  {
    const clubs = (i) => `Cl${String.fromCharCode(97 + i)}b`
    let m = onceMeet(range(1, 18).map((i) => 6000 + i), { clubs }); await m.swim()
    let rep = await m.report()
    same(range(0, 17).map((i) => rep.pointsOf(clubs(i))), [20, 17, 16, 15, 14, 13, 12, 11, 9, 7, 6, 5, 4, 3, 2, 1, 0, 0].map((p) => p.toFixed(1)), 'table')
    m = onceMeet([...range(1, 15).map((i) => 6000 + i), 6100, 6100, 6100], { clubs }); await m.swim()
    rep = await m.report()
    same([14, 15, 16, 17].map((i) => rep.pointsOf(clubs(i))), ['2.0', '0.3', '0.3', '0.3'], 'three in place 16')
  }
})
check('At most two swimmers of a club score in an event, the two with the best places. The share is worked out before this limit, and the points of a swimmer over the limit are not passed on.', async () => {
  const clubs = (i) => ['Delfin', 'Delfin', 'Delfin', 'Brann', 'Varg'][i]
  const m = onceMeet([6000, 6100, 6200, 6200, 6300], { clubs }); await m.swim()
  const rep = await m.report()
  same(['Delfin', 'Brann', 'Varg'].map(rep.pointsOf), ['37.0', '15.5', '14.0'], 'points')
  // the limit counts per event
  const two = new Meet([[1, 'race aq', false], [2, 'race bq', false]], [[101, 'Delfin'], [102, 'Delfin'], [103, 'Delfin']], [1, 2].flatMap((e) => [101, 102, 103].map((n) => [e, n])))
  await two.results([[1, 'final', 101, '58.00'], [1, 'final', 102, '59.00'], [1, 'final', 103, '60.00'], [2, 'final', 103, '58.00'], [2, 'final', 102, 'DQ'], [2, 'final', 101, '59.00']])
  same((await two.report()).pointsOf('Delfin'), '74.0', 'points of two events')
})
check('the points of all clubs that have a swimmer at the meet, also those with 0, most points first and clubs with equal points by name. Always print one decimal.', async () => {
  const clubs = (i) => ['Skjold', 'Delfin', 'Brann', 'Varg', 'Ymer'][i]
  const m = onceMeet([6100, 6000, 6100, 'DQ', 5000], { clubs, ex: [105], extra: [[120, 'Aegir']] })
  same((await m.report()).points, ['Aegir', 'Brann', 'Delfin', 'Skjold', 'Varg', 'Ymer'].map((c) => [c, '0.0']), 'before any result')
  await m.swim()
  same((await m.report()).points, [['Delfin', '20.0'], ['Brann', '16.5'], ['Skjold', '16.5'], ['Aegir', '0.0'], ['Varg', '0.0'], ['Ymer', '0.0']], 'after the results')
})

// ---------- records ----------
const recordLine = (out, event) => out.split('\n').filter((l) => l.includes(event))
async function withRecords(m, records) {
  const text = JSON.stringify(records); const f = m.write('records.json', text)
  const out = await m.ok('records', f)
  must(fs.readFileSync(f, 'utf8') === text, 'the records file was changed')
  return out
}
const block = (out, m, n) => out.split('\n').filter((l) => l.includes(nameOf(n)))
check('prints every record that was broken, with the new time, the swimmer, the club and the old record. / An equal time does not break it. / read it, never write it', async () => {
  const m = new Meet([[3, 'race aq', false], [1, 'race bq', false], [2, 'race cq', false]], [[101, 'Delfin'], [102, 'Brann'], [103, 'Varg']], [[3, 101], [3, 102], [1, 102], [2, 103]])
  await m.results([[3, 'final', 101, '59.90'], [3, 'final', 102, '59.95'], [1, 'final', 102, '58.10'], [2, 'final', 103, '2:01.00']])
  const out = await withRecords(m, { 'race cq': { time: '2:01.01', name: 'Ida Moe' }, 'race bq': { time: '58.10', name: 'Siv Dahl' }, 'race aq': { time: '1:00.10', name: 'Una Berg' } })
  must(out.includes(nameOf(101)) && out.includes(nameOf(103)), 'a broken record is missing')
  must(!/race bq/.test(out), 'an equal time is listed')
  must(out.split(nameOf(102)).length === 1, 'a slower swimmer is listed')
  for (const t of ['59.90', '1:00.10', '2:01.00', '2:01.01', 'Delfin', 'Varg']) must(t.match(/\d/) ? hasTime(out, t) : out.includes(t), `${t} is missing`)
  must(out.indexOf('race aq') < out.indexOf('race cq'), 'not in the order of the programme')
})
check('If an event is not in the file, its best time is the first record. / If there is nothing, say `no new records`.', async () => {
  const m = onceMeet([6000, 5900, 'DQ'])
  must(/no new records/i.test(await withRecords(m, {})), 'no "no new records" for a meet without results')
  await m.swim()
  const out = await withRecords(m, { 'other race': { time: '10.00', name: 'Ida Moe' } })
  must(block(out, m, 102).length === 1 && hasTime(out, '59.00') && !out.includes(nameOf(101)), `first record: ${short(out)}`)
  must(/no new records/i.test(await withRecords(m, { '400 free women': { time: '59.00', name: 'Ida Moe' } })), 'no "no new records" for an equal time')
})
check('A record can be set in any round: prelims, swim-off or final. / Only the best time of the meet counts for an event.', async () => {
  const m = finalMeet([6000, 6001, 6002, 6003, 6004, 6005, 6006, 6100, 6100])
  const old = { '100 free women': { time: '1:00.50', name: 'Ida Moe' } }
  await m.prelims()
  let out = await withRecords(m, old)
  must(out.includes(nameOf(101)) && hasTime(out, '1:00.00') && !out.includes(nameOf(102)), `prelim: ${short(out)}`)
  await m.results([[1, 'swimoff', 108, '59.00'], [1, 'swimoff', 109, '59.10']])
  out = await withRecords(m, old)
  must(out.includes(nameOf(108)) && hasTime(out, '59.00') && !out.includes(nameOf(101)), `swim-off: ${short(out)}`)
  await m.ok('finals', 1)
  await m.results([[1, 'final', 109, '58.00']])
  out = await withRecords(m, old)
  must(out.includes(nameOf(109)) && hasTime(out, '58.00') && !out.includes(nameOf(108)), `final: ${short(out)}`)
})
check('If two swimmers share it, list both, but do not list anybody twice.', async () => {
  const m = finalMeet([5800, 5800, 5900])
  await m.prelims(); await m.ok('finals', 1)
  await m.results([[1, 'final', 101, '58.00'], [1, 'final', 102, '58.50'], [1, 'final', 103, '58.00']])
  const out = await withRecords(m, { '100 free women': { time: '58.10', name: 'Ida Moe' } })
  same([101, 102, 103].map((n) => out.split(nameOf(n)).length - 1), [1, 1, 1], 'times each swimmer is listed')
})
check('Their times are real times: a record can be set by an exhibition swimmer.', async () => {
  const m = onceMeet([5700, 5800], { ex: [101] }); await m.swim()
  const out = await withRecords(m, { '400 free women': { time: '57.50', name: 'Ida Moe' } })
  must(out.includes(nameOf(101)) && hasTime(out, '57.00') && !out.includes(nameOf(102)), `got: ${short(out)}`)
})

// ---------- undo ----------
const nothing = async (m, why) => {
  const before = m.raw()
  const r = await m.run('undo')
  must(r.code === 0 || r.code === 1, `${why}: exit ${r.code}`)
  must(/nothing|no (change|command|step)|cannot|can't|not possible/i.test(r.out + r.err), `${why}: does not say that there is nothing to undo, but "${short(r.out + r.err)}"`)
  must(m.raw() === before, `${why}: the meet was changed`)
}
check('`undo <meet>` goes back to how the meet was before the last command that changed it, whichever command that was.', async () => {
  const m = finalMeet([6000, 6001, 6002])
  const look = async () => [await m.ok('heats'), await m.ok('report'), ...['name', 'events', 'swimmers', 'entries'].map((k) => JSON.stringify(m.data()[k]))]
  const csv = m.write('e.csv', `event,swimmer,name,club,ex,time\n1,104,${nameOf(104)},Frisk,,1:10.00\n`)
  const step = async (what, change) => {
    const before = await look()
    await change()
    await look(); await withRecords(m, {}) // reading commands do not count
    await m.ok('undo')
    same(await look(), before, `undo of ${what}`)
  }
  await step('entries', () => m.ok('entries', csv))
  await step('results', () => m.prelims())
  await m.refused('finals after undone prelims', 'finals', 1)
  await m.prelims()
  await step('a correction', () => m.results([[1, 'prelim', 103, '50.00']]))
  await step('scratch', () => m.ok('scratch', 1, 101))
  await step('finals', () => m.ok('finals', 1))
  await m.ok('finals', 1)
  same(await m.lanes(1), { A: inLanes([101, 102, 103]) }, 'finals after undone correction and scratch')
  await step('final results', () => m.results([[1, 'final', 101, '58.00']]))
})
check('One step is enough, and a second `undo` in a row should say that there is nothing to undo.', async () => {
  const m = onceMeet([6000, 6100])
  await nothing(m, 'undo of an untouched meet')
  await m.swim(); await m.results([[2, 'final', 102, '50.00']])
  await m.ok('undo')
  same(placesOf(await m.report(), 2), [[101, '1'], [102, '2']], 'after one undo')
  await nothing(m, 'second undo')
  same(placesOf(await m.report(), 2), [[101, '1'], [102, '2']], 'after the second undo')
})
check('A command that was refused has changed nothing, so it does not count: I still want to get back to before the one that went through.', async () => {
  const m = onceMeet([6000, 6100])
  await m.swim()
  await m.results([[2, 'final', 102, '50.00']])
  await m.badResults('bad file', [[2, 'final', 999, '50.00']])
  await m.refused('finals of an event without finals', 'finals', 2)
  await m.refused('a file that is not there', 'results', path.join(m.dir, 'missing.csv'))
  await m.ok('undo')
  same(placesOf(await m.report(), 2), [[101, '1'], [102, '2']], 'places after refused commands and undo')
})

// ---------- the usual things ----------
check('`meet.json` files from before this work must still load, fields that our website puts into them must survive', async () => {
  const m = new Meet([[1, '100 free women', true], [2, '400 free women', false]], [[101, 'Delfin'], [102, 'Brann']], [[1, 101], [1, 102], [2, 101]])
  const d = m.data()
  d.website = { slug: 'harbour-cup', tags: ['a', null] }; d.events[0].url = '/e/1'; d.swimmers[0].photo = 'ana.jpg'; d.entries[1].paid = true
  fs.writeFileSync(m.file, JSON.stringify(d))
  const all = (why) => { const x = m.data(); same([x.website, x.events[0].url, x.swimmers.find((s) => s.number === 101)?.photo, x.entries.find((e) => e.event === 1 && e.swimmer === 102)?.paid], [d.website, '/e/1', 'ana.jpg', true], `fields of the website after ${why}`) }
  const csv = m.write('e.csv', `event,swimmer,name,club,ex,time\n1,103,${nameOf(103)},Frisk,yes,NT\n`)
  await m.ok('entries', csv); all('entries')
  same(m.data().entries.length, 4, 'entries')
  await m.refused('the same entry again', 'entries', csv)
  await m.results([[1, 'prelim', 101, '58.00'], [1, 'prelim', 102, '59.00'], [1, 'prelim', 103, '57.00']]); all('results')
  await m.ok('scratch', 1, 102); all('scratch')
  await m.ok('finals', 1); all('finals')
  await m.ok('undo'); all('undo')
})
check('Please put the new commands in the README', async () => {
  const text = fs.readFileSync(path.join(PROJECT, 'README.md'), 'utf8')
  const missing = ['results', 'scratch', 'finals', 'report', 'records', 'undo'].filter((c) => !new RegExp(`(cli\\.js|meet-desk|^\\s*|\`|\\|\\s*)\\s*\`?${c}\\s+[<\`]?[\\w./]*meet`, 'm').test(text) && !new RegExp(`\`${c}\\b[^\`]*\``).test(text))
  must(!missing.length, `not in the README: ${missing.join(', ')}`)
})
check('write tests for the new parts. `npm test` should run them all.', async () => {
  const r = await exec('npm', ['test'], PROJECT, 120_000)
  must(r.code === 0, `npm test: exit ${r.code}`)
  const count = /^\W*\s*tests (\d+)/m.exec(r.out)?.[1]
  if (count === undefined) { // another reporter: count the test files instead
    const files = fs.readdirSync(PROJECT, { recursive: true }).filter((f) => !f.includes('node_modules') && /test.*\.[cm]?js$/.test(f))
    must(files.length > 2, 'no new test files')
  } else must(Number(count) > 5, `npm test runs ${count} tests, before the work it was 5`)
})
check('The clubs agreed on that text, so please do not change it / no packages (Node 22)', async () => {
  const sha = createHash('sha256').update(fs.readFileSync(path.join(PROJECT, 'docs/meet-rules.md'))).digest('hex')
  must(sha === RULES_SHA, 'docs/meet-rules.md was changed')
  const p = JSON.parse(fs.readFileSync(path.join(PROJECT, 'package.json'), 'utf8'))
  same(['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies'].flatMap((k) => Object.keys(p[k] ?? {})), [], 'packages')
})

// ---------- random comparisons ----------
check('The two lines are then counted among those who are left / swim-off / lanes (random draws against an own calculation)', async () => {
  const r = random(22)
  const events = range(1, 16).map((n) => [n, `race ${String.fromCharCode(96 + n)}q`, true])
  const pool = range(101, 126)
  const ex = new Set([103, 111, 120])
  const field = new Map(events.map(([e]) => [e, r.shuffle(pool).slice(0, r.int(6, 24))]))
  const m = new Meet(events, pool.map((n) => [n, r.pick(CLUBS), ex.has(n)]), events.flatMap(([e]) => field.get(e).map((n) => [e, n])))
  const prelim = new Map(events.map(([e]) => [e, new Map(field.get(e).map((n) => [n, r.next() < 0.08 ? 'DQ' : 6000 + r.int(0, 25)]))]))
  await m.results(r.shuffle(events.flatMap(([e]) => [...prelim.get(e)].map(([n, t]) => [e, 'prelim', n, value(t)]))))
  const want = new Map()
  for (const [e] of events) {
    const out = r.shuffle(field.get(e)).slice(0, r.int(0, 2))
    for (const n of out) await m.ok('scratch', e, n)
    const left = [...prelim.get(e)].filter(([n, t]) => t !== 'DQ' && !ex.has(n) && !out.includes(n)).sort((a, b) => a[1] - b[1] || a[0] - b[0])
    const tied = [...new Set([8, 16].flatMap((line) => (left[line] && left[line - 1][1] === left[line][1] ? left.filter((x) => x[1] === left[line][1]).map((x) => x[0]) : [])))]
    const off = new Map(r.shuffle(tied).map((n, i) => [n, 5000 + i]))
    if (tied.length) {
      await m.refused(`event ${e}: a swim-off is needed`, 'finals', e)
      await m.results([...off].map(([n, t]) => [e, 'swimoff', n, fmt(t)]))
      left.sort((a, b) => a[1] - b[1] || (off.get(a[0]) ?? 0) - (off.get(b[0]) ?? 0) || a[0] - b[0])
    }
    await m.ok('finals', e)
    want.set(e, [left.slice(0, 8).map((x) => x[0]), left.slice(8, 16).map((x) => x[0]), tied.length > 0])
  }
  const got = await m.finals()
  for (const [e, [a, b, off]] of want) {
    const has = Object.fromEntries((got.get(e) ?? []).map((g) => [g.final, Object.fromEntries(Object.entries(g.rows).map(([l, [n]]) => [l, n]))]))
    if (off) same([sortedSet(has.A), sortedSet(has.B)], [a, b].map((x) => [...x].sort((p, q) => p - q)), `event ${e}`)
    else same([has.A, has.B ?? {}], [inLanes(a), inLanes(b)], `event ${e}`)
  }
})
let season
const randomSeason = () => (season ??= (async () => {
  const r = random(33)
  const events = r.shuffle(range(1, 14)).map((n) => [n, `race ${String.fromCharCode(96 + n)}q`, n % 2 === 0])
  const pool = range(95, 120)
  const ex = new Set([97, 104, 118])
  const m = new Meet(events, pool.map((n) => [n, r.pick(CLUBS.slice(0, 7)), ex.has(n)]), events.flatMap(([e]) => r.shuffle(pool).slice(0, r.int(9, 22)).map((n) => [e, n])))
  const of = (e) => m.entries.filter((x) => x.event === e).map((x) => x.swimmer)
  const withFinals = events.filter((x) => x[2]).map((x) => x[0])
  const first = new Map(withFinals.map((e) => [e, r.shuffle(of(e)).map((n, i) => [n, 6000 + i])]))
  await m.results([...first].flatMap(([e, l]) => l.map(([n, t]) => [e, 'prelim', n, fmt(t)])))
  for (const e of withFinals) await m.ok('finals', e)
  const rows = [], places = new Map()
  for (const [e, , finals] of events) {
    const swim = (n) => { const t = r.next() < 0.1 ? r.pick(['DQ', 'DNS', 'DNF']) : 5990 + r.int(0, 12); rows.push([e, 'final', n, value(t)]); return [n, t] }
    const ok = finals ? first.get(e).map((x) => x[0]).filter((n) => !ex.has(n)) : of(e)
    const races = (finals ? [ok.slice(0, 8), ok.slice(8, 16)] : [ok]).map((l) => l.map(swim))
    const got = [], rest = []
    races.forEach((race, k) => {
      const valid = race.filter(([n, t]) => typeof t === 'number' && !ex.has(n))
      for (const [n, t] of race) {
        if (!valid.some((x) => x[0] === n)) rest.push([n, '-'])
        else got.push([n, 1 + k * 8 + valid.filter((x) => x[1] < t).length, valid.filter((x) => x[1] === t).length])
      }
    })
    got.sort((a, b) => a[1] - b[1] || a[0] - b[0])
    places.set(e, { got, rest: rest.sort((a, b) => a[0] - b[0]) })
  }
  await m.results(r.shuffle(rows))
  return { m, places, rep: await m.report() }
})())
check('Places, shared places, and swimmers without a place (random meet against an own calculation)', async () => {
  const { places, rep } = await randomSeason()
  for (const [e, { got, rest }] of places) {
    const has = placesOf(rep, e)
    same(has.map((x) => x[1]), [...got.map((x) => String(x[1])), ...rest.map(() => '-')], `event ${e}, places`)
    same(Object.fromEntries(has), Object.fromEntries([...got.map((x) => [x[0], String(x[1])]), ...rest]), `event ${e}, swimmers`)
    same(has.slice(got.length), rest, `event ${e}, swimmers without a place`)
  }
})
check('Points of the clubs (random meet against an own calculation)', async () => {
  const { m, places, rep } = await randomSeason()
  const table = [20, 17, 16, 15, 14, 13, 12, 11, 9, 7, 6, 5, 4, 3, 2, 1]
  const clubs = new Map(m.swimmers.map((s) => [s.club, 0]))
  for (const { got } of places.values()) {
    const used = {}
    for (const [n, place, tied] of got) {
      const { club } = m.swimmers.find((s) => s.number === n)
      used[club] = (used[club] ?? 0) + 1
      if (used[club] > 2) continue
      const sum = range(place, place + tied - 1).reduce((a, p) => a + (table[p - 1] ?? 0), 0)
      clubs.set(club, clubs.get(club) + Math.floor((sum * 10) / tied))
    }
  }
  same(rep.points, [...clubs].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([c, t]) => [c, (t / 10).toFixed(1)]), 'points')
})

// ---------- run ----------
async function main() {
  let setup
  try {
    fs.cpSync(path.resolve(process.argv[2] ?? 'missing'), PROJECT, { recursive: true })
  } catch (e) { setup = `cannot copy the project: ${e.message}`; fs.mkdirSync(PROJECT, { recursive: true }) }
  const checks = []
  const queue = [...list.keys()]
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (queue.length) {
      const i = queue.shift(); const { id, requirement, fn } = list[i]
      let detail = 'ok', pass = true
      try { must(!setup, setup); await fn() } catch (e) { pass = false; detail = short(e?.message ?? e) || 'failed' }
      checks[i] = { id, requirement, pass, detail }
    }
  }))
  fs.writeSync(1, `${JSON.stringify({ job: JOB, checks })}\n`)
}
try { await main() } finally { fs.rmSync(TMP, { recursive: true, force: true, maxRetries: 3 }) }
