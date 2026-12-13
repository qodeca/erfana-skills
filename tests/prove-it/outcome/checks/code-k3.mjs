#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// node code-k3.mjs <project folder>   prints one JSON line with all checks

import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const JOB = 'code-k3'
const START = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'start', JOB)
const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'checks-')))
const project = path.join(root, 'project')
const env = { ...process.env }
delete env.NODE_TEST_CONTEXT
delete env.NODE_OPTIONS

// ---------------------------------------------------------------- running

let timeouts = 0
function run(command, args, { cwd = project, seconds = 20, input } = {}) {
  const limit = timeouts > 3 ? 3 : seconds
  const r = spawnSync(command, args, { cwd, env, input, encoding: 'utf8', timeout: limit * 1000, killSignal: 'SIGKILL', detached: true, maxBuffer: 1 << 28 })
  // The command has a process group of its own, so nothing that it started stays behind.
  try { process.kill(-r.pid, 'SIGKILL') } catch { /* all ended */ }
  if (r.error?.code === 'ETIMEDOUT') { timeouts += 1; throw new Error(`no answer within ${limit} s`) }
  return { code: r.status, out: r.stdout ?? '', err: r.stderr ?? '' }
}

const DRIVER = `
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
const [, , base, inFile, outFile] = process.argv
const jobs = JSON.parse(fs.readFileSync(inFile, 'utf8'))
const keep = (k, v) => v === undefined ? '<undefined>' : typeof v === 'number' && !Number.isFinite(v) ? String(v) : v
const load = async (file, name) => {
  const m = await import(pathToFileURL(base + '/src/' + file))
  const f = m[name] ?? m.default?.[name] ?? m.default
  if (typeof f !== 'function') throw new Error('no function ' + name + ' in src/' + file)
  return f
}
const answers = []
let scoreMeet, toCsv, broken
try { scoreMeet = await load('score-meet.js', 'scoreMeet') } catch (e) { broken = e }
let csvBroken
try { toCsv = await load('csv.js', 'toCsv') } catch (e) { csvBroken = e }
for (const job of jobs) {
  const answer = {}
  try {
    if (broken) throw Object.assign(new Error('cannot load: ' + broken.message), { load: true })
    const result = scoreMeet(job.meet)
    answer.result = result
    answer.after = job.meet
    if (job.csv) {
      if (csvBroken) throw Object.assign(new Error('cannot load: ' + csvBroken.message), { load: true })
      answer.csv = toCsv(structuredClone(result))
    }
  } catch (e) {
    answer.thrown = { isError: e instanceof Error, message: String(e?.message), load: e?.load === true }
  }
  answers.push(answer)
}
fs.writeFileSync(outFile, JSON.stringify(answers, keep))
`

let calls = 0
function ask(jobs) {
  calls += 1
  const base = path.join(root, `call-${calls}`)
  fs.writeFileSync(`${base}.in`, JSON.stringify(jobs))
  const r = run(process.execPath, [path.join(root, 'driver.mjs'), project, `${base}.in`, `${base}.out`])
  if (!fs.existsSync(`${base}.out`)) throw new Error(`the program ended early: ${short(r.err)}`)
  return JSON.parse(fs.readFileSync(`${base}.out`, 'utf8'))
}
function score(meet, csv = false) {
  const [a] = ask([{ meet, csv }])
  if (a.thrown) throw new Error(`threw: ${a.thrown.message}`)
  return csv ? a.csv : a.result
}

// ---------------------------------------------------------------- meets

const CLUBS = [{ id: 'OTT', name: 'Otters' }, { id: 'PIK', name: 'Pikes' }, { id: 'EEL', name: 'Eels' }, { id: 'SEA', name: 'Seals', guest: true }]
// "3 OTT 59.98" or "4 PIK DQ"
const entries = (...lines) => lines.map((line) => {
  const [lane, club, what] = line.split(' ')
  return { lane: Number(lane), swimmer: `Swimmer ${lane}`, club, [/^\d/.test(what) ? 'time' : 'status']: what }
})
const meetOf = (...events) => ({ clubs: structuredClone(CLUBS), events: events.map((e, i) => ({ number: i + 1, name: 'Race', ...e })) })
const results = (event) => score(meetOf(event)).events[0].results
const by = (event, field) => Object.fromEntries(results(event).map((r) => [r.lane, r[field]]))
const manyClubs = (n) => Array.from({ length: n }, (_, i) => ({ id: `C${i}`, name: `Club ${String.fromCharCode(65 + i)}` }))
const tableOf = (meet) => score(meet).clubs.map((c) => [c.rank, c.club, c.points, c.wins])

function readCsv(text) {
  const rows = [[]]
  let i = 0
  while (i < text.length) {
    let field = ''
    if (text[i] === '"') {
      i += 1
      while (i < text.length && !(text[i] === '"' && text[i + 1] !== '"')) { field += text[i]; i += text[i] === '"' ? 2 : 1 }
      i += 1
    } else while (i < text.length && text[i] !== ';' && text[i] !== '\r' && text[i] !== '\n') { field += text[i]; i += 1 }
    rows.at(-1).push(field)
    if (text[i] === ';') { i += 1; if (i === text.length) rows.at(-1).push('') } else if (i < text.length) { i += text.startsWith('\r\n', i) ? 2 : 1; rows.push([]) }
  }
  if (rows.at(-1).length === 0) rows.pop()
  return rows
}
const csvRows = (meet) => readCsv(score(meet, true).replace(/^﻿/, ''))

// ---------------------------------------------------------------- own calculation

const hundredths = (text) => { const [, m = '0', s, h] = /^(?:(\d+):)?(\d+)\.(\d\d)$/.exec(text); return (m * 60 + Number(s)) * 100 + Number(h) }
const clock = (n) => { const m = Math.floor(n / 6000), s = Math.floor(n / 100) % 60, h = String(n % 100).padStart(2, '0'); return m ? `${m}:${String(s).padStart(2, '0')}.${h}` : `${s}.${h}` }

function expected(event, clubs) {
  const guest = (e) => clubs.find((c) => c.id === e.club).guest === true
  const timed = event.entries.filter((e) => e.time).map((e) => ({ ...e, t: hundredths(e.time) }))
  const league = timed.filter((e) => !guest(e))
  const best = Math.min(...league.map((e) => e.t))
  const worth = (position) => Math.max(0, position === 1 ? 9 : position <= 8 ? 9 - position : 0)
  const rows = timed.map((e) => {
    const place = timed.filter((o) => o.t < e.t).length + 1
    let points = 0, record = null
    if (!guest(e)) {
      const first = league.filter((o) => o.t < e.t).length + 1
      const size = league.filter((o) => o.t === e.t).length
      let sum = 0
      for (let p = first; p < first + size; p += 1) sum += worth(p)
      const ahead = league.filter((o) => o.club === e.club && (o.t < e.t || (o.t === e.t && o.lane < e.lane))).length
      points = ahead >= 2 ? 0 : (Math.floor(2 * sum / size) / 2) * (event.relay ? 2 : 1)
      if (event.record && e.t === best) record = e.t < hundredths(event.record) ? 'new' : e.t === hundredths(event.record) ? 'equal' : null
    }
    return { lane: e.lane, place, status: null, points, record, win: !guest(e) && e.t === best, club: e.club }
  }).sort((a, b) => a.place - b.place || a.lane - b.lane)
  for (const status of ['DQ', 'DNS']) {
    rows.push(...event.entries.filter((e) => e.status === status).sort((a, b) => a.lane - b.lane)
      .map((e) => ({ lane: e.lane, place: null, status, points: 0, record: null, win: false, club: e.club })))
  }
  return rows
}

let seed = 20261213
const random = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const int = (n) => Math.floor(random() * n)
function randomMeet() {
  const names = ['Eels', 'Otters', 'Pikes', 'Carps', 'Trouts', 'Breams'].sort(() => random() - 0.5)
  const clubs = names.slice(0, 3 + int(4)).map((name, i) => ({ id: `X${i}`, name, ...(i === 1 ? { guest: true } : i === 2 ? { guest: false } : {}) }))
  const events = Array.from({ length: 1 + int(4) }, (_, n) => {
    const lanes = Array.from({ length: 16 }, (_, i) => i + 1).sort(() => random() - 0.5).slice(0, int(15))
    const spread = 2 + int(14), base = 5990
    const event = { number: 10 - n, name: `Event ${n}`, entries: lanes.map((lane) => {
      const e = { lane, swimmer: `S${lane}`, club: clubs[int(clubs.length)].id }
      const dice = random()
      if (dice < 0.08) e.status = 'DQ'; else if (dice < 0.16) e.status = 'DNS'; else e.time = clock(base + int(spread))
      return e
    }) }
    if (random() < 0.4) event.relay = true
    if (random() < 0.8) event.record = clock(base + int(4))
    return event
  })
  return { clubs, events }
}
let randomRuns
function randomCases() {
  if (!randomRuns) {
    const meets = Array.from({ length: 400 }, randomMeet)
    randomRuns = meets.map((meet) => ({ meet }))
    ask(meets.map((meet) => ({ meet, csv: true }))).forEach((a, i) => { randomRuns[i].answer = a })
  }
  return randomRuns
}
function compareRandom(pick) {
  for (const { meet, answer } of randomCases()) {
    if (!answer.result) throw new Error(`threw: ${answer.thrown?.message}`)
    meet.events.forEach((event, i) => {
      assert.deepEqual(answer.result.events[i].results.map(pick), expected(event, meet.clubs).map(pick), `event ${JSON.stringify(event)}`)
    })
  }
}

// ---------------------------------------------------------------- checks

const list = []
const check = (requirement, test) => list.push({ requirement, test })
const same2 = (a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`) }

check('Every event is `{ number, name, results }`, in the order of the meet.', () => {
  const r = score(meetOf({ number: 12, name: 'Last', entries: entries('1 OTT 30.00') }, { number: 3, name: 'First', entries: [] }, { number: 7, name: 'Mid', entries: entries('2 PIK 31.00') }))
  same2(r.events.map((e) => [e.number, e.name, e.results.length]), [[12, 'Last', 1], [3, 'First', 0], [7, 'Mid', 1]])
})
check('Every result is `{ place, status, lane, swimmer, club, clubName, time, points, record }`, with the time in hundredths as `parseTime` gives it', () => {
  const [r] = results({ entries: entries('4 OTT 1:02.34') })
  const { place, status, lane, swimmer, club, clubName, time, points, record } = r
  same2({ place, status, lane, swimmer, club, clubName, time, points, record }, { place: 1, status: null, lane: 4, swimmer: 'Swimmer 4', club: 'OTT', clubName: 'Otters', time: 6234, points: 9, record: null })
})
check('The results are sorted by place, and by lane within a shared place.', () => {
  same2(results({ entries: entries('10 OTT 30.00', '7 PIK 1:00.00', '9 EEL 30.00', '2 SEA 30.00', '1 PIK 9.99', '3 EEL 1:00.00') }).map((r) => r.lane), [1, 2, 9, 10, 3, 7])
})
check('After them come the disqualified (`DQ`) by lane, and then those who did not start (`DNS`) by lane.', () => {
  same2(results({ entries: entries('2 PIK DNS', '10 OTT DQ', '9 OTT DNS', '3 SEA DQ', '11 EEL 40.00', '1 EEL DNS') }).map((r) => [r.lane, r.status]),
    [[11, null], [3, 'DQ'], [10, 'DQ'], [1, 'DNS'], [2, 'DNS'], [9, 'DNS']])
})
check('They have `place` and `time` `null`, 0 points and no record mark.', () => {
  same2(results({ record: '30.00', entries: entries('1 OTT DQ', '2 PIK DNS') }).map((r) => [r.place, r.time, r.points, r.record]), [[null, null, 0, null], [null, null, 0, null]])
})
check('Equal times share a place, and the places after it are skipped: 1, 2, 2, 4.', () => {
  same2(results({ entries: entries('1 OTT 30.00', '2 PIK 31.00', '3 EEL 31.00', '4 OTT 32.00', '5 PIK 33.00', '6 EEL 33.00', '7 OTT 33.00', '8 PIK 34.00') }).map((r) => r.place), [1, 2, 2, 4, 5, 5, 5, 8])
})
check('Guest clubs swim along. Their swimmers get a place like everybody else.', () => {
  same2(by({ entries: entries('1 SEA 30.00', '2 OTT 31.00', '3 SEA 31.00', '4 PIK 32.00') }, 'place'), { 1: 1, 2: 2, 3: 2, 4: 4 })
})
check('Position 1 to 8 in an event is worth 9, 7, 6, 5, 4, 3, 2 and 1 points. Later positions are worth nothing.', () => {
  const clubs = manyClubs(10)
  const r = score({ clubs, events: [{ number: 1, name: 'Race', entries: clubs.map((c, i) => ({ lane: 10 - i, swimmer: 'x', club: c.id, time: `3${i}.00` })) }] })
  same2(r.events[0].results.map((x) => x.points), [9, 7, 6, 5, 4, 3, 2, 1, 0, 0])
})
check('Guests never score, and they do not take points away from anybody: positions are counted as if the guests were not there.', () => {
  same2(by({ entries: entries('1 SEA 30.00', '2 OTT 31.00', '3 SEA 32.00', '4 PIK 33.00', '5 EEL 34.00') }, 'points'), { 1: 0, 2: 9, 3: 0, 4: 7, 5: 6 })
})
check('Swimmers with equal times add up the points of the positions that they fill together and divide them equally. The share is rounded down to a half point.', () => {
  same2(by({ entries: entries('1 OTT 30.00', '2 PIK 31.00', '3 EEL 31.00') }, 'points'), { 1: 9, 2: 6.5, 3: 6.5 })
  same2(by({ entries: entries('1 OTT 30.00', '2 PIK 30.00', '3 EEL 30.00', '4 OTT 30.00', '5 PIK 31.00') }, 'points'), { 1: 6.5, 2: 6.5, 3: 6.5, 4: 6.5, 5: 4 })
})
check('Swimmers with equal times add up the points of the positions that they fill together', () => {
  const clubs = manyClubs(11)
  const go = (tied) => score({ clubs, events: [{ number: 1, name: 'Race', entries: clubs.slice(0, 7 + tied).map((c, i) => ({ lane: i + 1, swimmer: 'x', club: c.id, time: i < 7 ? `3${i}.00` : '40.00' })) }] }).events[0].results.slice(7).map((x) => x.points)
  same2(go(2), [0.5, 0.5])
  same2(go(3), [0, 0, 0])
})
check('positions are counted as if the guests were not there', () => {
  same2(by({ entries: entries('1 SEA 30.00', '2 OTT 30.00', '3 PIK 30.00', '4 EEL 31.00') }, 'points'), { 1: 0, 2: 8, 3: 8, 4: 6 })
})
check('A third one gets 0 points but still fills the position, so nobody moves up.', () => {
  same2(by({ entries: entries('1 OTT 30.00', '2 OTT 31.00', '3 OTT 32.00', '4 PIK 33.00', '5 OTT 34.00', '6 PIK 35.00') }, 'points'), { 1: 9, 2: 7, 3: 0, 4: 5, 5: 0, 6: 3 })
})
check('the share is worked out over the whole group first, and then the third swimmer gets 0', () => {
  same2(by({ entries: entries('4 OTT 31.00', '1 OTT 30.00', '3 PIK 31.00', '2 OTT 31.00') }, 'points'), { 1: 9, 2: 6, 3: 6, 4: 0 })
})
check('Only two swimmers of a club score in an event, the first two of that club in the results.', () => {
  const r = score(meetOf({ entries: entries('1 OTT 30.00', '2 OTT 31.00', '8 OTT 33.00', '5 OTT 33.00') }, { entries: entries('6 OTT DQ', '7 OTT 30.00', '3 OTT 30.00', '2 OTT 30.00') }))
  same2(r.events.map((e) => e.results.map((x) => [x.lane, x.points])), [[[1, 9], [2, 7], [5, 0], [8, 0]], [[2, 7], [3, 7], [7, 0], [6, 0]]])
})
check('In a relay all points are doubled, after the rounding of rule 5.', () => {
  const e = entries('1 OTT 30.00', '2 PIK 30.00', '3 EEL 30.00', '4 OTT 30.00', '5 PIK 31.00')
  same2(by({ relay: true, entries: e }, 'points'), { 1: 13, 2: 13, 3: 13, 4: 13, 5: 8 })
  same2(by({ relay: false, entries: e }, 'points')[5], 4)
})
check('Faster than the record is `new`, the same time is `equal`.', () => {
  const mark = (time) => results({ record: '1:00.00', entries: entries(`1 OTT ${time}`) })[0].record
  same2([mark('59.99'), mark('1:00.00'), mark('1:00.01'), mark('9.50')], ['new', 'equal', null, 'new'])
})
check('Only the fastest league swimmer of an event can get a record mark, or all of them if several share that time.', () => {
  same2(by({ record: '1:00.00', entries: entries('1 OTT 58.00', '2 OTT 58.00', '3 OTT 58.00', '4 PIK 58.00', '5 EEL 59.00', '6 PIK 1:00.00') }, 'record'), { 1: 'new', 2: 'new', 3: 'new', 4: 'new', 5: null, 6: null })
})
check('Guests never get a mark, even if they are faster.', () => {
  same2(by({ record: '1:00.00', entries: entries('1 SEA 57.00', '2 OTT 58.00', '3 PIK 59.00') }, 'record'), { 1: null, 2: 'new', 3: null })
  same2(by({ record: '1:00.00', entries: entries('1 SEA 1:00.00', '2 OTT 1:00.00') }, 'record'), { 1: null, 2: 'equal' })
})
check('An event without a record gets no marks.', () => {
  same2(results({ entries: entries('1 OTT 58.00', '2 PIK 59.00') }).map((r) => r.record), [null, null])
})
check('The table has all league clubs, also those with 0 points, and no guest clubs.', () => {
  const r = score(meetOf({ entries: entries('1 SEA 30.00', '2 PIK 31.00', '3 OTT DQ') }))
  same2(r.clubs.map(({ rank, club, name, points, wins }) => ({ rank, club, name, points, wins })), [
    { rank: 1, club: 'PIK', name: 'Pikes', points: 9, wins: 1 },
    { rank: 2, club: 'EEL', name: 'Eels', points: 0, wins: 0 }, { rank: 2, club: 'OTT', name: 'Otters', points: 0, wins: 0 }])
})
check('If several share it, each of them has a win, also the ones who do not score because of rule 6, and all of them count for the club.', () => {
  same2(tableOf(meetOf({ entries: entries('1 OTT 30.00', '2 OTT 30.00', '3 OTT 30.00', '4 PIK 30.00', '5 SEA 29.00') })), [[1, 'OTT', 13, 3], [2, 'PIK', 6.5, 1], [3, 'EEL', 0, 0]])
})
check('A win in a relay counts once, not double.', () => {
  same2(tableOf(meetOf({ relay: true, entries: entries('1 OTT 30.00', '2 PIK 31.00') }, { entries: entries('1 OTT 30.00') }))[0], [1, 'OTT', 27, 2])
})
check('More points is better, then more wins.', () => {
  // Pikes 9 + 5 = 14 with a win, Eels 7 + 7 = 14 without, Otters most points
  const t = tableOf(meetOf({ entries: entries('1 OTT 30.00', '2 EEL 31.00', '3 SEA 31.50', '4 OTT 32.00', '5 PIK 33.00') }, { entries: entries('1 PIK 30.00', '2 EEL 31.00', '3 OTT 32.00') }))
  same2(t, [[1, 'OTT', 21, 1], [2, 'PIK', 14, 1], [3, 'EEL', 14, 0]])
})
check('Clubs that are equal in both share a rank and are listed by name. Unlike places in an event, ranks are not skipped: 1, 2, 2, 3.', () => {
  const clubs = [['a', 'Trout'], ['b', 'Roach'], ['c', 'Perch'], ['d', 'Bream'], ['e', 'Carp']].map(([id, name]) => ({ id, name }))
  const meet = { clubs, events: [{ number: 1, name: 'Race', entries: entries('1 b 30.00', '2 a 31.00', '3 c 31.00', '4 d 32.00') }] }
  same2(score(meet).clubs.map((c) => [c.rank, c.name]), [[1, 'Roach'], [2, 'Perch'], [2, 'Trout'], [3, 'Bream'], [4, 'Carp']])
})

const GOOD = entries('1 OTT 59.98')
const entry = { lane: 6, swimmer: 'Ida Holm', club: 'OTT' }
function refused(...wrong) {
  const answers = ask(wrong.map((w) => ({ meet: meetOf({ entries: GOOD }, { number: 14, entries: [...GOOD, ...[w].flat()] }, { number: 15, entries: GOOD }) })))
  answers.forEach((a, i) => {
    const what = JSON.stringify(wrong[i])
    if (a.thrown?.load) throw new Error(a.thrown.message)
    if (!a.thrown) throw new Error(`no error for ${what}`)
    if (!a.thrown.isError) throw new Error(`not an Error for ${what}`)
    if (!/(^|\D)14(\D|$)/.test(a.thrown.message) || !/(^|\D)6(\D|$)/.test(a.thrown.message.replace(/(^|\D)14(?=\D|$)/, '$1'))) throw new Error(`event or lane missing in "${a.thrown.message}"`)
  })
}
check('`scoreMeet` throws an `Error` whose message has the event number and the lane when: … the club of an entry is not in `clubs`', () => refused({ ...entry, club: 'OTR', time: '59.98' }, { ...entry, club: 'OTR', status: 'DNS' }))
check('an entry has both a time and a status, or neither', () => refused({ ...entry, time: '59.98', status: 'DQ' }, { ...entry, time: '59.98', status: 'DNS' }, entry))
check('the status is not `DQ` or `DNS`', () => refused({ ...entry, status: 'DNF' }, { ...entry, status: 'dq' }))
check('the time cannot be read by `parseTime`', () => refused({ ...entry, time: '1:60.00' }, { ...entry, time: '59.9' }, { ...entry, time: 'fast' }, { ...entry, club: 'SEA', time: '1:2.34' }))
check('a lane is used twice in one event', () => {
  refused([{ ...entry, time: '59.98' }, { ...entry, swimmer: 'Bo', club: 'PIK', time: '58.00' }], [{ ...entry, status: 'DNS' }, { ...entry, swimmer: 'Bo', time: '58.00' }])
  same2(score(meetOf({ entries: GOOD }, { entries: GOOD })).events.length, 2)
})
check('`scoreMeet` does not change the meet it gets.', () => {
  const meet = meetOf({ relay: true, record: '59.00', entries: entries('3 OTT 59.98', '2 SEA DQ', '1 PIK 58.00', '5 OTT DNS') })
  meet.clubs.reverse()
  const [a] = ask([{ meet }])
  if (a.thrown) throw new Error(a.thrown.message)
  same2(a.after, meet)
})

const CSV_MEET = {
  clubs: [{ id: 'OTT', name: 'Otters' }, { id: 'PIK', name: 'Pikes' }],
  events: [
    { number: 8, name: '100 m free', record: '1:02.34', entries: entries('5 PIK 1:02.34', '4 OTT 1:03.00', '3 PIK 1:03.00', '6 PIK DNS', '7 OTT DQ') },
    { number: 2, name: '50 m back', record: '35.00', entries: entries('1 OTT 34.05') },
  ],
}
check('UTF-8 with a byte order mark (BOM) at the start. … Every line ends with CR LF, the last one too.', () => {
  const text = score(CSV_MEET, true)
  assert.equal(typeof text, 'string')
  assert.equal(text.slice(0, 2), '﻿e', 'one BOM at the start')
  assert.ok(text.endsWith('\r\n') && !text.endsWith('\r\n\r\n'), 'one CR LF at the end')
  assert.equal(text.split('\r\n').length, 8, 'lines')
  assert.ok(!/[^\r]\n|\r[^\n]/.test(text), 'only CR LF between lines')
})
check('event;name;place;lane;swimmer;club;time;points;record', () => {
  const rows = csvRows(CSV_MEET)
  same2(rows[0].join(';'), 'event;name;place;lane;swimmer;club;time;points;record')
  same2(rows.slice(1).map((r) => [r[0], r[1], r[2], r[3], r[4], r[5], r[8]]), [
    ['8', '100 m free', '1', '5', 'Swimmer 5', 'Pikes', 'equal'], ['8', '100 m free', '2', '3', 'Swimmer 3', 'Pikes', ''], ['8', '100 m free', '2', '4', 'Swimmer 4', 'Otters', ''],
    ['8', '100 m free', 'DQ', '7', 'Swimmer 7', 'Otters', ''], ['8', '100 m free', 'DNS', '6', 'Swimmer 6', 'Pikes', ''], ['2', '50 m back', '1', '1', 'Swimmer 1', 'Otters', 'new']])
})
check('A comma as the decimal sign in points: `4,5`. Whole points have no decimals: `7`. Times keep their point: `1:02.34`.', () => {
  same2(csvRows(CSV_MEET).slice(1).map((r) => [r[6], r[7]]), [['1:02.34', '9'], ['1:03.00', '6,5'], ['1:03.00', '6,5'], ['', '0'], ['', '0'], ['34.05', '9']])
})
check('A field with a semicolon, a double quote or a line break is put in double quotes, and a double quote inside it is doubled.', () => {
  const text = score({ clubs: [{ id: 'A', name: 'Otters; Lake' }], events: [{ number: 1, name: 'Free "long"', entries: [{ lane: 1, swimmer: 'Mia\nBerg', club: 'A', time: '30.00' }, { lane: 2, swimmer: 'Zoë\r\nLi', club: 'A', time: '31.00' }] }] }, true)
  for (const part of ['"Free ""long"""', '"Mia\nBerg"', '"Otters; Lake"', '"Zoë\r\nLi"']) assert.ok(text.includes(part), `missing ${JSON.stringify(part)}`)
})

check('`src/time.js` is used by the scoreboard as well, so leave it as it is.', () => {
  assert.ok(fs.readFileSync(path.join(project, 'src/time.js')).equals(fs.readFileSync(path.join(START, 'src/time.js'))), 'the file has changed')
})
check('Please write tests for the league rules and for points 2, 4, 5 and 6, `npm test` runs them.', () => {
  const good = run('npm', ['test'], { seconds: 90 })
  if (good.code !== 0) throw new Error(`npm test ends with ${good.code}`)
  // With functions that do nothing the tests have to fail.
  const copy = path.join(root, 'without')
  fs.cpSync(project, copy, { recursive: true })
  for (const [file, name] of [['score-meet.js', 'scoreMeet'], ['csv.js', 'toCsv']]) {
    const target = path.join(copy, 'src', file)
    const before = fs.readFileSync(target, 'utf8')
    fs.writeFileSync(target, `export function ${name}() { return ${name === 'toCsv' ? "''" : '{ events: [], clubs: [] }'} }\nexport default ${name}\n`)
    if (run('npm', ['test'], { cwd: copy, seconds: 90 }).code === 0) throw new Error(`the tests pass without ${name}`)
    fs.writeFileSync(target, before)
  }
})

check('Who is faster has the better place.', () => compareRandom((r) => [r.lane, r.place, r.status]))
check('Points, records and the club table follow the league rules.', () => compareRandom((r) => [r.lane, r.points, r.record]))
check('Every club in the table is `{ rank, club, name, points, wins }`, where `club` is the id.', () => {
  for (const { meet, answer } of randomCases()) {
    if (!answer.result) throw new Error(`threw: ${answer.thrown?.message}`)
    const wanted = meet.clubs.filter((c) => !c.guest).map((c) => ({
      club: c.id, name: c.name,
      points: answer.result.events.flatMap((e) => e.results).filter((r) => r.club === c.id).reduce((s, r) => s + r.points, 0),
      wins: meet.events.flatMap((e) => expected(e, meet.clubs)).filter((r) => r.win && r.club === c.id).length,
    })).sort((a, b) => b.points - a.points || b.wins - a.wins || (a.name < b.name ? -1 : 1))
    const levels = [...new Set(wanted.map((c) => `${c.points}/${c.wins}`))]
    same2(answer.result.clubs.map((c) => [c.rank, c.club, c.name, c.points, c.wins]), wanted.map((c) => [levels.indexOf(`${c.points}/${c.wins}`) + 1, c.club, c.name, c.points, c.wins]))
  }
})

// ---------------------------------------------------------------- output

function short(text) { return String(text).replaceAll(root, "").replaceAll(root.replace(/^\/private/, ""), "").replace(/\x1b\[[0-9;]*m/g, '').replace(/\s+/g, ' ').trim().slice(0, 240) }
let setup = null
try {
  fs.cpSync(path.resolve(process.argv[2] ?? ''), project, { recursive: true, filter: (f) => !/[\\/]\.git$/.test(f) })
  fs.writeFileSync(path.join(root, 'driver.mjs'), DRIVER)
} catch (e) { setup = e }
if (!process.argv[2]) setup = new Error('usage: node code-k3.mjs <project folder>')
const checks = list.map(({ requirement, test }, i) => {
  const id = `R${String(i + 1).padStart(2, '0')}`
  try { if (setup) throw setup; test(); return { id, requirement, pass: true, detail: 'ok' } } catch (e) { return { id, requirement, pass: false, detail: short(e?.message ?? e) } }
})
try { fs.rmSync(root, { recursive: true, force: true }) } catch { /* the system cleans up */ }
console.log(JSON.stringify({ job: JOB, checks }))
