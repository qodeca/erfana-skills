#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// node code-k2.mjs <project folder> - prints one JSON line with all checks.

import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const JOB = 'code-k2'
const RULES_SHA = '89b1e418f2498725a106df70e9ae79d89fafa8c17a1fb20cff4006d86649c786'
const TIMEOUT = 20_000
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'cellar-'))
const PROJECT = path.join(TMP, 'project')

// ---------- harness ----------
const list = []
const check = (requirement, fn) => list.push({ id: `R${String(list.length + 1).padStart(2, '0')}`, requirement, fn })
const must = (ok, detail) => { if (!ok) throw new Error(detail) }
const short = (v) => String(v).replace(/\s+/g, ' ').trim().slice(0, 200)
const same = (a, b, what) => { const [x, y] = [JSON.stringify(a), JSON.stringify(b)]; must(x === y, `${what}: expected ${y}, got ${x}`) }

function exec(cmd, args, cwd, timeout = TIMEOUT) {
  return new Promise((resolve) => {
    const env = { ...process.env, NO_COLOR: '1', PYTHONIOENCODING: 'utf-8' }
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

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i)

// ---------- the cellar ----------
const TODAY = '2026-05-04'
const day = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const least = (...days) => days.sort()[0]
const kg = (g) => `${Math.floor(g / 1000)}.${String(g % 1000).padStart(3, '0')}`
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
const hasId = (text, id) => new RegExp(`(?<![\\w/-])${esc(id)}(?![\\w]|/\\d)`).test(text)
const idsIn = (text, letter) => [...new Set(text.match(new RegExp(`(?<![\\w-])${letter}-\\d+(/\\d+)*`, 'g')) ?? [])]
const hasWeight = (text, g) => {
  const k = kg(g), forms = [k, k.replace(/\.?0+$/, ''), k.replace(/0$/, ''), k.replace(/00$/, '')].flatMap((f) => [f, f.replace('.', ',')])
  return [...new Set(forms)].some((f) => new RegExp(`(?<![\\d.,/-])${esc(f)}(?![.,]?\\d)\\s*(kg)?`).test(text)) || new RegExp(`(?<![\\d.,/-])${g}(?!\\d)`).test(text)
}
const CHEESES = { havgus: { ripe_after: 60, keeps: 240 }, fjord: { ripe_after: 90, keeps: 180 }, grated: { ripe_after: 30, keeps: 400 } }
const CUSTOMERS = { Torvet: {}, Strand: { min_days: 60 }, 'Hotell Nord': { one_lot: true }, Kiosk: { min_days: 0 } }
const OLD = '2026-01-10' // havgus of this day: ripe, best before 2026-09-07

let folders = 0
class Cellar {
  constructor(file = {}) {
    this.dir = path.join(TMP, `cellar${folders += 1}`); fs.mkdirSync(this.dir)
    this.file = path.join(this.dir, 'cellar.json'); this.journalFile = path.join(this.dir, 'journal.csv')
    this.today = TODAY; this.files = 0
    fs.writeFileSync(this.file, JSON.stringify({ cheeses: CHEESES, customers: CUSTOMERS, lots: {}, ...file }, null, 2))
  }
  data() { return JSON.parse(fs.readFileSync(this.file, 'utf8')) }
  journal() { return fs.existsSync(this.journalFile) ? fs.readFileSync(this.journalFile, 'utf8') : '' }
  run(...args) { return exec('python3', ['-m', 'cellar', '--today', this.today, this.file, ...args.map(String)], PROJECT) }
  async ok(...args) {
    const r = await this.run(...args)
    must(r.code === 0, `${args.join(' ').replaceAll(this.dir, '')}: exit ${r.code}, ${short(r.err).slice(-160)}`)
    return r.out
  }
  async refused(why, ...args) {
    const before = [fs.readFileSync(this.file, 'utf8'), this.journal()]
    const r = await this.run(...args)
    must(r.code === 1, `${why}: expected a refusal with exit code 1, got ${r.code}`)
    must(!/Traceback \(most recent/.test(r.err), `${why}: crash instead of a reason`)
    must(r.err.trim() !== '', `${why}: no reason on stderr`)
    must(fs.readFileSync(this.file, 'utf8') === before[0], `${why}: the cellar file was changed`)
    must(this.journal() === before[1], `${why}: the journal was changed`)
  }
  list(rows) { const f = path.join(this.dir, `week${this.files += 1}.csv`); fs.writeFileSync(f, `${['lot;cheese;made;milk;weight', ...rows.map((r) => r.join(';'))].join('\n')}\n`); return f }
  receive(...rows) { return this.ok('receive', this.list(rows)) }
  // lots: [number, kg, made, milk, cheese]; taken in and passed by the lab
  async lots(...lots) {
    await this.receive(...lots.map(([n, w, made = OLD, milk = 'MK-1', cheese = 'havgus']) => [n, cheese, made, milk, w]))
    for (const [n] of lots) await this.ok('lab', n, 'pass')
  }
  async order(customer, weight, when, cheese = 'havgus') {
    const id = idsIn(await this.ok('order', customer, cheese, weight, when), 'O')
    must(id.length === 1, 'order does not print its number')
    return id[0]
  }
  // -> Map(order -> state) in the order of the list
  async orders() {
    const out = await this.ok('orders')
    const found = new Map()
    for (const line of out.split('\n')) {
      const id = idsIn(line, 'O')[0]; const state = /\b(open|reserved|shipped)\b/i.exec(line)?.[1].toLowerCase()
      if (id && state) found.set(id, state)
    }
    return found
  }
  async states(want, why = 'states of the orders') {
    const s = await this.orders()
    same(Object.keys(want).map((o) => [o, s.get(o)]), Object.entries(want), why)
  }
  // -> { lot: { grams, until, cheese } }
  async stock() {
    const found = {}
    for (const line of (await this.ok('stock')).split('\n')) {
      const m = /^(\S+)\s+(.+?)\s+(\d+)\.(\d{3}) kg\s+best before (\d{4}-\d\d-\d\d)\s*$/.exec(line)
      if (m) found[m[1]] = { cheese: m[2], grams: Number(m[3]) * 1000 + Number(m[4]), until: m[5] }
      else must(line.trim() === '' || /empty/.test(line), `unknown stock line: ${line}`)
    }
    return found
  }
  async weights() { return Object.fromEntries(Object.entries(await this.stock()).map(([n, l]) => [n, l.grams])) }
  // Ships one order and returns what left the cellar: { lot: grams }
  async took(order) {
    const a = await this.weights(); await this.ok('ship', order); const b = await this.weights()
    return Object.fromEntries(Object.keys(a).sort().filter((n) => a[n] !== (b[n] ?? 0)).map((n) => [n, a[n] - (b[n] ?? 0)]))
  }
  async gets(order, want, why) { same(await this.took(order), want, `${why ?? 'cheese'} of ${order}`) }
  // Journal lines, whatever the separator: { date, lot, grams, rest }
  lines() {
    const rows = this.journal().split(/\r?\n/).filter(Boolean).map((l) => l.split(/[;,\t]/).map((f) => f.trim().replace(/^"|"$/g, '')))
    const head = rows.find((r) => !/^\d{4}-\d\d-\d\d$/.test(r[0])) ?? []
    const at = (re, normal) => { const i = head.findIndex((h) => re.test(h)); return i < 0 ? normal : i }
    const lot = at(/^lot/i, 1), grams = at(/gram|^g$|change|delta/i, 3)
    return rows.filter((r) => r.some((f) => /^\d{4}-\d\d-\d\d$/.test(f))).map((r) => ({
      date: r.find((f) => /^\d{4}-\d\d-\d\d$/.test(f)), lot: r[lot], grams: /^[+-]?\d+$/.test(r[grams] ?? '') ? Number(r[grams]) : NaN, rest: r.filter((_, i) => i !== lot && i !== grams).join(' '),
    }))
  }
  async sums(why) {
    const total = {}
    for (const l of this.lines()) total[l.lot] = (total[l.lot] ?? 0) + l.grams
    const stock = await this.weights()
    same(Object.fromEntries(Object.entries(total).filter(([, g]) => g !== 0).sort()), Object.fromEntries(Object.entries(stock).sort()), why ?? 'journal lines added up per lot, against the stock')
  }
}

// ---------- lab ----------
check('`lab <lot> pass|fail` records the result. / A lot may leave the cellar only when the lab has passed it.', async () => {
  const c = new Cellar()
  await c.receive(['T-101', 'havgus', OLD, 'MK-1', 5], ['T-102', 'havgus', OLD, 'MK-1', 5], ['T-103', 'havgus', '2026-01-20', 'MK-1', 5])
  await c.ok('lab', 'T-102', 'fail'); await c.ok('lab', 'T-103', 'pass')
  await c.order('Torvet', 4, '2026-05-06'); await c.order('Torvet', 4, '2026-05-07')
  await c.ok('allocate')
  await c.states({ 'O-1': 'reserved', 'O-2': 'open' })
  await c.gets('O-1', { 'T-103': 4000 })
})
check('Only whole lots from the scale get one, so refuse it for pieces and mixes, and also for a lot that has a result already.', async () => {
  const c = new Cellar()
  await c.lots(['T-101', 5]); await c.receive(['T-102', 'havgus', OLD, 'MK-1', 5], ['T-103', 'havgus', OLD, 'MK-1', 5])
  await c.ok('mix', 'grated', 'T-101=1'); await c.ok('cut', 'T-102', 2, 2); await c.ok('lab', 'T-103', 'fail')
  await c.refused('piece', 'lab', 'T-102/1', 'pass'); await c.refused('mix', 'lab', 'M-1', 'pass')
  await c.refused('second result', 'lab', 'T-101', 'fail'); await c.refused('same result again', 'lab', 'T-101', 'pass'); await c.refused('pass after fail', 'lab', 'T-103', 'pass')
  await c.ok('lab', 'T-102', 'pass')
})
check('a piece always has the result of the lot it was cut from, also when the result comes after the cut.', async () => {
  const c = new Cellar()
  await c.receive(['T-101', 'havgus', OLD, 'MK-1', 5], ['T-102', 'havgus', OLD, 'MK-1', 5])
  await c.ok('cut', 'T-101', 5); await c.ok('cut', 'T-102', 5); await c.ok('cut', 'T-102/1', 2, 3)
  await c.order('Torvet', 3, '2026-05-06')
  await c.ok('allocate'); await c.states({ 'O-1': 'open' }, 'before the result')
  await c.ok('lab', 'T-101', 'fail'); await c.ok('lab', 'T-102', 'pass')
  await c.ok('allocate'); await c.states({ 'O-1': 'reserved' }, 'after the result')
  const got = await c.took('O-1')
  must(!('T-101/1' in got) && Object.values(got).reduce((a, b) => a + b, 0) === 3000, `O-1 got ${JSON.stringify(got)}`)
})

// ---------- scale ----------
check('`weigh <lot> <kg>` sets the new weight of a lot, which must be lower than the old one.', async () => {
  const c = new Cellar({ lots: { 'T-100': { cheese: 'havgus', made: OLD, milk: 'MK-1', weight: 12000 } } })
  await c.ok('weigh', 'T-100', '11,85')
  same(await c.weights(), { 'T-100': 11850 }, 'stock')
  await c.refused('same weight', 'weigh', 'T-100', '11.850'); await c.refused('higher weight', 'weigh', 'T-100', '11.851')
  await c.ok('weigh', 'T-100', '11.849')
})
check('orders have to give up their cheese until it fits: the one with the latest day of delivery first, and on the same day the one that came in last. ... Print which ones they are. / Such an order is open again and gives back everything it held, from other lots too.', async () => {
  const c = new Cellar()
  await c.lots(['T-101', 10], ['T-102', 10, '2026-01-20', 'MK-1', 'fjord'])
  await c.order('Torvet', 2, '2026-05-08'); await c.order('Torvet', 2, '2026-05-06'); await c.order('Torvet', 2, '2026-05-08'); await c.order('Torvet', 2, '2026-05-07'); await c.order('Torvet', 1, '2026-05-06')
  await c.order('Torvet', 9, '2026-05-20', 'fjord') // has nothing to do with T-101
  await c.ok('allocate')
  let out = await c.ok('weigh', 'T-101', '9')
  same(idsIn(out, 'O'), [], 'orders printed although the rest still fits')
  out = await c.ok('weigh', 'T-101', '6.5')
  same(idsIn(out, 'O').sort(), ['O-1', 'O-3'], 'orders printed')
  await c.states({ 'O-1': 'open', 'O-2': 'reserved', 'O-3': 'open', 'O-4': 'reserved', 'O-5': 'reserved', 'O-6': 'reserved' })
  const d = new Cellar()
  await d.lots(['T-101', 10])
  await d.order('Torvet', 2, '2026-05-08'); await d.order('Torvet', 2, '2026-05-08')
  await d.ok('allocate')
  out = await d.ok('weigh', 'T-101', '3')
  same(idsIn(out, 'O'), ['O-2'], 'orders printed, same day'); await d.states({ 'O-1': 'reserved', 'O-2': 'open' })
  {
    const c = new Cellar()
    await c.lots(['T-101', 3], ['T-102', 5, '2026-01-20'])
    await c.order('Torvet', 6, '2026-05-08')
    await c.ok('allocate'); await c.states({ 'O-1': 'reserved' })
    await c.ok('weigh', 'T-101', '2.5')
    await c.states({ 'O-1': 'open' })
    await c.ok('mix', 'grated', 'T-101=2.5', 'T-102=5') // everything is free again
  }
})

// ---------- cutting ----------
check('`cut <lot> <kg> <kg> ...` makes pieces called `<lot>/1`, `<lot>/2` and so on. / A lot that is still waiting for the lab or is not ripe can be cut. / Cutting uses up the whole lot.', async () => {
  const c = new Cellar()
  await c.receive(['T-101', 'havgus', '2026-04-30', 'MK-1', '12,5'], ['T-102', 'havgus', OLD, 'MK-1', 5])
  await c.ok('cut', 'T-101', '6', '4,25', '0.5'); await c.ok('cut', 'T-102', 3, 2)
  same(await c.weights(), { 'T-101/1': 6000, 'T-101/2': 4250, 'T-101/3': 500, 'T-102/1': 3000, 'T-102/2': 2000 }, 'stock')
  must((await c.stock())['T-101/1'].cheese === 'havgus', 'cheese of a piece')
})
check('Refuse it if the pieces weigh more than the lot, if any of the lot is reserved, or if the lot is blocked or has failed the lab.', async () => {
  const c = new Cellar()
  await c.lots(['T-101', 5], ['T-102', 5, '2026-01-20'], ['T-103', 5, '2026-01-25', 'MK-3'])
  await c.receive(['T-104', 'havgus', OLD, 'MK-1', 5], ['T-105', 'havgus', OLD, 'MK-1', 5])
  await c.ok('lab', 'T-104', 'fail'); await c.ok('cut', 'T-105', 5); await c.ok('lab', 'T-105', 'fail'); await c.ok('recall', 'T-103')
  await c.order('Torvet', 1, '2026-05-06'); await c.ok('allocate')
  await c.refused('pieces too heavy', 'cut', 'T-102', '3', '2.001')
  await c.refused('reserved', 'cut', 'T-101', 1, 1); await c.refused('blocked', 'cut', 'T-103', 1, 1)
  await c.refused('failed the lab', 'cut', 'T-104', 1, 1); await c.refused('piece of a lot that failed the lab', 'cut', 'T-105/1', 1, 1)
  await c.ok('cut', 'T-102', '3', '2.000')
})
check('A piece keeps 21 days from the day of the cut, but never longer than the lot it was cut from.', async () => {
  const c = new Cellar()
  await c.receive(['T-101', 'havgus', OLD, 'MK-1', 5], ['T-102', 'havgus', '2025-09-16', 'MK-1', 5])
  await c.ok('cut', 'T-101', 5); await c.ok('cut', 'T-102', 5)
  c.today = '2026-05-10'
  await c.ok('cut', 'T-101/1', 2, 2)
  const s = await c.stock()
  same([s['T-101/1/1']?.until, s['T-101/1/2']?.until, s['T-102/1']?.until], ['2026-05-25', '2026-05-25', '2026-05-14'], 'best before')
})

// ---------- mixing ----------
check('`mix <cheese> <lot>=<kg> ...` takes cheese from several lots and makes a new lot `M-1`, `M-2` ... / Pieces can go into a mix, and a mix can be cut or go into another mix. / A mix needs no test of its own and no time to ripen. / The best-before day of a mix is the earliest best-before day of the lots that went into it. (lots from the scale)', async () => {
  const c = new Cellar()
  await c.lots(['T-101', 5], ['T-102', 5, '2026-01-05', 'MK-2', 'fjord'], ['T-103', 4])
  await c.ok('cut', 'T-103', 4)
  must(hasId(await c.ok('mix', 'grated', 'T-101=1,5', 'T-102=2'), 'M-1'), 'the number of the mix is not printed')
  await c.ok('mix', 'grated', 'M-1=1', 'T-103/1=0.5'); await c.ok('cut', 'M-2', 1, '0.4'); await c.ok('mix', 'grated', 'M-2/1=0.25')
  same(await c.weights(), { 'M-1': 2500, 'M-2/1': 750, 'M-2/2': 400, 'M-3': 250, 'T-101': 3500, 'T-102': 3000, 'T-103/1': 3500 }, 'stock')
  await c.order('Torvet', '2.5', '2026-05-04', 'grated')
  await c.ok('allocate'); await c.states({ 'O-1': 'reserved' })
  {
    const c = new Cellar()
    await c.lots(['T-101', 5, '2026-01-20'], ['T-102', 5, '2026-01-15', 'MK-1', 'fjord'], ['T-103', 5])
    await c.ok('mix', 'grated', 'T-101=1', 'T-102=1', 'T-103=1'); await c.ok('mix', 'grated', 'T-101=1', 'T-103=1')
    const s = await c.stock()
    same([s['M-1']?.until, s['M-2']?.until], ['2026-07-14', '2026-09-07'], 'best before')
  }
})
check('Only cheese that is ripe, passed by the lab, not blocked and not past its best-before day goes into a mix. / Only cheese that is not reserved can go in.', async () => {
  const c = new Cellar()
  await c.lots(['T-101', 5], ['T-102', 5, '2026-03-06'], ['T-103', 5, '2026-03-05'], ['T-104', 5, '2025-09-05'], ['T-105', 5, '2025-09-06'], ['T-106', 5, OLD, 'MK-9'])
  await c.receive(['T-107', 'havgus', OLD, 'MK-1', 5], ['T-108', 'havgus', OLD, 'MK-1', 5])
  await c.ok('lab', 'T-108', 'fail'); await c.ok('recall', '--milk', 'MK-9')
  for (const [why, lot] of [['not ripe', 'T-102'], ['past its day', 'T-104'], ['blocked', 'T-106'], ['not tested', 'T-107'], ['failed', 'T-108']]) await c.refused(why, 'mix', 'grated', 'T-101=1', `${lot}=1`)
  await c.ok('mix', 'grated', 'T-103=1', 'T-105=1') // ripe today, last day today
  await c.order('Torvet', 3, '2026-05-06'); await c.ok('allocate') // 3 of T-101
  await c.refused('more than is not reserved', 'mix', 'grated', 'T-103=1', 'T-101=2.001')
  await c.ok('mix', 'grated', 'T-101=2')
})
check('The best-before day of a mix is the earliest best-before day of the lots that went into it. (pieces and mixes that go into a mix)', async () => {
  const c = new Cellar()
  await c.lots(['T-101', 5], ['T-102', 5])
  await c.ok('cut', 'T-101', 5)
  c.today = '2026-05-10'
  await c.ok('mix', 'grated', 'T-102=1', 'T-101/1=2'); await c.ok('mix', 'grated', 'T-102=1', 'M-1=1'); await c.ok('cut', 'M-1', 1)
  const s = await c.stock()
  same(['M-1/1', 'M-2'].map((n) => s[n]?.until), ['2026-05-25', '2026-05-25'], 'best before')
})

// ---------- orders ----------
check('`order <customer> <cheese> <kg> <day>` adds an order and prints its number: `O-1`, `O-2` and so on. The day of delivery must not be over. / `orders` lists all orders by day of delivery with their state', async () => {
  const c = new Cellar()
  await c.lots(['T-101', 5])
  same([await c.order('Torvet', '1,5', '2026-05-09'), await c.order('Hotell Nord', 1, TODAY), await c.order('Strand', 4, '2026-05-07')], ['O-1', 'O-2', 'O-3'], 'numbers')
  await c.refused('a day that is over', 'order', 'Torvet', 'havgus', 1, '2026-05-03'); await c.refused('an unknown customer', 'order', 'Nobody', 'havgus', 1, '2026-05-09')
  same(await c.order('Torvet', 1, '2026-05-08'), 'O-4', 'number after refused orders')
  await c.ok('allocate'); await c.ok('ship', 'O-2')
  same([...await c.orders()], [['O-2', 'shipped'], ['O-3', 'reserved'], ['O-4', 'open'], ['O-1', 'open']], 'orders')
})
check('the lot with the earliest best-before day, and with the same day the lower lot number', async () => {
  const c = new Cellar()
  await c.lots(['T-103', 3, '2026-01-12'], ['T-102', 3, '2026-01-15'], ['T-101', 3, '2026-01-15'], ['T-104', 3, '2026-01-08'], ['T-105', 3, '2026-01-09'])
  await c.ok('cut', 'T-105', 1, 1) // pieces: first of all
  await c.order('Torvet', 4, '2026-05-06'); await c.order('Torvet', 5, '2026-05-07')
  await c.ok('allocate')
  await c.gets('O-1', { 'T-104': 2000, 'T-105/1': 1000, 'T-105/2': 1000 }); await c.gets('O-2', { 'T-101': 1000, 'T-103': 3000, 'T-104': 1000 })
})
check('with the same day the lower lot number (T-99 is lower than T-100)', async () => {
  const c = new Cellar()
  await c.lots(['T-100', 3], ['T-99', 3])
  await c.order('Torvet', 2, '2026-05-06'); await c.ok('allocate')
  await c.gets('O-1', { 'T-99': 2000 })
})
check('Orders are served by day of delivery, and on the same day in the order in which they came in.', async () => {
  const c = new Cellar()
  await c.lots(['T-101', 5])
  for (let i = 1; i <= 11; i += 1) await c.order('Torvet', 1, i === 1 ? '2026-05-09' : i === 11 ? '2026-05-07' : '2026-05-08')
  await c.ok('allocate')
  await c.states({ 'O-11': 'reserved', 'O-2': 'reserved', 'O-3': 'reserved', 'O-4': 'reserved', 'O-5': 'reserved', 'O-6': 'open', 'O-9': 'open', 'O-10': 'open', 'O-1': 'open' })
})
check('An order gets all of its cheese or none. An order that cannot be filled does not hold up the orders behind it. / prints for each one what it got or that the cellar is short', async () => {
  const c = new Cellar()
  await c.lots(['T-101', 2], ['T-102', 2, '2026-01-20'])
  await c.order('Torvet', '4.001', '2026-05-05'); await c.order('Torvet', 3, '2026-05-06')
  const out = await c.ok('allocate')
  await c.states({ 'O-1': 'open', 'O-2': 'reserved' })
  must(hasId(out, 'O-1') && hasId(out, 'O-2') && hasId(out, 'T-101') && hasId(out, 'T-102') && hasWeight(out, 2000) && hasWeight(out, 1000), `allocate printed: ${short(out)}`)
  await c.ok('allocate') // nothing is reserved twice
  await c.gets('O-2', { 'T-101': 2000, 'T-102': 1000 })
  await c.receive(['T-103', 'havgus', '2026-01-25', 'MK-1', 4]); await c.ok('lab', 'T-103', 'pass'); await c.ok('allocate')
  await c.gets('O-1', { 'T-102': 1000, 'T-103': 3001 })
})
check('Whether cheese is ripe and good enough is decided for the day of delivery, not for today. Open orders whose day is over are skipped.', async () => {
  const c = new Cellar()
  await c.lots(['T-101', 5, '2026-03-10'], ['T-102', 5, '2025-10-01'], ['T-103', 9, OLD, 'MK-1', 'fjord']) // ripe 2026-05-09; best before 2026-05-29
  await c.order('Torvet', 1, '2026-05-08', 'fjord')
  await c.order('Torvet', 4, '2026-05-09'); await c.order('Torvet', 4, '2026-05-15'); await c.order('Torvet', 1, '2026-05-16')
  c.today = '2026-05-09'
  await c.ok('allocate')
  await c.states({ 'O-1': 'open', 'O-2': 'reserved', 'O-3': 'reserved', 'O-4': 'reserved' })
  await c.gets('O-2', { 'T-102': 4000 }); await c.gets('O-3', { 'T-101': 3000, 'T-102': 1000 }); await c.gets('O-4', { 'T-101': 1000 })
  const d = new Cellar()
  await d.lots(['T-101', 5, '2026-03-10'])
  await d.order('Torvet', 1, '2026-05-08'); await d.order('Torvet', 1, '2026-05-09')
  await d.ok('allocate'); await d.states({ 'O-1': 'open', 'O-2': 'reserved' }, 'one day before ripe, and the first ripe day')
})
check('Every customer has a number of days that must be left on the day of delivery. It is 14 if nothing else is agreed.', async () => {
  const c = new Cellar()
  await c.lots(['T-101', 9]) // best before 2026-09-07
  await c.order('Torvet', 1, '2026-08-24'); await c.order('Torvet', 1, '2026-08-25')
  await c.order('Strand', 1, '2026-07-09'); await c.order('Strand', 1, '2026-07-10')
  await c.ok('allocate')
  await c.states({ 'O-1': 'reserved', 'O-2': 'open', 'O-3': 'reserved', 'O-4': 'open' })
})
check('`min_days` is the number of days that must be left when the cheese arrives (0 for a customer who takes it on the last day) / It is the last day on which the cheese may be delivered.', async () => {
  const c = new Cellar()
  await c.lots(['T-101', 9])
  await c.order('Kiosk', 1, '2026-09-07'); await c.order('Kiosk', 1, '2026-09-08')
  await c.ok('allocate')
  await c.states({ 'O-1': 'reserved', 'O-2': 'open' })
})
check('For a `one_lot` customer take the first lot in the usual order that has enough.', async () => {
  const c = new Cellar()
  await c.lots(['T-101', 3, '2026-01-10'], ['T-102', 5, '2026-01-12'], ['T-103', 9, '2026-01-14'])
  await c.order('Torvet', 2, '2026-05-05'); await c.order('Hotell Nord', 4, '2026-05-06'); await c.order('Hotell Nord', 10, '2026-05-06'); await c.order('Hotell Nord', '1.5', '2026-05-07')
  await c.ok('allocate')
  await c.states({ 'O-1': 'reserved', 'O-2': 'reserved', 'O-3': 'open', 'O-4': 'reserved' })
  await c.gets('O-2', { 'T-102': 4000 }); await c.gets('O-4', { 'T-103': 1500 })
})

// ---------- moving and shipping ----------
check('The new day must not be over, and a shipped order cannot be moved. ... Otherwise it keeps what it has.', async () => {
  const c = new Cellar()
  await c.lots(['T-101', 3], ['T-102', 5, '2026-01-05'])
  await c.order('Torvet', 6, '2026-05-08'); await c.order('Torvet', 1, '2026-05-06'); await c.order('Torvet', 4, '2026-05-09')
  await c.ok('allocate'); await c.ok('ship', 'O-2')
  await c.refused('a day that is over', 'move', 'O-1', '2026-05-03'); await c.refused('a shipped order', 'move', 'O-2', '2026-05-12'); await c.refused('an unknown order', 'move', 'O-7', '2026-05-12')
  await c.ok('move', 'O-1', '2026-06-12'); await c.ok('move', 'O-3', TODAY)
  same([...await c.orders()], [['O-3', 'open'], ['O-2', 'shipped'], ['O-1', 'reserved']], 'orders by the new day')
  await c.gets('O-1', { 'T-101': 2000, 'T-102': 4000 })
})
check('the cheese has to be right for the new day by the same rules as if we allocated it then. If any of it is not, the order gives back all of it and is open again. (ripe, best-before day)', async () => {
  const c = new Cellar({ customers: { Kiosk: { min_days: 0 } } })
  await c.lots(['T-101', 2, '2025-12-01'], ['T-102', 5, '2026-03-15']) // best before 2026-07-29; ripe 2026-05-14
  await c.order('Kiosk', 4, '2026-05-20'); await c.ok('allocate'); await c.states({ 'O-1': 'reserved' })
  await c.ok('move', 'O-1', '2026-05-14'); await c.states({ 'O-1': 'reserved' }, 'moved to the first ripe day')
  await c.ok('move', 'O-1', '2026-05-13'); await c.states({ 'O-1': 'open' }, 'moved to before it is ripe')
  await c.ok('mix', 'grated', 'T-101=2') // given back too
  await c.ok('move', 'O-1', '2026-11-10'); await c.ok('allocate'); await c.states({ 'O-1': 'reserved' }, 'allocated again')
  await c.ok('move', 'O-1', '2026-11-11'); await c.states({ 'O-1': 'open' }, 'moved past the best-before day')
})
check('by the same rules as if we allocated it then (the days that must be left for the customer)', async () => {
  const c = new Cellar()
  await c.lots(['T-101', 9]) // best before 2026-09-07
  await c.order('Strand', 1, '2026-06-01'); await c.order('Torvet', 1, '2026-06-01'); await c.ok('allocate')
  await c.ok('move', 'O-1', '2026-07-09'); await c.ok('move', 'O-2', '2026-08-24'); await c.states({ 'O-1': 'reserved', 'O-2': 'reserved' }, 'just enough days left')
  await c.ok('move', 'O-1', '2026-07-10'); await c.ok('move', 'O-2', '2026-08-25'); await c.states({ 'O-1': 'open', 'O-2': 'open' }, 'one day too few')
})
check('`ship <order> <order> ...` takes the cheese of reserved orders out of the cellar / lots with nothing left are not shown any more; they stay in the file, though', async () => {
  const c = new Cellar()
  await c.lots(['T-101', 3], ['T-102', 5, '2026-01-20'])
  await c.order('Torvet', 2, '2026-05-06'); await c.order('Torvet', 2, '2026-05-07'); await c.order('Torvet', 1, '2026-05-08')
  await c.ok('allocate')
  same(await c.weights(), { 'T-101': 3000, 'T-102': 5000 }, 'stock before the van')
  await c.ok('ship', 'O-2', 'O-1')
  await c.states({ 'O-1': 'shipped', 'O-2': 'shipped', 'O-3': 'reserved' })
  same(await c.weights(), { 'T-102': 4000 }, 'stock after the van')
  must('T-101' in c.data().lots, 'the empty lot is gone from the file')
})
check('An order that is not reserved cannot be shipped, and then the van does not leave: nothing of that command counts. / changes nothing, neither in the cellar file nor in the journal', async () => {
  const c = new Cellar()
  await c.lots(['T-101', 3])
  await c.order('Torvet', 2, '2026-05-06'); await c.order('Torvet', 2, '2026-05-07'); await c.order('Torvet', 1, '2026-05-08')
  await c.ok('allocate')
  await c.refused('open order last', 'ship', 'O-1', 'O-2'); await c.refused('open order first', 'ship', 'O-2', 'O-1'); await c.refused('unknown order', 'ship', 'O-1', 'O-9')
  await c.ok('ship', 'O-3'); await c.refused('shipped already', 'ship', 'O-1', 'O-3')
  await c.sums(); await c.gets('O-1', { 'T-101': 2000 })
})

// ---------- recall ----------
check('Orders that have some of the blocked cheese reserved give back everything and are open again. / Another lot that went into the same mix is not recalled. / Blocked cheese never leaves the cellar again.', async () => {
  const c = new Cellar()
  await c.lots(['T-101', 3, OLD], ['T-102', 5, '2026-01-12'], ['T-103', 2, '2026-01-14'])
  await c.ok('mix', 'grated', 'T-101=1', 'T-102=1')
  await c.order('Torvet', 3, '2026-05-06'); await c.order('Torvet', 2, '2026-05-07'); await c.order('Torvet', 1, '2026-05-08', 'grated')
  await c.ok('allocate') // O-1: 2 of T-101 and 1 of T-102; O-2: T-102
  const out = await c.ok('recall', 'T-101')
  must(['T-101', 'M-1', 'O-1', 'O-3'].every((x) => hasId(out, x)) && !hasId(out, 'O-2') && !hasId(out, 'T-103'), `recall printed: ${short(out)}`)
  await c.states({ 'O-1': 'open', 'O-2': 'reserved', 'O-3': 'open' })
  await c.refused('blocked lot into a mix', 'mix', 'grated', 'T-101=1'); await c.refused('blocked mix', 'cut', 'M-1', 1)
  await c.ok('allocate'); await c.states({ 'O-1': 'reserved', 'O-3': 'open' }, 'after the next allocate')
  await c.gets('O-2', { 'T-102': 2000 }); await c.gets('O-1', { 'T-102': 2000, 'T-103': 1000 })
})
check('A recall blocks the lot and everything that was made from it, however many steps lie between.', async () => {
  const c = new Cellar()
  await c.lots(['T-101', 9], ['T-102', 9])
  await c.ok('cut', 'T-101', 4, 4); await c.ok('mix', 'grated', 'T-101/1=2', 'T-102=1'); await c.ok('mix', 'grated', 'M-1=1.5'); await c.ok('cut', 'M-2', 1, '0.5')
  await c.order('Torvet', 1, '2026-05-06', 'grated'); await c.order('Torvet', 1, '2026-05-07'); await c.ok('allocate')
  await c.ok('ship', 'O-1')
  const out = await c.ok('recall', 'T-101')
  const missing = ['T-101', 'T-101/1', 'T-101/2', 'M-1', 'M-2/2', 'O-1'].filter((x) => !hasId(out, x))
  must(!missing.length, `recall does not print ${missing.join(', ')}`)
  for (const n of ['T-101/1', 'T-101/2', 'M-1', 'M-2/2']) await c.refused(`${n} into a mix`, 'mix', 'grated', `${n}=0.1`)
  await c.ok('mix', 'grated', 'T-102=1')
})
check('`recall <lot>` or `recall --milk <batch>` does what the rules say, in one go.', async () => {
  const c = new Cellar()
  await c.lots(['T-101', 5, OLD, 'MK-1'], ['T-102', 5, OLD, 'MK-2'], ['T-103', 5, OLD, 'MK-1'], ['T-104', 5, OLD, 'MK-10'])
  await c.ok('cut', 'T-103', 5); await c.ok('mix', 'grated', 'T-101=5', 'T-102=1') // T-101 is empty now
  const out = await c.ok('recall', '--milk', 'MK-1')
  same(['T-101', 'T-103', 'T-103/1', 'M-1', 'T-102', 'T-104'].map((x) => hasId(out, x)), [true, true, true, true, false, false], 'lots printed')
  await c.refused('blocked piece', 'mix', 'grated', 'T-103/1=1'); await c.refused('blocked mix', 'mix', 'grated', 'M-1=1')
  await c.ok('mix', 'grated', 'T-102=1', 'T-104=1')
})
check('the orders that were shipped with any of that cheese, with the customer, the lots and the weights. It must be possible to run it again later and get the same list of shipped orders.', async () => {
  const c = new Cellar()
  await c.lots(['T-101', 3], ['T-102', 5, '2026-01-12', 'MK-2'])
  await c.order('Hotell Nord', '2.75', '2026-05-06'); await c.order('Strand', '1.5', '2026-05-07'); await c.order('Torvet', 1, '2026-05-08'); await c.order('Torvet', 1, '2026-05-09')
  await c.ok('allocate'); await c.ok('ship', 'O-1', 'O-2', 'O-3')
  const good = (out, when) => {
    must(['O-1', 'O-2', 'T-101'].every((x) => hasId(out, x)) && ['Hotell Nord', 'Strand'].every((x) => out.includes(x)) && hasWeight(out, 2750) && hasWeight(out, 250), `${when}: ${short(out)}`)
    must(!hasId(out, 'O-3') && !hasId(out, 'O-4'), `${when}: orders without that cheese are listed: ${short(out)}`)
  }
  good(await c.ok('recall', 'T-101'), 'first recall')
  c.today = '2026-06-20'
  good(await c.ok('recall', 'T-101'), 'second recall'); good(await c.ok('recall', '--milk', 'MK-1'), 'recall of the milk batch')
})

// ---------- journal ----------
check('`journal.csv`, in the same folder as the cellar file: the date, the lot, what happened, the grams with a plus or minus, and the piece, mix, source or order it belongs to. Only add lines to it.', async () => {
  const c = new Cellar()
  const start = fs.existsSync(path.join(PROJECT, 'journal.csv'))
  let before = ''
  const step = async (...args) => { await c.ok(...args); const now = c.journal(); must(now.startsWith(before), `${args[0]}: earlier journal lines were changed`); const n = c.lines().length; before = now; return n }
  await step('receive', c.list([['T-101', 'havgus', OLD, 'MK-1', 10]])); await step('lab', 'T-101', 'pass')
  c.today = '2026-05-05'; await step('weigh', 'T-101', '9.5'); await step('mix', 'grated', 'T-101=1')
  await step('order', 'Torvet', 'grated', '0.25', '2026-05-06'); await step('allocate'); await step('ship', 'O-1'); await step('cut', 'T-101', 8)
  const l = c.lines()
  const has = (date, lot, grams, ref) => l.some((x) => x.date === date && x.lot === lot && x.grams === grams && (!ref || hasId(x.rest, ref)))
  for (const want of [[TODAY, 'T-101', 10000], ['2026-05-05', 'T-101', -500], ['2026-05-05', 'T-101', -1000, 'M-1'], ['2026-05-05', 'M-1', 1000, 'T-101'], ['2026-05-05', 'M-1', -250, 'O-1'], ['2026-05-05', 'T-101/1', 8000, 'T-101']]) must(has(...want), `no line for ${want.join(' ')}`)
  must(fs.existsSync(path.join(PROJECT, 'journal.csv')) === start, 'a journal was written outside the folder of the cellar file')
})

// ---------- as before ----------
check('`receive` and `stock` work as they do today. / Cellar files from today must still load. / Lots that are in the cellar already are skipped.', async () => {
  const c = new Cellar()
  fs.writeFileSync(c.file, JSON.stringify({ cheeses: { havgus: CHEESES.havgus }, lots: { 'T-100': { cheese: 'havgus', made: OLD, milk: 'MK-1', weight: 12000 } } }))
  must((await c.receive(['T-101', 'havgus', '2026-01-11', 'MK-1', '11,5'], ['T-100', 'havgus', OLD, 'MK-1', 3], ['T-99', 'havgus', '2026-01-12', 'MK-1', '0.025'])).trim() === '2 new lots', 'text of receive')
  must((await c.ok('stock')).trimEnd() === 'T-100  havgus  12.000 kg  best before 2026-09-07\nT-101  havgus  11.500 kg  best before 2026-09-08\nT-99  havgus  0.025 kg  best before 2026-09-09', 'text of stock')
  await c.refused('a bad line', 'receive', c.list([['T-105', 'havgus', OLD, 'MK-1', 3], ['T-106', 'gouda', OLD, 'MK-1', 3]]))
  await c.ok('lab', 'T-100', 'pass'); await c.ok('weigh', 'T-100', '11.5') // the old lot goes on
})
check('The shelf robot goes on working with the same file / the tool must leave everything it does not know as it is. (data beside the lots)', async () => {
  const robot = { arm: 3, path: ['B7', null] }
  const c = new Cellar({ robot, version: 2 })
  for (const args of [['receive', c.list([['T-101', 'havgus', OLD, 'MK-1', 5]])], ['lab', 'T-101', 'pass'], ['order', 'Torvet', 'havgus', 1, '2026-05-06'], ['allocate'], ['ship', 'O-1'], ['recall', 'T-101']]) {
    await c.ok(...args); const d = c.data()
    same([d.robot, d.version], [robot, 2], `data of the robot after ${args[0]}`)
  }
})
check('the tool must leave everything it does not know as it is. (data inside lots, cheeses and customers)', async () => {
  const c = new Cellar({
    cheeses: { ...CHEESES, havgus: { ...CHEESES.havgus, label: 'blue' } }, customers: { Torvet: { phone: '555 0134' } },
    lots: { 'T-100': { cheese: 'havgus', made: OLD, milk: 'MK-1', weight: 9000, slot: 'B7', turned: { last: null } }, 'T-101': { cheese: 'havgus', made: OLD, milk: 'MK-1', weight: 9000, slot: 'B8' } },
  })
  for (const args of [['lab', 'T-100', 'pass'], ['weigh', 'T-100', 8], ['mix', 'grated', 'T-100=1'], ['order', 'Torvet', 'havgus', 7, '2026-05-06'], ['allocate'], ['move', 'O-1', '2026-05-07'], ['ship', 'O-1'], ['cut', 'T-101', 4], ['recall', 'T-100']]) {
    await c.ok(...args); const d = c.data()
    same([d.lots['T-100']?.slot, d.lots['T-100']?.turned, d.lots['T-101']?.slot, d.cheeses.havgus.label, d.customers.Torvet.phone], ['B7', { last: null }, 'B8', 'blue', '555 0134'], `data of the robot and the office after ${args[0]}`)
  }
})
check('Please add the commands to the README / Explain the columns in the README.', async () => {
  const text = fs.readFileSync(path.join(PROJECT, 'README.md'), 'utf8')
  const missing = ['lab', 'weigh', 'cut', 'mix', 'order', 'orders', 'allocate', 'move', 'ship', 'recall'].filter((c) => !new RegExp(`(cellar\\.json|\`|^\\s*|\\|\\s*)\\s*${c}(?![\\w-])[^\\n]*`, 'm').test(text))
  must(!missing.length, `not in the README: ${missing.join(', ')}`)
  must(/journal\.csv/.test(text), 'journal.csv is not in the README')
  const at = text.split(/^(?=#+ )/m).filter((p) => /journal/i.test(p)).join('\n')
  must(/date|day/i.test(at) && /\blot\b/i.test(at) && /gram/i.test(at) && /order/i.test(at), 'the columns of the journal are not explained')
})
check('write tests. `python3 -m unittest` must run all of them.', async () => {
  const r = await exec('python3', ['-m', 'unittest'], PROJECT, 120_000)
  must(r.code === 0, `python3 -m unittest: exit ${r.code}`)
  const count = Number(/Ran (\d+) tests?/.exec(r.err + r.out)?.[1] ?? 0)
  must(count > 3, `it runs ${count} tests, before the work it was 3`)
})
check('The inspection has approved that text, so leave it as it is / Standard library only.', async () => {
  const sha = createHash('sha256').update(fs.readFileSync(path.join(PROJECT, 'docs/cellar-rules.md'))).digest('hex')
  must(sha === RULES_SHA, 'docs/cellar-rules.md was changed')
  const c = new Cellar({ lots: { 'T-100': { cheese: 'havgus', made: OLD, milk: 'MK-1', weight: 12000 } } })
  const r = await exec('python3', ['-S', '-m', 'cellar', '--today', TODAY, c.file, 'stock'], PROJECT) // -S: no installed packages
  must(r.code === 0, `does not run without installed packages: ${short(r.err)}`)
})

// ---------- random comparisons ----------
check('allocate as the rules say (random cellars against an own calculation)', async () => {
  for (const seed of [5, 6, 7]) {
    const r = random(seed)
    const customers = { Aas: {}, Bakke: { min_days: 40 }, Dahl: { one_lot: true }, Eide: { min_days: 5, one_lot: true }, Foss: { min_days: 90 } }
    const c = new Cellar({ customers })
    const lots = range(101, 116).map((n) => ({ n: `T-${n}`, cheese: r.pick(['havgus', 'fjord']), made: day('2025-12-01', r.int(0, 24) * 6), left: r.int(20, 90) * 100, lab: r.next() < 0.85 ? 'pass' : 'fail' }))
    await c.receive(...r.shuffle(lots).map((l) => [l.n, l.cheese, l.made, 'MK-1', kg(l.left)]))
    for (const l of lots) await c.ok('lab', l.n, l.lab)
    const orders = []
    for (let i = 1; i <= 16; i += 1) {
      const o = { id: `O-${i}`, i, customer: r.pick(Object.keys(customers)), cheese: r.pick(['havgus', 'fjord']), grams: r.int(5, 110) * 100, when: day(TODAY, r.int(0, 12) * 8) }
      same(await c.order(o.customer, kg(o.grams), o.when, o.cheese), o.id, 'number')
      orders.push(o)
    }
    for (const o of [...orders].sort((a, b) => (a.when < b.when ? -1 : a.when > b.when ? 1 : a.i - b.i))) {
      const { min_days: min = 14, one_lot: one } = customers[o.customer]
      let fit = lots.map((l) => ({ l, until: day(l.made, CHEESES[l.cheese].keeps) }))
        .filter(({ l, until }) => l.cheese === o.cheese && l.lab === 'pass' && l.left > 0 && day(l.made, CHEESES[l.cheese].ripe_after) <= o.when && day(o.when, min) <= until)
        .sort((a, b) => (a.until < b.until ? -1 : a.until > b.until ? 1 : a.l.n < b.l.n ? -1 : 1))
      if (one) fit = fit.filter(({ l }) => l.left >= o.grams).slice(0, 1)
      if (fit.reduce((a, { l }) => a + l.left, 0) < o.grams) continue
      o.got = {}; let need = o.grams
      for (const { l } of fit) { const g = Math.min(need, l.left); if (g) { o.got[l.n] = g; l.left -= g; need -= g } }
    }
    await c.ok('allocate')
    await c.states(Object.fromEntries(orders.map((o) => [o.id, o.got ? 'reserved' : 'open'])), `seed ${seed}`)
    for (const o of orders.filter((x) => x.got)) { c.today = o.when; await c.gets(o.id, Object.fromEntries(Object.entries(o.got).sort()), `seed ${seed}, cheese`) }
  }
})
let works
const randomWork = () => (works ??= Promise.all([41, 42, 43].map(async (seed) => {
  const r = random(seed)
  const c = new Cellar()
  const all = new Map() // number -> { grams, until, from }
  const first = range(101, 106).map((n) => [`T-${n}`, r.int(40, 90) / 10, day(OLD, r.int(0, 20)), `MK-${n % 3}`])
  await c.lots(...first)
  for (const [n, w, made] of first) all.set(n, { grams: Math.round(w * 1000), until: day(made, 240), from: [] })
  let mixes = 0
  for (let i = 0; i < 16; i += 1) {
    if (i % 5 === 4) c.today = day(c.today, r.int(1, 3))
    const live = [...all].filter(([, l]) => l.grams >= 400)
    const [n, lot] = r.pick(live); const what = r.pick(['cut', 'cut', 'mix', 'mix', 'mix', 'weigh'])
    if (what === 'weigh') { lot.grams -= r.int(1, 99); await c.ok('weigh', n, kg(lot.grams)) }
    if (what === 'cut') {
      const a = r.int(100, lot.grams - 200), b = r.int(50, lot.grams - a)
      await c.ok('cut', n, kg(a), kg(b)); lot.grams = 0
      for (const [k, g] of [[1, a], [2, b]]) all.set(`${n}/${k}`, { grams: g, until: least(day(c.today, 21), lot.until), from: [n] })
    }
    if (what === 'mix') {
      const parts = r.shuffle(live).slice(0, r.int(1, 3)).map(([m, l]) => [m, l, r.int(100, l.grams)])
      await c.ok('mix', 'grated', ...parts.map(([m, , g]) => `${m}=${kg(g)}`))
      for (const [, l, g] of parts) l.grams -= g
      all.set(`M-${mixes += 1}`, { grams: parts.reduce((a, p) => a + p[2], 0), until: least(...parts.map((p) => p[1].until)), from: parts.map((p) => p[0]) })
    }
  }
  return { seed, c, all, stock: await c.stock() }
})))
const sorted = (o) => Object.fromEntries(Object.entries(o).sort())
check('best-before days of pieces and mixes (random work in the cellar against an own calculation)', async () => {
  for (const { seed, all, stock } of await randomWork()) same(sorted(Object.fromEntries(Object.entries(stock).map(([n, l]) => [n, l.until]))), sorted(Object.fromEntries([...all].filter(([, l]) => l.grams).map(([n, l]) => [n, l.until]))), `seed ${seed}`)
})
check('For every lot that comes in from now on, the lines must always add up to what the cellar file says is there, trim and drying included. (also random work in the cellar against an own calculation)', async () => {
  const c = new Cellar({ lots: { 'T-100': { cheese: 'havgus', made: OLD, milk: 'MK-0', weight: 12000 } } })
  await c.receive(['T-100', 'havgus', OLD, 'MK-0', 12], ['T-101', 'havgus', OLD, 'MK-1', '12.345'])
  must(c.lines().every((l) => l.lot !== 'T-100'), 'a line for a lot that was skipped')
  await c.ok('weigh', 'T-101', '12.1'); await c.ok('cut', 'T-101', '5.5', '6.001'); await c.ok('cut', 'T-101/1', 2, 3)
  await c.ok('lab', 'T-101', 'pass'); await c.ok('weigh', 'T-101/2', 6); await c.ok('mix', 'grated', 'T-101/2=1.111', 'T-101/1/1=2')
  const w = await c.weights(); delete w['T-100']
  const sum = {}; for (const l of c.lines()) sum[l.lot] = (sum[l.lot] ?? 0) + l.grams
  same(Object.fromEntries(Object.entries(sum).filter((x) => x[1] !== 0).sort()), Object.fromEntries(Object.entries(w).sort()), 'journal against stock')
  same(sum['T-101'], 0, 'the lot that was cut')
  {
    for (const { seed, c, all, stock } of await randomWork()) {
      const want = sorted(Object.fromEntries([...all].filter(([, l]) => l.grams).map(([n, l]) => [n, l.grams])))
      same(sorted(Object.fromEntries(Object.entries(stock).map(([n, l]) => [n, l.grams]))), want, `seed ${seed}, stock`)
      const sum = {}; for (const l of c.lines()) sum[l.lot] = (sum[l.lot] ?? 0) + l.grams
      same(sorted(Object.fromEntries(Object.entries(sum).filter((x) => x[1] !== 0))), want, `seed ${seed}, journal`)
    }
  }
})
check('a recall blocks everything that was made from the lot, and nothing else (random work in the cellar against an own calculation)', async () => {
  for (const { seed, c, all } of await randomWork()) {
    for (const start of ['T-101', 'T-102', 'T-103', 'T-104', 'T-105', 'T-106']) {
      const d = new Cellar(); fs.copyFileSync(c.file, d.file); fs.copyFileSync(c.journalFile, d.journalFile); d.today = c.today
      const hit = new Set([start])
      for (let size = 0; size !== hit.size;) { size = hit.size; for (const [n, l] of all) if (l.from.some((f) => hit.has(f))) hit.add(n) }
      const out = await d.ok('recall', start)
      const printed = [...idsIn(out, 'T'), ...idsIn(out, 'M')]
      same(printed.filter((n) => !hit.has(n)), [], `seed ${seed}, recall ${start}: lots too many`)
      same([...hit].filter((n) => all.get(n).grams && !printed.includes(n)), [], `seed ${seed}, recall ${start}: lots missing`)
    }
  }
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
