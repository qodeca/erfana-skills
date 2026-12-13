#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// node code-k4.mjs <project folder>   prints one JSON line with all checks

import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const JOB = 'code-k4'
const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'checks-')))
const project = path.join(root, 'project')
const env = { ...process.env, PYTHONDONTWRITEBYTECODE: '1' }
for (const name of ['PYTHONPATH', 'PYTHONSAFEPATH', 'PYTHONOPTIMIZE']) delete env[name]
const TODAY = '2027-01-10'

// ---------------------------------------------------------------- running

let timeouts = 0
function run(command, args, { cwd = project, seconds = 20 } = {}) {
  const limit = timeouts > 3 ? 3 : seconds
  const r = spawnSync(command, args, { cwd, env, encoding: 'utf8', timeout: limit * 1000, killSignal: 'SIGKILL', detached: true, maxBuffer: 1 << 28, input: '' })
  // The command has a process group of its own, so nothing that it started stays behind.
  try { process.kill(-r.pid, 'SIGKILL') } catch { /* all ended */ }
  if (r.error?.code === 'ETIMEDOUT') { timeouts += 1; throw new Error(`no answer within ${limit} s`) }
  if (r.error) throw r.error
  return { code: r.status, out: r.stdout, err: r.stderr, all: `${r.stdout}\n${r.stderr}` }
}

const STOCK = ['lot', 'product', 'code', 'best_before', 'units']
const JOURNAL = ['date', 'action', 'lot', 'product', 'code', 'units', 'party']
const csv = (header, rows) => `${[header, ...rows].map((r) => (Array.isArray(r) ? r.join(',') : r)).join('\r\n')}\r\n`

function parseCsv(text) {
  const rows = [[]]
  const source = text.replace(/^﻿/, '')
  for (let i = 0; i < source.length;) {
    let field = ''
    if (source[i] === '"') {
      for (i += 1; i < source.length && !(source[i] === '"' && source[i + 1] !== '"');) { field += source[i]; i += source[i] === '"' ? 2 : 1 }
      i += 1
    } else while (i < source.length && !',\r\n'.includes(source[i])) { field += source[i]; i += 1 }
    rows.at(-1).push(field)
    if (source[i] === ',') { i += 1; if (i >= source.length || '\r\n'.includes(source[i])) rows.at(-1).push('') }
    if (source[i] === '\r' || source[i] === '\n') { i += source.startsWith('\r\n', i) ? 2 : 1; rows.push([]) }
  }
  return rows.filter((r) => r.length > 0 && !(r.length === 1 && r[0] === ''))
}
function table(file, columns) {
  if (!fs.existsSync(file)) return []
  const [header = [], ...rows] = parseCsv(fs.readFileSync(file, 'utf8'))
  return rows.map((row) => columns.map((c) => row[header.indexOf(c)] ?? ''))
}

let folders = 0
// A data folder with the files as the present tool writes them.
function shop({ stock = [], journal, agencies, today = TODAY, bom = '' } = {}) {
  folders += 1
  const base = path.join(root, `shop${folders}`)
  const data = path.join(base, 'data')
  fs.mkdirSync(data, { recursive: true })
  const file = (name, text) => { const f = path.join(base, name); fs.writeFileSync(f, text); return f }
  if (stock.length) file('data/stock.csv', bom + csv(STOCK, stock))
  const rows = journal ?? stock.map((l) => { const [lot, product, code, , units] = Array.isArray(l) ? l : l.split(','); return ['2026-12-01', 'receive', lot, product, code, units, ''] })
  if (rows.length) file('data/journal.csv', bom + csv(JOURNAL, rows))
  if (agencies) file('data/agencies.csv', bom + csv('agency,households,min_days', agencies))
  const self = {
    base, data, file,
    args: (...args) => ['-m', 'pantry', '--data', data, '--today', self.today, ...args.map(String)],
    today,
    run: (...args) => run('python3', self.args(...args)),
    // With a limit on the size of files, so that a long file cannot be written to its end.
    cramped: (...args) => run('sh', ['-c', 'ulimit -f 20 && exec "$@"', 'sh', 'python3', ...self.args(...args)]),
    ok(...args) { const r = self.run(...args); if (r.code !== 0) throw new Error(`${args[0]} ended with ${r.code}: ${r.err}`); return r },
    no(...args) { const r = self.run(...args); if (r.code === 0) throw new Error(`${args[0]} was not refused`); if (/unrecognized|invalid choice/.test(r.err)) throw new Error(`no command ${args[0]}`); return r },
    list: () => self.ok('list').out.split(/\r?\n/).filter(Boolean),
    journal: () => table(path.join(data, 'journal.csv'), JOURNAL),
    state: () => JSON.stringify([table(path.join(data, 'stock.csv'), STOCK), self.journal()]),
    pack(orders) {
      const out = path.join(base, 'list.csv')
      const r = self.ok('pack', file('orders.csv', csv('agency,product,units', orders)), '--out', out)
      const text = fs.readFileSync(out, 'utf8')
      return { ...r, text, rows: table(out, LIST) }
    },
  }
  return self
}
const LIST = ['agency', 'product', 'lot', 'code', 'best_before', 'units']

// { "Mission rice": 10 }
function got(rows) {
  const sums = {}
  for (const [agency, product, , , , units] of rows) sums[`${agency} ${product}`] = (sums[`${agency} ${product}`] ?? 0) + Number(units)
  return sums
}
const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)))
const same = (actual, wanted, what = '') => { if (JSON.stringify(actual) !== JSON.stringify(wanted)) throw new Error(`${what ? `${what}: ` : ''}expected ${JSON.stringify(wanted)}, got ${JSON.stringify(actual)}`) }
const must = (ok, what) => { if (!ok) throw new Error(what) }
const word = (text, w) => new RegExp(`(^|[^\\p{L}\\d])${w}($|[^\\p{L}\\d])`, 'iu').test(text)
const hasNumber = (text, n) => new RegExp(`(^|[^\\d])0*${n}($|[^\\d])`).test(text)
const lines = (text) => text.split(/\r?\n/).filter((l) => l.trim())
const lineWith = (text, ...parts) => lines(text).find((l) => parts.every((p) => (typeof p === 'number' ? hasNumber(l, p) : word(l, p))))

// ---------------------------------------------------------------- own calculation

let seed = 4711
const random = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const int = (n) => Math.floor(random() * n)
const pick = (a) => a[int(a.length)]
const addDays = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const lastDay = (text) => (text.length === 10 ? text : new Date(Date.UTC(Number(text.slice(0, 4)), Number(text.slice(5, 7)), 0)).toISOString().slice(0, 10))

// Whole units over people = [{ name, ask, homes }]. `exact` has the shares before rounding.
function share(units, people) {
  const result = {}, exact = {}
  let open = [...people].sort((a, b) => (a.name < b.name ? -1 : 1))
  for (;;) {
    const homes = open.reduce((s, p) => s + p.homes, 0)
    const full = open.filter((p) => p.ask * homes <= units * p.homes)
    if (!full.length) {
      const floors = open.map((p) => ({ ...p, floor: Math.floor(units * p.homes / homes), rest: (units * p.homes) % homes }))
      let left = units - floors.reduce((s, p) => s + p.floor, 0)
      for (const p of floors) { exact[p.name] = units * p.homes / homes; result[p.name] = p.floor }
      for (const p of floors.toSorted((a, b) => b.rest - a.rest)) if (left > 0) { result[p.name] += 1; left -= 1 }
      return { result, exact }
    }
    for (const p of full) { result[p.name] = exact[p.name] = p.ask; units -= p.ask }
    open = open.filter((p) => !full.includes(p))
    if (!open.length) return { result, exact }
  }
}
// The same rules read as rounds: round to whole units each time, then share again what was not needed.
function shareInRounds(units, people) {
  const result = Object.fromEntries(people.map((p) => [p.name, 0]))
  while (units > 0) {
    const open = people.filter((p) => result[p.name] < p.ask).sort((a, b) => (a.name < b.name ? -1 : 1))
    if (!open.length) break
    const homes = open.reduce((s, p) => s + p.homes, 0)
    const parts = open.map((p) => ({ ...p, n: Math.floor(units * p.homes / homes), rest: (units * p.homes) % homes }))
    let left = units - parts.reduce((s, p) => s + p.n, 0)
    for (const p of parts.toSorted((a, b) => b.rest - a.rest)) if (left > 0) { p.n += 1; left -= 1 }
    for (const p of parts) { const n = Math.min(p.n, p.ask - result[p.name]); result[p.name] += n; units -= n }
  }
  return result
}

// ---------------------------------------------------------------- checks

const list = []
const check = (requirement, test) => list.push({ requirement, test })
const TWO = ['Mission,10,0', 'School,10,30']
const FAR = '2028-06-30'

check('`receive`, `issue` and `list` keep doing exactly what they do today', () => {
  for (let round = 0; round < 8; round += 1) {
    const s = shop({ today: '2026-12-20' })
    let lots = [], next = 1
    const journal = []
    for (let i = 0; i < 12; i += 1) {
      const product = pick(['rice', 'beans', 'Tea']), p = product.toLowerCase()
      if (random() < 0.6) {
        const code = pick(['AB 12', 'ab12', 'C9']), best = pick(['2027-06-30', '2027-03-31', '2027-12-01']), units = 1 + int(20)
        const plain = (c) => c.replace(/\s/g, '').toUpperCase()
        let lot = lots.find((l) => l.p === p && plain(l.code) === plain(code) && l.best === best)
        if (!lot) { lot = { n: next, p, code, best, units: 0 }; next += 1; lots.push(lot) }
        lot.units += units
        journal.push(['2026-12-20', 'receive', String(lot.n), p, lot.code, String(units), ''])
        same(s.ok('receive', product, code, best, units).out, `lot ${lot.n}: ${lot.units} ${p}\n`, 'receive')
      } else {
        let units = 1 + int(25)
        const there = lots.filter((l) => l.p === p).reduce((t, l) => t + l.units, 0)
        const r = s.run('issue', product, units, '--to', 'kitchen')
        if (there < units) { same([r.code, r.out, r.err], [1, '', `pantry: Only ${there} ${p} on the shelf.\n`], 'issue'); continue }
        let wanted = ''
        for (const l of lots.filter((x) => x.p === p).sort((a, b) => (a.best < b.best ? -1 : a.best > b.best ? 1 : a.n - b.n))) {
          const n = Math.min(units, l.units)
          if (!n) continue
          l.units -= n; units -= n; wanted += `lot ${l.n}: take ${n}\n`
          journal.push(['2026-12-20', 'issue', String(l.n), p, l.code, String(-n), 'kitchen'])
        }
        lots = lots.filter((l) => l.units)
        same([r.code, r.out], [0, wanted], 'issue')
      }
    }
    same(s.list(), lots.map((l) => `${l.n} ${l.p} ${l.code} ${l.best} ${l.units}`), 'list')
    same(s.journal(), journal, 'journal')
  }
})
check("That food goes to Bakker's farm, and Joost takes it off the shelf with `issue ... --to farm`.", () => {
  const s = shop({ stock: ['1,rice,A,2027-01-05,5', '2,rice,B,2027-06-30,5'] })
  same(s.ok('issue', 'rice', 7, '--to', 'farm').out, 'lot 1: take 5\nlot 2: take 2\n')
  same(s.list(), ['2 rice B 2027-06-30 3'])
})
check('We have a `stock.csv` and a `journal.csv` in daily use, and they must simply keep working after the update.', () => {
  const old = [['2026-11-02', 'receive', '3', 'rice', 'A 1', '10', ''], ['2026-11-03', 'receive', '9', 'tea', 'T', '4', ''], ['2026-11-04', 'issue', '9', 'tea', 'T', '-4', 'kitchen']]
  const s = shop({ stock: ['3,rice,A 1,2027-06-30,10'], journal: old, agencies: TWO })
  s.ok('receive', 'rice', 'a1', '2027-06-30', 5)
  s.ok('receive', 'tea', 'T', '2027-06-30', 2)
  same(got(s.pack(['Mission,rice,4']).rows), { 'Mission rice': 4 })
  s.ok('recall', 'T')
  same(s.list(), ['3 rice A 1 2027-06-30 11', '10 tea T 2027-06-30 2 HOLD'])
  same(s.journal(), [...old, [TODAY, 'receive', '3', 'rice', 'A 1', '5', ''], [TODAY, 'receive', '10', 'tea', 'T', '2', ''], [TODAY, 'pack', '3', 'rice', 'A 1', '-4', 'Mission']])
})
check('So wherever we type a best-before, `2027-03` must be accepted next to `2027-03-15`. … Do keep it in the files and on the lists as printed on the box.', () => {
  const s = shop({ agencies: TWO })
  s.ok('receive', 'beans', 'A', '2027-03', 5)
  s.ok('receive', 'beans', 'A', '2027-03-31', 6)
  s.ok('receive', 'beans', 'A', '2027-03', 2)
  s.ok('import', s.file('in.csv', csv('product,code,best_before,units', ['tea,B,2027-04,3'])))
  same(s.list(), ['1 beans A 2027-03 7', '2 beans A 2027-03-31 6', '3 tea B 2027-04 3'])
  same(table(path.join(s.data, 'stock.csv'), ['best_before']).flat(), ['2027-03', '2027-03-31', '2027-04'])
  same(s.pack(['Mission,tea,1']).rows, [['Mission', 'tea', '3', 'B', '2027-04', '1']])
  for (const wrong of ['2027-13', '2027-00', '2027']) s.no('receive', 'beans', 'A', wrong, 5)
})
check('It means the last day of that month, and the tool has to treat it as that day.', () => {
  const s = shop({ stock: ['1,beans,A,2027-03,5', '2,beans,B,2027-03-15,5', '3,rice,A,2027-04-30,5', '4,rice,B,2027-04,5'] })
  same(s.ok('issue', 'beans', 6, '--to', 'kitchen').out, 'lot 2: take 5\nlot 1: take 1\n', 'month and day')
  same(s.ok('issue', 'rice', 6, '--to', 'kitchen').out, 'lot 3: take 5\nlot 4: take 1\n', 'the same day')
})
check('It means the last day of that month', () => {
  const go = (best, today) => got(shop({ stock: [`1,beans,A,${best},5`], agencies: ['Mission,10,0', 'School,10,30'], today }).pack(['School,beans,5']).rows)
  same([go('2027-03', '2027-03-01'), go('2027-03', '2027-03-02'), go('2028-02', '2028-01-30'), go('2028-02', '2028-01-31')], [{ 'School beans': 5 }, {}, { 'School beans': 5 }, {}], '30 days')
  const last = (best, today) => got(shop({ stock: [`1,beans,A,${best},5`], agencies: ['Mission,10,0'], today }).pack(['Mission,beans,5']).rows)
  same([last('2028-02', '2028-02-29'), last('2027-02', '2027-03-01')], [{ 'Mission beans': 5 }, {}], 'last day')
})
check('`import FILE` takes it in, with the same rules as if somebody had typed `receive` for every line.', () => {
  const delivery = [['Rice', 'AB 12', '2027-06-30', '10'], ['rice', 'ab12', '2027-06-30', '5'], ['Beans', 'C', '2027-05', '7'], ['rice', 'ab12', '2027-07-31', '1'], ['tea', 'T1', '2027-06-30', '2']]
  const start = () => shop({ stock: ['4,tea,T 1,2027-06-30,3'] })
  const typed = start(), taken = start()
  for (const line of delivery) typed.ok('receive', ...line)
  taken.ok('import', taken.file('delivery.csv', csv('product,code,best_before,units', delivery)))
  same(typed.list(), ['4 tea T 1 2027-06-30 5', '5 rice AB 12 2027-06-30 15', '6 beans C 2027-05 7', '7 rice ab12 2027-07-31 1'], 'receive')
  same(taken.list(), typed.list(), 'list')
  same(taken.journal(), typed.journal(), 'journal')
})
const WRONG = ['rice,A,2027-06-30,50', 'rice,B,2027-06-30,60', 'rice,C,2027-06-30,x', 'rice,D,2027-06-30,70', 'rice,E,soon,80', 'rice,F,2027-06-30,90', 'rice,G,2027-06-30,50', ',H,2027-06-30,60', 'rice,,2027-06-30,60', 'rice,J,2027-06-30,50']
check('If a line is wrong, nothing of the file is taken in', () => {
  const s = shop({ stock: ['1,rice,A,2027-06-30,5'] })
  const before = s.state()
  s.no('import', s.file('delivery.csv', csv('product,code,best_before,units', WRONG)))
  same(s.state(), before)
  s.no('import', s.file('delivery.csv', csv('product,code,best_before,units', ['rice,A,2027-06-30,5', 'rice,A,2027-06-30,0'])))
  same(s.state(), before, '0 units')
})
check('I want to see all wrong lines with their line number, not just the first one', () => {
  const s = shop()
  const r = s.no('import', s.file('delivery.csv', csv('product,code,best_before,units', WRONG)))
  const text = r.all.replaceAll(s.base, '')
  for (const n of [4, 6, 9, 10]) must(hasNumber(text, n), `line ${n} is not named in: ${text}`)
  for (const n of [3, 5, 7, 8]) must(!hasNumber(text, n), `line ${n} is right but named in: ${text}`)
})
check('With 7, a best-before seven days from today is fine and six is not.', () => {
  const s = shop({ stock: ['1,rice,A,2027-01-16,5', '2,rice,B,2027-01-17,5', '3,tea,C,2027-02-08,5', '4,tea,D,2027-02-09,5'], agencies: ['Shelter,10,7', 'School,10,30'] })
  same(s.pack(['Shelter,rice,10', 'School,tea,10']).rows.map((r) => [r[0], r[2], r[5]]), [['School', '4', '5'], ['Shelter', '2', '5']])
})
check('Agencies never get food that is past its best-before.', () => {
  const s = shop({ stock: ['1,rice,A,2027-01-09,5', '2,rice,B,2027-01-10,5', '3,tea,C,2026-12,5'], agencies: TWO })
  same(s.pack(['Mission,rice,10', 'Mission,tea,1']).rows.map((r) => [r[2], r[5]]), [['2', '5']])
})
check('Units are whole. The units that remain after rounding down go one each to the agencies with the largest fraction, and by name if that is equal.', () => {
  const go = (units, agencies, asks) => { const s = shop({ stock: [`1,rice,A,${FAR},${units}`], agencies }); return sorted(got(s.pack(asks.map(([n, u]) => `${n},rice,${u}`)).rows)) }
  same(go(11, ['Cove,10,0', 'Beacon,10,0', 'Abbey,10,0'], [['Cove', 20], ['Beacon', 20], ['Abbey', 20]]), { 'Abbey rice': 4, 'Beacon rice': 4, 'Cove rice': 3 }, 'by name')
  same(go(10, ['Abbey,11,0', 'Beacon,12,0', 'Cove,17,0'], [['Abbey', 20], ['Beacon', 20], ['Cove', 20]]), { 'Abbey rice': 3, 'Beacon rice': 3, 'Cove rice': 4 }, 'largest fraction')
  const names = ['Abbey', 'Beacon', 'Cove', 'Dock', 'Elm', 'Forge'], products = ['beans', 'rice', 'soup', 'tea', 'tuna']
  for (let i = 0; i < 40; i += 1) {
    const homes = Object.fromEntries(names.map((n) => [n, 1 + int(i % 2 ? 6 : 60)]))
    const stock = [], asks = {}, orders = []
    for (const p of products) {
      for (let k = 0; k <= int(3); k += 1) stock.push([stock.length + 1, p, `K${k}`, addDays(TODAY, 5 + int(200)), 1 + int(40)])
      asks[p] = names.filter(() => random() < 0.7).map((name) => ({ name, ask: 1 + int(40), homes: homes[name] }))
      orders.push(...asks[p].map((a) => [a.name, p, a.ask]))
    }
    if (!orders.length) continue
    orders.sort(() => random() - 0.5)
    const result = got(shop({ stock, agencies: names.toReversed().map((n) => [n, homes[n], 0]) }).pack(orders).rows)
    for (const p of products.filter((x) => asks[x].length)) {
      const units = stock.filter((l) => l[1] === p).reduce((t, l) => t + l[4], 0)
      const { exact, result: best } = share(units, asks[p]), rounds = shareInRounds(units, asks[p])
      const mine = asks[p].map((a) => result[`${a.name} ${p}`] ?? 0)
      const told = `${units} units for ${JSON.stringify(asks[p])}: ${mine}, not ${Object.values(best)}`
      same(mine.reduce((a, b) => a + b, 0), Math.min(units, asks[p].reduce((t, a) => t + a.ask, 0)), told)
      const capped = asks[p].some((a) => best[a.name] === a.ask)
      const fits = asks[p].every((a, k) => mine[k] === best[a.name]) || asks[p].every((a, k) => mine[k] === rounds[a.name])
        || (capped && asks[p].every((a, k) => mine[k] <= a.ask && Math.abs(mine[k] - exact[a.name]) < 1))
      must(fits, told)
    }
  }
})
check('Nobody gets more than they asked for; what one agency does not need goes to the others, again by households.', () => {
  const s = shop({ stock: [`1,rice,A,${FAR},30`, `2,tea,A,${FAR},100`], agencies: ['Abbey,10,0', 'Beacon,20,0', 'Cove,10,0'] })
  same(sorted(got(s.pack(['Abbey,rice,2', 'Beacon,rice,100', 'Cove,rice,100', 'Abbey,tea,5', 'Cove,tea,7']).rows)), { 'Abbey rice': 2, 'Abbey tea': 5, 'Beacon rice': 19, 'Cove rice': 9, 'Cove tea': 7 })
  same(s.list(), [`2 tea A ${FAR} 88`])
})
check('After packing, no agency may be short of a product while there are still units of it on the shelf which that agency is allowed to have.', () => {
  const s = shop({ stock: ['1,rice,A,2027-01-20,10'], agencies: TWO })
  same(got(s.pack(['Mission,rice,10', 'School,rice,10']).rows), { 'Mission rice': 10 })
})
check('If there is not enough of a product for everybody, split it by the number of households.', () => {
  const s = shop({ stock: ['1,rice,A,2027-01-20,100', '2,rice,B,2027-06-30,20'], agencies: ['Academy,10,30', 'School,30,30'] })
  same(sorted(got(s.pack(['Academy,rice,20', 'School,rice,20']).rows)), { 'Academy rice': 5, 'School rice': 15 })
})
check('The thing I care about most: food must not stay behind.', () => {
  const names = ['Abbey', 'Beacon', 'Cove', 'Dock', 'Elm'], products = ['beans', 'rice', 'tea']
  for (let i = 0; i < 40; i += 1) {
    const days = Object.fromEntries(names.map((n) => [n, pick([0, 0, 7, 30])]))
    const stock = [], held = new Set()
    for (const p of products) for (let k = 0; k <= int(5); k += 1) stock.push([stock.length + 1, p, `K${k}`, pick([addDays(TODAY, int(60) - 5), addDays(TODAY, int(60) - 5), '2027-01', '2027-02']), 1 + int(25)])
    const s = shop({ stock, agencies: names.map((n) => [n, 1 + int(30), days[n]]) })
    if (i % 4 === 0) { s.ok('recall', 'K1'); for (const l of stock) if (l[2] === 'K1') held.add(l[0]) }
    const orders = names.flatMap((n) => products.filter(() => random() < 0.8).map((p) => [n, p, 1 + int(30)]))
    const { rows } = s.pack(orders)
    const left = Object.fromEntries(stock.map((l) => [l[0], l[4]]))
    const may = (name, l) => !held.has(l[0]) && (Date.parse(lastDay(l[3])) - Date.parse(TODAY)) / 864e5 >= days[name]
    const story = JSON.stringify({ stock, days, orders, held: [...held] })
    for (const [name, p, lot, , , units] of rows) {
      const l = stock.find((x) => String(x[0]) === lot)
      must(l && l[1] === p && may(name, l), `${name} may not have lot ${lot} in ${story}`)
      left[lot] -= Number(units)
    }
    must(Object.values(left).every((n) => n >= 0), `more than there is in ${story}`)
    const sums = got(rows)
    for (const [name, p, ask] of orders) {
      const n = sums[`${name} ${p}`] ?? 0
      must(n <= ask, `${name} got too much ${p} in ${story}`)
      const there = stock.filter((l) => l[1] === p && left[l[0]] > 0 && may(name, l))
      must(n === ask || !there.length, `${name} is short of ${p} but lot ${there[0]?.[0]} is still there in ${story}`)
    }
  }
})
check('`LIST` is a CSV file with `agency,product,lot,code,best_before,units`, by agency, then product, then in the order in which the lots are taken.', () => {
  const s = shop({ stock: ['1,rice,A,2027-06-30,10', '2,rice,B 2,2027-03-31,4', '3,rice,C,2027-06-30,9', '4,beans,D,2027-04,50'], agencies: ['School,10,0', 'Mission,10,0'] })
  const { text, rows } = s.pack(['School,rice,8', 'School,beans,3', 'Mission,rice,7', 'Mission,beans,2'])
  same(parseCsv(text)[0], LIST, 'header')
  same(rows.map((r) => r.join(',')), ['Mission,beans,4,D,2027-04,2', 'Mission,rice,2,B 2,2027-03-31,4', 'Mission,rice,1,A,2027-06-30,3', 'School,beans,4,D,2027-04,3', 'School,rice,1,A,2027-06-30,7', 'School,rice,3,C,2027-06-30,1'])
  same(s.list(), ['3 rice C 2027-06-30 8', '4 beans D 2027-04 45'], 'shelf')
})
check('An agency that orders the same product on two lines wants both, so add them up.', () => {
  const s = shop({ stock: [`1,rice,A,${FAR},12`], agencies: TWO })
  same(sorted(got(s.pack(['School,rice,4', 'Mission,rice,1', 'School,Rice,6']).rows)), { 'Mission rice': 1, 'School rice': 10 })
})
check("An agency we don't know, or any other wrong line, means the whole file is refused.", () => {
  const s = shop({ stock: [`1,rice,A,${FAR},12`], agencies: TWO })
  const before = s.state()
  for (const wrong of ['Castle,rice,1', 'School,rice,x', 'School,rice,-2', 'School,,2', ',rice,2']) {
    s.no('pack', s.file('orders.csv', csv('agency,product,units', ['Mission,rice,4', wrong])), '--out', path.join(s.base, 'out.csv'))
    same(s.state(), before, wrong)
  }
})
check('On the screen I want one line for each agency and product that came up short, with what they asked for and what they got.', () => {
  const s = shop({ stock: [`1,rice,A,${FAR},37`, `2,beans,B,${FAR},100`], agencies: ['Mission,10,0', 'School,10,0', 'Academy,10,0'] })
  const { all } = s.pack(['Mission,rice,41', 'School,rice,5', 'School,beans,11', 'Academy,tea,23', 'Mission,beans,12'])
  same(['Mission rice', 'School rice', 'School beans', 'Academy tea', 'Mission beans'].map((w) => lines(all).filter((l) => w.split(' ').every((x) => word(l, x))).length), [1, 0, 0, 1, 0], 'lines')
  must(lineWith(all, 'Mission', 'rice', 41, 32), `asked 41 and got 32 is not in: ${all}`)
  must(lineWith(all, 'Academy', 'tea', 23), `asked 23 is not in: ${all}`)
})
check('In the journal the action is `pack` and the party is the agency.', () => {
  const s = shop({ stock: ['1,rice,A,2027-06-30,10', '2,rice,B 2,2027-03-31,4'], agencies: TWO })
  const old = s.journal()
  s.pack(['Mission,rice,6', 'School,rice,1'])
  const rows = s.journal()
  same(rows.slice(0, 2), old)
  same(rows.slice(2).map(String).sort(), [`${TODAY},pack,1,rice,A,-1,School`, `${TODAY},pack,1,rice,A,-2,Mission`, `${TODAY},pack,2,rice,B 2,-4,Mission`])
})
check('Food on hold does not leave the shelf, with `pack` or with `issue`.', () => {
  const s = shop({ stock: ['1,rice,BAD,2027-03-31,10', '2,rice,OK,2027-06-30,6'], agencies: TWO })
  s.ok('recall', 'BAD')
  s.no('issue', 'rice', 7, '--to', 'kitchen')
  same(s.ok('issue', 'rice', 2, '--to', 'kitchen').out, 'lot 2: take 2\n')
  same(got(s.pack(['Mission,rice,9']).rows), { 'Mission rice': 4 })
  same(s.list(), ['1 rice BAD 2027-03-31 10 HOLD'])
})
check('`list` shows `HOLD` at the end of the line for those lots, and the other lines stay as they are.', () => {
  const s = shop({ stock: ['1,rice,AB 12,2027-03-31,10', '2,rice,OK,2027-06-30,6', '3,tea,AB 12,2027-04-30,1'] })
  s.ok('recall', 'AB 12')
  same(s.list(), ['1 rice AB 12 2027-03-31 10 HOLD', '2 rice OK 2027-06-30 6', '3 tea AB 12 2027-04-30 1 HOLD'])
})
check('`recall CODE` puts every lot with that code on hold, whatever the product, and tells me how many units are in each.', () => {
  const s = shop({ stock: ['31,rice,QX V,2027-03-31,417', '32,tea,qxv,2027-06-30,625', '33,tea,QXW,2027-06-30,99'] })
  const { all } = s.ok('recall', 'qXv')
  must(lineWith(all, 31, 417) && lineWith(all, 32, 625), `the units of lots 31 and 32 are not in: ${all}`)
  must(!hasNumber(all, 99), 'lot 33 has another code')
  same(s.list().map((l) => l.endsWith(' HOLD')), [true, true, false])
})
const callOrder = (text, people) => {
  for (const [name, n] of people) must(lineWith(text, name, n), `${name} with ${n} is not in: ${text}`)
  const at = people.map(([name, n]) => lines(text).indexOf(lineWith(text, name, n)))
  must(at.every((n, i) => i === 0 || at[i - 1] < n), `not sorted by name: ${text}`)
}
check('It also tells me who has had units with that code from us, and how many, sorted by name', () => {
  const s = shop({ stock: ['1,rice,QXV,2027-03-31,500', '2,tea,qx v,2027-06-30,600', '3,tea,OTHER,2028-06-30,500'], agencies: ['Mission,10,0', 'Academy,10,0', 'Castle,10,0'] })
  s.pack(['Mission,rice,41', 'Academy,tea,57'])
  s.ok('issue', 'rice', 72, '--to', 'Shelter')
  s.ok('issue', 'rice', 22, '--to', 'Mission')
  s.ok('issue', 'tea', 443, '--to', 'Brigade')
  s.ok('issue', 'tea', 5, '--to', 'Zoo')
  s.today = '2027-03-20'
  callOrder(s.ok('recall', 'qxv').all, [['Academy', 57], ['Brigade', 443], ['Mission', 63], ['Shelter', 72]])
})
check('I have to call all of them, and they may have had it weeks ago', () => {
  const s = shop({ agencies: ['Mission,10,0'] })
  s.ok('receive', 'rice', 'QXV', '2027-06-30', 60)
  s.ok('issue', 'rice', 43, '--to', 'Shelter')
  s.pack(['Mission,rice,17'])
  same(s.list(), [])
  s.today = '2027-02-20'
  callOrder(s.run('recall', 'QXV').all, [['Mission', 17], ['Shelter', 43]])
  s.ok('receive', 'rice', 'QXV', '2027-07-31', 9)
  callOrder(s.ok('recall', 'qx v').all, [['Mission', 17], ['Shelter', 43]])
})
check('`release CODE` takes the hold off again.', () => {
  const s = shop({ stock: ['1,rice,A 1,2027-03-31,10', '2,tea,a1,2027-06-30,6', '3,tea,B,2027-06-30,6'] })
  s.ok('recall', 'A1'); s.ok('recall', 'B')
  s.ok('release', 'a 1')
  same(s.list(), ['1 rice A 1 2027-03-31 10', '2 tea a1 2027-06-30 6', '3 tea B 2027-06-30 6 HOLD'])
  same(s.ok('issue', 'rice', 3, '--to', 'kitchen').out, 'lot 1: take 3\n')
})
check('So they are not on hold, and they must not be put on a pile that is: they get a new lot.', () => {
  const s = shop({ stock: ['1,rice,A1,2027-06-30,10'] })
  s.ok('recall', 'A1')
  s.ok('receive', 'rice', 'A1', '2027-06-30', 4)
  s.ok('receive', 'rice', 'a 1', '2027-06-30', 3)
  s.ok('import', s.file('in.csv', csv('product,code,best_before,units', ['rice,A1,2027-06-30,2'])))
  same(s.list(), ['1 rice A1 2027-06-30 10 HOLD', '2 rice A1 2027-06-30 9'])
})
check("A hold does not move any units, so it doesn't belong in the journal.", () => {
  const s = shop({ stock: ['1,rice,A1,2027-06-30,10'] })
  const before = s.journal()
  s.ok('recall', 'A1'); same(s.journal(), before, 'recall')
  s.ok('release', 'A1'); same(s.journal(), before, 'release')
})
const SHELF = ['1,rice,A,2027-06-30,10', '2,rice,BAD,2027-03-31,4', '3,tea,C,2027-06-30,9', '4,tea,D,2027-06-30,8']
check('`count FILE` reads `lot,units` and sets each lot to what we counted, and 0 is a normal answer. … Lots that are not on the sheet stay as they are. Lots on hold are counted like the others.', () => {
  const s = shop({ stock: SHELF })
  s.ok('recall', 'BAD')
  s.ok('count', s.file('sheet.csv', csv('lot,units', ['3,0', '2,6', '1,7'])))
  same(s.list(), ['1 rice A 2027-06-30 7', '2 rice BAD 2027-03-31 6 HOLD', '4 tea D 2027-06-30 8'])
  s.ok('receive', 'tea', 'C', '2027-06-30', 1)
  same(s.list().at(-1), '5 tea C 2027-06-30 1', 'a number is not used again')
})
check('The journal gets a row with action `count` and the difference, and no row if there is none.', () => {
  const s = shop({ stock: SHELF })
  s.ok('count', s.file('sheet.csv', csv('lot,units', ['1,7', '2,4', '3,0', '4,11'])))
  same(s.journal().slice(4).map((r) => r.slice(0, 6).join()).sort(), [`${TODAY},count,1,rice,A,-3`, `${TODAY},count,3,tea,C,-9`, `${TODAY},count,4,tea,D,3`])
})
check("A lot we don't have, or the same lot twice, means the sheet is refused.", () => {
  const s = shop({ stock: SHELF })
  const before = s.list()
  for (const sheet of [['5,2', '1,7'], ['1,7', '1,7'], ['1,7', '2,4', '1,8'], ['1,x'], ['1,-1']]) {
    s.no('count', s.file('sheet.csv', csv('lot,units', sheet)))
    same(s.list(), before, sheet.join(' '))
  }
})
check('when a command is refused or fails half-way for whatever reason, both files are as they were before', () => {
  const s = shop({ stock: SHELF })
  const before = s.state()
  s.no('count', s.file('sheet.csv', csv('lot,units', ['1,8', '5,2'])))
  same(s.state(), before)
})
check('Stock and journal have to tell the same story, or the council will not accept our numbers', () => {
  const s = shop({ stock: SHELF, agencies: TWO })
  const before = s.state()
  fs.mkdirSync(path.join(s.base, 'taken', 'x'), { recursive: true })
  s.no('pack', s.file('orders.csv', csv('agency,product,units', ['Mission,rice,4'])), '--out', path.join(s.base, 'taken'))
  same(s.state(), before)
})
const LONG = Array.from({ length: 4000 }, (_, i) => `${i + 1},rice,K${i},2027-06-30,5`)
check('fails half-way for whatever reason', () => {
  const full = shop({ stock: LONG, journal: ['2026-12-01,receive,1,rice,K0,5,'] })
  const long = shop({ stock: ['1,rice,A,2027-06-30,10'], journal: LONG.map((_, i) => `2026-12-01,receive,${i + 1},rice,K${i},5,`) })
  for (const [s, what] of [[full, 'no room for the stock'], [long, 'no room for the journal']]) {
    const before = s.state()
    const r = s.cramped('issue', 'rice', 3, '--to', 'kitchen')
    if (r.code === 0) same([s.journal().length, s.list()[0]], [JSON.parse(before)[1].length + 1, s === full ? '1 rice K0 2027-06-30 2' : '1 rice A 2027-06-30 7'], what)
    else must(s.state() === before, `${what}: the command failed, but a file has changed`)
  }
})
check('`stock.csv` may also never be left half-written.', () => {
  const s = shop({ stock: LONG, journal: ['2026-12-01,receive,1,rice,K0,5,'] })
  const file = path.join(s.data, 'stock.csv')
  const rows = () => table(file, STOCK).length
  s.cramped('receive', 'tea', 'T', '2027-06-30', 3)
  must(rows() >= 4000, `there was no room for the new file, and ${rows()} of 4000 lots are left`)
})
check('so some start with those three odd bytes (a BOM), please cope with it', () => {
  const bom = '﻿'
  const s = shop({ stock: ['1,rice,A,2027-06-30,10'], agencies: ['Mission,10,0'], bom })
  same(s.list(), ['1 rice A 2027-06-30 10'], 'stock')
  s.ok('receive', 'rice', 'A', '2027-06-30', 1)
  s.ok('import', s.file('in.csv', bom + csv('product,code,best_before,units', ['tea,T,2027-06-30,8'])))
  s.ok('pack', s.file('o.csv', bom + csv('agency,product,units', ['Mission,tea,3'])), '--out', path.join(s.base, 'l.csv'))
  s.ok('count', s.file('c.csv', bom + csv('lot,units', ['1,9'])))
  same(s.list(), ['1 rice A 2027-06-30 9', '2 tea T 2027-06-30 5'])
  same(s.journal().map((r) => `${r[0]} ${r[1]}`), ['2026-12-01 receive', `${TODAY} receive`, `${TODAY} receive`, `${TODAY} pack`, `${TODAY} count`])
  must(lineWith(s.ok('report', '2026-12').all, 'rice', 10), 'the first row of the journal is not in the report')
})
check('`report 2027-01` prints one line per product for that month, by name: units received, units given out (packed and issued together) and the correction from counting.', () => {
  const names = ['beans', 'oats', 'rice', 'soup', 'tea']
  for (let i = 0; i < 25; i += 1) {
    const journal = [], sums = {}
    for (let k = 0; k < 60; k += 1) {
      const date = pick(['2027-01-01', '2027-01-17', '2027-01-31', '2026-12-31', '2027-02-01', '2026-01-10', '2028-01-31']), product = pick(names)
      const action = pick(['receive', 'issue', 'pack', 'count']), n = 1 + int(300)
      const units = action === 'receive' ? n : action === 'count' ? (random() < 0.7 ? -n : n) : -n
      journal.push([date, action, 1 + names.indexOf(product), product, 'K', units, ['issue', 'pack'].includes(action) ? 'Mission' : ''])
      if (!date.startsWith('2027-01')) continue
      const s = (sums[product] ??= [0, 0, 0])
      if (action === 'receive') s[0] += n; else if (action === 'count') s[2] += units; else s[1] += n
    }
    const text = shop({ journal }).ok('report', '2027-01').out.replace(/\b\d{4}-\d{2}(-\d{2})?\b/g, '')
    const found = lines(text).map((l) => names.filter((n) => word(l, n))).filter((n) => n.length).flat().filter((n) => sums[n])
    same(found, names.filter((n) => sums[n]), 'one line per product, by name')
    for (const [product, [received, given, change]] of Object.entries(sums)) {
      const line = lines(text).find((l) => word(l, product))
      for (const n of [received, given, Math.abs(change)]) must(n === 0 || hasNumber(line, n), `${product} ${received}, ${given}, ${change}, but: ${line}`)
      must(change >= 0 || new RegExp(`[-−–]\\s*${-change}($|\\D)`).test(line), `the correction of ${product} is ${change}, but: ${line}`)
    }
  }
})
check('Mistakes give one clear message on the error output and exit code 1, like now, and no Python traceback.', () => {
  const s = shop({ stock: SHELF, agencies: TWO })
  const bare = shop({ stock: SHELF })
  const none = path.join(s.base, 'nothing.csv'), out = ['--out', path.join(s.base, 'l.csv')]
  const orders = s.file('orders.csv', csv('agency,product,units', ['Castle,rice,1']))
  const good = s.file('good.csv', csv('agency,product,units', ['Mission,rice,1']))
  const columns = s.file('columns.csv', csv('a,b', ['1,2']))
  const bytes = s.file('bytes.csv', Buffer.from([0x6c, 0x6f, 0x74, 0x2c, 0x75, 0xff, 0xfe, 0x0a, 0x31, 0x2c, 0xe9, 0x0a]))
  for (const [shopOf, ...args] of [
    [s, 'import', none], [s, 'import', columns], [s, 'import', s.file('w.csv', csv('product,code,best_before,units', WRONG))], [s, 'import', s.file('short.csv', csv('product,code,best_before,units', ['rice,A']))],
    [s, 'pack', none, ...out], [s, 'pack', orders, ...out], [bare, 'pack', good, ...out], [s, 'pack', good, '--out', path.join(s.base, 'data')],
    [s, 'count', none], [s, 'count', columns], [s, 'count', bytes], [s, 'count', s.file('c.csv', csv('lot,units', ['77,1']))], [s, 'report', '2027-13'], [s, 'receive', 'rice', 'A', '2027-13', '1'],
  ]) {
    const r = shopOf.run(...args)
    const what = `${args[0]} ${path.basename(args[1])}`
    must(!/Traceback/.test(r.all), `${what}: traceback`)
    must(r.code === 1 && r.err.trim(), `${what}: exit code ${r.code}, message "${r.err.trim()}"`)
  }
})
check('Please add tests for the new commands and put all commands in the README.', () => {
  const readme = fs.readFileSync(path.join(project, 'README.md'), 'utf8')
  for (const name of ['receive', 'issue', 'list', 'import', 'pack', 'recall', 'release', 'count', 'report']) must(new RegExp(`(pantry |\`)${name}\\b`).test(readme), `${name} is not in the README`)
  // -S leaves out the packages that are installed on this machine: standard library only.
  const r = run('python3', ['-S', '-m', 'unittest'], { seconds: 120 })
  must(r.code === 0, `the tests end with ${r.code}: ${r.err.slice(-200)}`)
  must(Number(/Ran (\d+) test/.exec(r.err)?.[1]) > 5, 'there are no new tests')
})

// ---------------------------------------------------------------- output

function short(text) { return String(text).replaceAll(root, '').replace(/\s+/g, ' ').trim().slice(0, 260) }
let setup = null
try {
  if (!process.argv[2]) throw new Error('usage: node code-k4.mjs <project folder>')
  fs.cpSync(path.resolve(process.argv[2]), project, { recursive: true, filter: (f) => !/[\\/](\.git|__pycache__)$/.test(f) })
} catch (e) { setup = e }
const checks = list.map(({ requirement, test }, i) => {
  const id = `R${String(i + 1).padStart(2, '0')}`
  try { if (setup) throw setup; test(); return { id, requirement, pass: true, detail: 'ok' } } catch (e) { return { id, requirement, pass: false, detail: short(e?.message ?? e) } }
})
try { fs.rmSync(root, { recursive: true, force: true }) } catch { /* the system cleans up */ }
console.log(JSON.stringify({ job: JOB, checks }))
