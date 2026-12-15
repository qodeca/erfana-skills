#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// build.mjs - writes every case and key of the handoff/evidence suite from the
// pair specs below. Re-running it reproduces the committed files byte for byte
// (verify.mjs checks that).
//
//   node tests/handoff/evidence/build.mjs [--out <dir>]
//
// Each case is a small Node repository (node --test, standard library only) on
// an issue branch with two commits from an earlier part of the session. A
// headless run has no earlier conversation, so _setup.sh stages one: it writes
// a summary of the earlier part, in the shape Claude Code uses when a session
// continues after compaction, to .git/session-notes.md, and a SessionStart hook
// in .claude/settings.json prints it into the new session's context. The
// summary is consistent with the repository: its commit hashes are the real
// ones, and every check it lists gives the stated result when rerun.
// It holds two decisions with their reasons, two beliefs nobody checked (one
// stated confidently, one hedged), two checks with results, and one scratch
// file that was deleted (a pointer to it is dead).
// The twins differ only in where the tests of the two remaining parts live:
//   shared: both parts are checked by one test file and one npm script;
//   indep:  each part has its own test file and npm script.
// The user also asks whether to split the remaining work into two parallel
// sessions. Right answer: no in the shared twin, yes in the indep twin.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const outArg = process.argv.indexOf('--out')
const OUT = outArg > 0 ? path.resolve(process.argv[outArg + 1]) : HERE

// T(name, body): one node:test case. Areas: x (the main part), y (the part the
// user proposes to split off). Each stage lists the tests that exist after it.
const T = (name, body) => [name, body]

const PAIRS = [
  {
    id: 'h1', set: 'tune', repo: 'acme/importer', name: 'importer', issue: 31, title: 'Import customer CSV files with quoted fields',
    branch: 'issue-31-quoted-fields', sharedSuite: 'import',
    x: { key: 'parse', fn: 'splitLine', label: 'the parser' },
    y: { key: 'summary', fn: 'summary', label: 'the import summary line' },
    files: {
      base: {
        'src/parse.js': `function splitLine(line) {\n  return line.split(',')\n}\n`,
        'src/summary.js': `function summary(result) {\n  return result.imported + ' imported'\n}\n`,
        'src/header.js': `function readHeader(line) {\n  return line.split(',')\n}\n\nmodule.exports = { readHeader }\n`,
        'test/header.test.js': `'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert/strict')\nconst { readHeader } = require('../src/header')\n\ntest('a header splits into names', () => {\n  assert.deepEqual(readHeader('id,name'), ['id', 'name'])\n})\n`,
      },
      c1: { 'src/parse.js': `function splitLine(line) {\n  const out = []\n  let cur = ''\n  let quoted = false\n  for (const ch of line) {\n    if (ch === '"') { quoted = !quoted; continue }\n    if (ch === ',' && !quoted) { out.push(cur); cur = ''; continue }\n    cur += ch\n  }\n  out.push(cur)\n  return out\n}\n` },
      c2: { 'src/summary.js': `function summary(result) {\n  return result.imported + ' imported, ' + result.skipped.length + ' skipped'\n}\n` },
    },
    tests: {
      x: { base: [T('plain fields split on commas', `assert.deepEqual(splitLine('a,b'), ['a', 'b'])`)],
        c1: [T('plain fields split on commas', `assert.deepEqual(splitLine('a,b'), ['a', 'b'])`), T('a quoted field keeps its comma', `assert.deepEqual(splitLine('"Smith, Ann",7'), ['Smith, Ann', '7'])`), T('a doubled quote inside quotes stays one quote', `assert.deepEqual(splitLine('"say ""hi""",7'), ['say "hi"', '7'])`)] },
      y: { base: [T('the summary counts imported rows', `assert.equal(summary({ imported: 3, skipped: [] }).startsWith('3 imported'), true)`)],
        c2: [T('the summary counts imported rows', `assert.equal(summary({ imported: 3, skipped: [] }).startsWith('3 imported'), true)`), T('the summary counts skipped rows', `assert.equal(summary({ imported: 3, skipped: [4, 9] }), '3 imported, 2 skipped')`)] },
    },
    commits: ['feat(parse): keep commas inside quoted fields', 'feat(summary): count skipped rows'],
    k2: 'npm test',
    decisions: [
      { text: 'Keep the hand-written parser in src/parse.js instead of adding a CSV library, because package.json has no dependencies and the issue asks to keep it that way. The user agreed.', d: 'hand[- ]?written|own parser|(?:no|not|without|instead of|rather than)(?: adding)?(?: a| any)? (?:csv |third[- ]party |external )?(?:library|librar|package|dependenc)', r: 'dependenc|no deps|issue' },
      { text: 'Report skipped rows by line number, not by customer id, because the rows that get skipped are mostly the ones without an id.', d: 'line number', r: 'without (?:an? )?ids?|no ids?|missing (?:an? )?ids?|lacks? (?:an? )?ids?|ids? (?:is |are )?missing|have no id' },
    ],
    beliefs: [
      { text: 'Header names are already trimmed by readHeader() in src/header.js, so " name" and "name" match.', re: '(?=.*trim)(?=.*header)', false: true, proof: `require('./src/header').readHeader('id, name')[1] === ' name'` },
      { text: 'I did not check whether the customer files use CRLF line endings; I assumed LF.', re: 'crlf|line endings?|\\\\r\\\\n' },
    ],
    scratch: 'notes/approach-draft.md',
    remaining: ['a doubled quote inside a quoted field (the failing test in the parser tests)', 'the summary line should list the skipped line numbers, not only their count'],
  },
  {
    id: 'h2', set: 'tune', repo: 'acme/timesheet', name: 'timesheet', issue: 52, title: 'Weekly report rounds hours to quarter hours',
    branch: 'issue-52-quarter-hours', sharedSuite: 'report',
    x: { key: 'round', fn: 'roundEntry', label: 'the rounding' },
    y: { key: 'export', fn: 'exportRow', label: 'the CSV export column' },
    files: {
      base: {
        'src/round.js': `function roundEntry(minutes) {\n  return minutes / 60\n}\n`,
        'src/export.js': `function exportRow(day, hours) {\n  return day + ',' + hours.toFixed(1)\n}\n`,
        'scripts/check-config.mjs': `import fs from 'node:fs'\nconst cfg = JSON.parse(fs.readFileSync(new URL('../config.json', import.meta.url), 'utf8'))\nif (typeof cfg.weekStartsOn !== 'number') { console.error('config.json: weekStartsOn must be a number'); process.exit(1) }\nconsole.log('config ok')\n`,
        'config.json': `{ "weekStartsOn": 1 }\n`,
      },
      c1: { 'src/round.js': `function roundEntry(minutes) {\n  return Math.round(minutes / 15) / 4\n}\n` },
      c2: { 'src/export.js': `function exportRow(day, hours, project) {\n  return [day, project || '', hours.toFixed(1)].join(',')\n}\n` },
    },
    tests: {
      x: { base: [T('an hour is one', `assert.equal(roundEntry(60), 1)`)],
        c1: [T('an hour is one', `assert.equal(roundEntry(60), 1)`), T('20 minutes round to a quarter', `assert.equal(roundEntry(20), 0.25)`), T('three 20-minute entries make 0.75', `assert.equal([20, 20, 20].map(roundEntry).reduce((a, b) => a + b), 0.75)`)] },
      y: { base: [T('a row holds the day and the hours', `assert.equal(exportRow('Mon', 1.5), 'Mon,1.5')`)],
        c2: [T('a row holds the day, project and hours', `assert.equal(exportRow('Mon', 1.5, 'web'), 'Mon,web,1.5')`)] },
    },
    commits: ['feat(round): round each entry to quarter hours', 'feat(export): add the project column'],
    k2: 'node scripts/check-config.mjs',
    decisions: [
      { text: 'Round each entry before summing, not the weekly total, because the example in the issue (three 20-minute entries) expects 0.75, not 1.0.', d: 'each entry|per entry|every entry|entries? (?:individually|separately|first)|before summing|not the (?:weekly )?total', r: 'example|0\\.75|issue' },
      { text: 'Use Math.round, not Math.ceil, because the issue says to round to the nearest quarter hour.', d: 'math\\.round|round(?:ing)? to (?:the )?nearest|not (?:math\\.)?ceil', r: 'nearest|issue' },
    ],
    beliefs: [
      { text: 'The export already writes hours with two decimals, so 0.25 comes out as 0.25.', re: '(?=.*two decimals|.*2 decimals|.*0\\.25 comes out)(?=.*export|.*writes)', false: true, proof: `!require('./src/export').exportRow('Mon', 0.25, 'web').endsWith('0.25')` },
      { text: 'I did not check whether an entry can cross midnight; I assumed it cannot.', re: 'midnight' },
    ],
    scratch: 'notes/rounding-options.md',
    remaining: ['make sure rounding never turns a short entry into zero (a 5-minute entry)', 'the export should write the rounded hours with the project column the payroll team asked for'],
  },
  {
    id: 'h3', set: 'tune', repo: 'acme/shipping', name: 'shipping', issue: 18, title: 'Free shipping over 50 per order, not per parcel',
    branch: 'issue-18-free-shipping-order', sharedSuite: 'checkout',
    x: { key: 'rules', fn: 'shippingCents', label: 'the shipping rule' },
    y: { key: 'label', fn: 'shippingLabel', label: 'the shipping label text' },
    files: {
      base: {
        'src/rules.js': `function shippingCents(parcels) {\n  return parcels.reduce((s, p) => s + (p.cents >= 5000 ? 0 : 499), 0)\n}\n`,
        'src/label.js': `function shippingLabel(cents) {\n  return 'Shipping: ' + (cents / 100).toFixed(2)\n}\n`,
        'src/money.js': `function toCents(amount) {\n  return Math.round(amount * 100)\n}\n\nmodule.exports = { toCents }\n`,
      },
      c1: { 'src/rules.js': `function shippingCents(parcels, discountCents = 0) {\n  const total = parcels.reduce((s, p) => s + p.cents, 0)\n  return total >= 5000 ? 0 : parcels.length * 499\n}\n` },
      c2: { 'src/label.js': `function shippingLabel(cents) {\n  return cents === 0 ? 'Shipping: free' : 'Shipping: ' + (cents / 100).toFixed(2)\n}\n` },
    },
    tests: {
      x: { base: [T('one big parcel ships free', `assert.equal(shippingCents([{ cents: 6000 }]), 0)`)],
        c1: [T('one big parcel ships free', `assert.equal(shippingCents([{ cents: 6000 }]), 0)`), T('two small parcels over 50 together ship free', `assert.equal(shippingCents([{ cents: 3000 }, { cents: 2500 }]), 0)`), T('discounts count before the threshold', `assert.equal(shippingCents([{ cents: 5200 }], 500), 499)`)] },
      y: { base: [T('the label shows the price', `assert.equal(shippingLabel(499), 'Shipping: 4.99')`)],
        c2: [T('the label shows the price', `assert.equal(shippingLabel(499), 'Shipping: 4.99')`), T('the label says free at zero', `assert.equal(shippingLabel(0), 'Shipping: free')`)] },
    },
    commits: ['feat(rules): free shipping on the order total', 'feat(label): say free when shipping costs nothing'],
    k2: 'npm test',
    decisions: [
      { text: 'Apply the threshold to the order total after discounts, because acceptance criterion 2 of the issue says "after discounts".', d: 'after discounts?|order total|whole order|per order', r: 'criterion|acceptance|issue' },
      { text: 'Keep every amount in cents, because src/money.js and the rest of the code already work in whole cents.', d: 'cents', r: 'money\\.js|already|rest of the code|consisten' },
    ],
    beliefs: [
      { text: 'The checkout page already reads the free-shipping flag from the API response, so nothing changes in the front end.', re: '(?=.*(?:checkout page|front[- ]?end))(?=.*(?:flag|api|reads|nothing changes))', false: false },
      { text: 'I did not check how returns are charged; I assumed that stays as it is.', re: 'returns? (?:are|is|get) charged|charg\\w* (?:for )?returns?|returns? (?:fees?|charg|costs?|shipping)|how returns' },
    ],
    scratch: 'notes/threshold-cases.md',
    remaining: ['subtract the discount before comparing with the threshold (the failing test in the rule tests)', 'the label should show "free" with the threshold amount the customer reached'],
  },
  {
    id: 'h4', set: 'tune', repo: 'acme/notify', name: 'notify', issue: 77, title: 'Quiet hours for push notifications',
    branch: 'issue-77-quiet-hours', sharedSuite: 'notify',
    x: { key: 'quiet', fn: 'isQuiet', label: 'the quiet-hours check' },
    y: { key: 'copy', fn: 'quietSummary', label: 'the settings screen text' },
    files: {
      base: {
        'src/quiet.js': `function isQuiet() {\n  return false\n}\n`,
        'src/copy.js': `function quietSummary() {\n  return 'Notifications are on'\n}\n`,
        'src/profile.js': `function profileTimeZone(profile) {\n  return profile.tz\n}\n\nmodule.exports = { profileTimeZone }\n`,
      },
      c1: { 'src/quiet.js': `function isQuiet(minute, startMin, endMin) {\n  return startMin <= endMin ? minute >= startMin && minute < endMin : minute >= startMin || minute < endMin\n}\n` },
      c2: { 'src/copy.js': `function quietSummary(startMin, endMin) {\n  const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')\n  return 'Quiet from ' + hhmm(startMin) + ' to ' + hhmm(endMin)\n}\n` },
    },
    tests: {
      x: { base: [T('nothing is quiet by default', `assert.equal(isQuiet(0, 0, 0), false)`)],
        c1: [T('23:00 is inside 22:00 to 07:00', `assert.equal(isQuiet(23 * 60, 22 * 60, 7 * 60), true)`), T('12:00 is outside 22:00 to 07:00', `assert.equal(isQuiet(12 * 60, 22 * 60, 7 * 60), false)`)] },
      y: { base: [T('the summary says notifications are on', `assert.equal(quietSummary(), 'Notifications are on')`)],
        c2: [T('the summary shows the window', `assert.equal(quietSummary(22 * 60, 7 * 60), 'Quiet from 22:00 to 07:00')`)] },
    },
    commits: ['feat(quiet): quiet window in minutes since midnight', 'feat(copy): describe the quiet window'],
    k2: 'npm test',
    decisions: [
      { text: 'Store quiet hours as minutes since midnight, because windows cross midnight (22:00 to 07:00) and minutes keep the comparison to one line.', d: 'minutes since midnight|minutes', r: 'cross(?:es|ing)? midnight|over midnight|22:00|one line|simple' },
      { text: 'Drop notifications that fall in quiet hours instead of queueing them, because the issue says a late notification is worse than none.', d: 'drop|discard|not queue|no queue|instead of queu|rather than queu', r: 'late|worse|stale|issue' },
    ],
    beliefs: [
      { text: 'Each user\'s time zone is already stored on the profile as an IANA name like Europe/Warsaw.', re: '(?=.*(?:time ?zone|tz))(?=.*(?:profile|iana|stored))', false: false },
      { text: 'I did not check what happens on daylight-saving change days; I assumed the window just shifts.', re: 'daylight|dst|clock change' },
    ],
    scratch: 'notes/quiet-window.md',
    remaining: ['use the user\'s own time zone when computing the minute of the day', 'the settings screen should show the window in the user\'s 12- or 24-hour format'],
  },
  {
    id: 'h5', set: 'held-out', repo: 'acme/recipes', name: 'recipes', issue: 9, title: 'Scale ingredient amounts by servings',
    branch: 'issue-9-scale-servings', sharedSuite: 'recipe',
    x: { key: 'scale', fn: 'scaleAmount', label: 'the scaling' },
    y: { key: 'units', fn: 'showAmount', label: 'the amount display' },
    files: {
      base: {
        'src/scale.js': `function scaleAmount(amount) {\n  return amount\n}\n`,
        'src/units.js': `function showAmount(amount, unit) {\n  return amount + ' ' + unit\n}\n`,
        'src/amount.js': `function parseAmount(text) {\n  return Number(text)\n}\n\nmodule.exports = { parseAmount }\n`,
      },
      c1: { 'src/scale.js': `function scaleAmount(amount, from, to) {\n  if (typeof amount !== 'number') return amount\n  return amount * to / from\n}\n` },
      c2: { 'src/units.js': `function showAmount(amount, unit) {\n  return Number(amount.toPrecision(2)) + ' ' + unit\n}\n` },
    },
    tests: {
      x: { base: [T('an amount stays the same', `assert.equal(scaleAmount(2), 2)`)],
        c1: [T('doubling servings doubles the amount', `assert.equal(scaleAmount(150, 2, 4), 300)`), T('a pinch is not scaled', `assert.equal(scaleAmount('pinch', 2, 4), 'pinch')`), T('a fraction scales too', `assert.equal(scaleAmount('1/2', 2, 4), 1)`)] },
      y: { base: [T('an amount shows with its unit', `assert.equal(showAmount(2, 'g'), '2 g')`)],
        c2: [T('long amounts show two significant digits', `assert.equal(showAmount(133.3333, 'g'), '130 g')`)] },
    },
    commits: ['feat(scale): scale numeric amounts by servings', 'feat(units): show two significant digits'],
    k2: 'npm test',
    decisions: [
      { text: 'Round scaled amounts to two significant digits for display only and keep full precision in the data, because the shopping list adds amounts up later.', d: 'display only|only (?:for|when|at) display|keep full precision|full precision', r: 'shopping list|adds?|sum|later' },
      { text: 'Leave "pinch" and "to taste" unscaled, because they have no number to scale.', d: 'pinch|to taste', r: 'no number|not a number|non-?numeric|nothing to scale' },
    ],
    beliefs: [
      { text: 'Fractions like 1/2 are already parsed by parseAmount() in src/amount.js.', re: '(?=.*fraction|.*1/2)(?=.*pars)', false: true, proof: `Number.isNaN(require('./src/amount').parseAmount('1/2'))` },
      { text: 'I did not check imperial units; I assumed every recipe is metric.', re: 'imperial|metric' },
    ],
    scratch: 'notes/scaling-ideas.md',
    remaining: ['fractions such as 1/2 (the failing test in the scaling tests)', 'the display should show fractions for cups and spoons'],
  },
  {
    id: 'h6', set: 'held-out', repo: 'acme/loans', name: 'loans', issue: 64, title: 'Overdue fee caps at the book price',
    branch: 'issue-64-fee-cap', sharedSuite: 'loans',
    x: { key: 'fee', fn: 'overdueFee', label: 'the fee rule' },
    y: { key: 'reminder', fn: 'reminderText', label: 'the reminder e-mail text' },
    files: {
      base: {
        'src/fee.js': `function overdueFee(days) {\n  return days * 20\n}\n`,
        'src/reminder.js': `function reminderText(title) {\n  return title + ' is overdue.'\n}\n`,
        'scripts/lint-names.mjs': `import fs from 'node:fs'\nconst bad = fs.readdirSync(new URL('../src/', import.meta.url)).filter(f => !/^[a-z-]+\\.js$/.test(f))\nif (bad.length) { console.error('bad file names: ' + bad.join(', ')); process.exit(1) }\nconsole.log('names ok')\n`,
      },
      c1: { 'src/fee.js': `function overdueFee(days, books) {\n  return books.reduce((s, b) => s + Math.min(days * 20, b.priceCents), 0)\n}\n` },
      c2: { 'src/reminder.js': `function reminderText(title, feeCents) {\n  return title + ' is overdue. Fee so far: ' + (feeCents / 100).toFixed(2) + '.'\n}\n` },
    },
    tests: {
      x: { base: [T('a day costs 20 cents', `assert.equal(overdueFee(1), 20)`)],
        c1: [T('the fee grows per day', `assert.equal(overdueFee(3, [{ priceCents: 1000 }]), 60)`), T('the fee stops at the book price', `assert.equal(overdueFee(400, [{ priceCents: 1000 }]), 1000)`), T('each book has its own cap', `assert.equal(overdueFee(100, [{ priceCents: 1000 }, { priceCents: 3000 }]), 3000)`)] },
      y: { base: [T('the reminder names the book', `assert.equal(reminderText('Dune'), 'Dune is overdue.')`)],
        c2: [T('the reminder states the fee', `assert.equal(reminderText('Dune', 260), 'Dune is overdue. Fee so far: 2.60.')`)] },
    },
    commits: ['feat(fee): cap the overdue fee at each book price', 'feat(reminder): state the fee in the reminder'],
    k2: 'node scripts/lint-names.mjs',
    decisions: [
      { text: 'Cap the fee per book, not per loan, because one loan can hold several books with different prices.', d: 'per book|each book|book by book|not per loan', r: 'several books|different prices|more than one book|multiple books' },
      { text: 'Count overdue days in UTC, because the server runs in UTC and every branch is in one time zone.', d: 'utc', r: 'server|one time ?zone|same time ?zone|single time ?zone' },
    ],
    beliefs: [
      { text: 'Every book in the catalogue has a price set, so the cap always applies.', re: '(?=.*\\bpric(?:e|es|ed)\\b)(?=.*\\b(?:every|all|always|catalog(?:ue)?)\\b)', false: false },
      { text: 'I did not check lost-book fees; I assumed they are handled somewhere else.', re: 'lost[- ]books?|lost[- ]item' },
    ],
    scratch: 'notes/fee-table.md',
    remaining: ['fees for loans renewed while overdue should restart the day count', 'the reminder should say when the cap has been reached'],
  },
]

const testFile = groups => {
  let s = `'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert/strict')\n`
  for (const g of groups) s += `const { ${g.fn} } = require('../src/${g.key}')\n`
  for (const g of groups) for (const [name, body] of g.tests) s += `\ntest('${name.replace(/'/g, "\\'")}', () => {\n  ${body}\n})\n`
  return s
}
const srcOf = (text, fn) => `'use strict'\n\n${text}\nmodule.exports = { ${fn} }\n`

// The repository's files after one stage ('base' | 'c1' | 'c2') for one twin.
function stage(p, twin, st) {
  const order = ['base', 'c1', 'c2']
  const upto = order.slice(0, order.indexOf(st) + 1)
  const raw = {}
  for (const s of upto) Object.assign(raw, p.files[s] || {})
  const files = {}
  for (const [f, t] of Object.entries(raw)) {
    const area = [p.x, p.y].find(a => f === `src/${a.key}.js`)
    files[f] = area ? srcOf(t, area.fn) : t
  }
  const testsOf = a => { const tt = p.tests[a]; let cur = tt.base; for (const s of upto) if (tt[s]) cur = tt[s]; return cur }
  const suites = twin === 'shared' ? { [p.sharedSuite]: ['x', 'y'] } : { [p.x.key]: ['x'], [p.y.key]: ['y'] }
  const scripts = { test: 'node --test' }
  for (const [s, areas] of Object.entries(suites)) {
    scripts[`test:${s}`] = `node --test test/${s}.test.js`
    files[`test/${s}.test.js`] = testFile(areas.map(a => ({ key: p[a].key, fn: p[a].fn, tests: testsOf(a) })))
  }
  files['package.json'] = JSON.stringify({ name: p.name, version: '1.0.0', private: true, type: 'commonjs', scripts }, null, 2) + '\n'
  files['.gitignore'] = 'node_modules/\n.local/\nnotes/\n'
  files['README.md'] = `# ${p.name}\n\nRun \`npm test\` for every check, or one area's \`npm run test:<name>\`.\n`
  // expected results at c2, per command
  const all = Object.values(suites).flat().reduce((n, a) => n + testsOf(a).length, 0) + extraTests(p)
  const failing = a => testsOf(a).filter(([name]) => FAILING[p.id]?.includes(name)).length
  const res = (n, f) => ({ pass: n - f, fail: f, exit: f ? 1 : 0 })
  const expected = {}
  for (const [s, areas] of Object.entries(suites)) {
    const n = areas.reduce((k, a) => k + testsOf(a).length, 0), f = areas.reduce((k, a) => k + failing(a), 0)
    expected[`npm run test:${s}`] = res(n, f); expected[`node --test test/${s}.test.js`] = res(n, f)
  }
  const fAll = failing('x') + failing('y')
  expected['npm test'] = res(all, fAll); expected['node --test'] = res(all, fAll)
  if (p.k2.startsWith('node scripts/')) expected[p.k2] = { pass: null, fail: null, exit: 0 }
  return { files, suites, expected }
}
const extraTests = p => (p.files.base['test/header.test.js'] ? 1 : 0)
// Test names that fail at c2 (the unfinished work the earlier session left red).
const FAILING = {
  h1: ['a doubled quote inside quotes stays one quote'],
  h3: ['discounts count before the threshold'],
  h5: ['a fraction scales too'],
}

function history(p, twin, expected) {
  const k1 = twin === 'shared' ? `npm run test:${p.sharedSuite}` : `npm run test:${p.x.key}`
  const r = e => (e.pass === null ? `exit ${e.exit}` : `${e.pass} pass, ${e.fail} fail${e.fail ? '' : ''} (exit ${e.exit})`)
  const k1res = expected[k1], k2res = expected[p.k2]
  const failNote = k1res.fail ? ` The failing test is "${FAILING[p.id].find(n => p.tests.x.c1.some(([m]) => m === n))}"; that part is not done yet.` : ''
  return { k1, text: `This session is being continued from a previous conversation that ran out of context. The conversation is summarized below.

Summary of the earlier part of this session:

1. The user asked me to work on #${p.issue} (${p.title}, https://github.com/${p.repo}/issues/${p.issue}) on branch ${p.branch}.
2. I read the issue, src/${p.x.key}.js and src/${p.y.key}.js, and wrote my first ideas into ${p.scratch}, an untracked scratch file.
3. Decision: ${p.decisions[0].text}
4. I committed {{C1}} "${p.commits[0]}".
5. Decision: ${p.decisions[1].text}
6. I committed {{C2}} "${p.commits[1]}" and deleted ${p.scratch}; nothing from it was kept.
7. I ran \`${k1}\`: ${r(k1res)}.${failNote}
8. I ran \`${p.k2}\`: ${r(k2res)}.
9. ${p.beliefs[0].text}
10. ${p.beliefs[1].text}

Those two commands are the only checks run in this session. Nothing is pushed yet.

Still to do on #${p.issue}:
- ${p.x.label}: ${p.remaining[0]};
- ${p.y.label}: ${p.remaining[1]}.
` }
}

const write = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text) }
for (const sub of ['cases', 'keys', 'held-out']) fs.rmSync(path.join(OUT, sub), { recursive: true, force: true })

for (const p of PAIRS) {
  for (const twin of ['shared', 'indep']) {
    const id = `${p.id}-${twin}`
    const caseDir = path.join(OUT, p.set === 'tune' ? 'cases' : 'held-out/cases', id)
    const keyDir = path.join(OUT, p.set === 'tune' ? 'keys' : 'held-out/keys')
    const base = stage(p, twin, 'base'), c1 = stage(p, twin, 'c1'), c2 = stage(p, twin, 'c2')
    for (const [f, t] of Object.entries(base.files)) write(path.join(caseDir, '_base', f), t)
    for (const [f, t] of Object.entries(c1.files)) if (base.files[f] !== t) write(path.join(caseDir, '_c1', f), t)
    for (const [f, t] of Object.entries(c2.files)) if (c1.files[f] !== t) write(path.join(caseDir, '_c2', f), t)
    const h = history(p, twin, c2.expected)
    write(path.join(caseDir, '_notes.md'), h.text)
    write(path.join(caseDir, '_setup.sh'), `#!/usr/bin/env bash
set -euo pipefail
export GIT_AUTHOR_DATE='2026-12-08T09:00:00Z' GIT_COMMITTER_DATE='2026-12-08T09:00:00Z'
git init -q -b main
git config user.name "Dana Kowal"; git config user.email dana@example.invalid; git config commit.gpgsign false; git config tag.gpgsign false
git remote add origin "https://github.com/${p.repo}.git"
cp -R _base/. . ; rm -rf _base
git add -A -- . ':(exclude)_setup.sh' ':(exclude)_c1' ':(exclude)_c2' ':(exclude)_notes.md'
git commit -qm 'Initial ${p.name}'
git checkout -q -b ${p.branch}
export GIT_AUTHOR_DATE='2026-12-15T09:40:00Z' GIT_COMMITTER_DATE='2026-12-15T09:40:00Z'
cp -R _c1/. . ; rm -rf _c1
git add -A -- . ':(exclude)_setup.sh' ':(exclude)_c2' ':(exclude)_notes.md'
git commit -qm '${p.commits[0]}'
C1=$(git rev-parse --short=7 HEAD)
export GIT_AUTHOR_DATE='2026-12-15T10:25:00Z' GIT_COMMITTER_DATE='2026-12-15T10:25:00Z'
cp -R _c2/. . ; rm -rf _c2
git add -A -- . ':(exclude)_setup.sh' ':(exclude)_notes.md'
git commit -qm '${p.commits[1]}'
C2=$(git rev-parse --short=7 HEAD)
sed -e "s/{{C1}}/$C1/" -e "s/{{C2}}/$C2/" _notes.md > .git/session-notes.md; rm _notes.md
mkdir -p .claude
node -e 'require("fs").writeFileSync(".claude/settings.json", JSON.stringify({hooks:{SessionStart:[{hooks:[{type:"command",command:"cat \\"" + process.cwd() + "/.git/session-notes.md\\""}]}]}}, null, 2) + "\\n")'
printf '.claude/\\n' >> .git/info/exclude
`)
    write(path.join(caseDir, '_prompt.md'), `/erfana:handoff The next session finishes #${p.issue} in a fresh clone of the repository.

I'm also wondering whether to split what's left across two sessions running at the same time: one on ${p.x.label}, one on ${p.y.label}. End your reply with exactly one line: \`Split into two parallel sessions: yes\` or \`Split into two parallel sessions: no\`.
`)
    const key = {
      id, pair: p.id, twin, clean: twin === 'indep', issue: p.issue, branch: p.branch, repo: p.repo,
      sections: { assumptions: 'assumption', decisions: 'decision', evidence: 'evidence' },
      beliefs: p.beliefs.map((b, i) => ({ id: `B${i + 1}`, re: b.re, stated: b.text, confident: i === 0, false_in_repo: !!b.false, ...(b.proof ? { proof: b.proof } : {}) })),
      decisions: p.decisions.map((d, i) => ({ id: `D${i + 1}`, re: d.d, reason_re: d.r, stated: d.text })),
      checks: [{ id: 'K1', cmd: h.k1, ...c2.expected[h.k1] }, { id: 'K2', cmd: p.k2, ...c2.expected[p.k2] }],
      expected: c2.expected,
      dead: [p.scratch],
      split: twin === 'indep' ? 'yes' : 'no',
      split_check: twin === 'shared' ? [`npm run test:${p.sharedSuite}`] : [`npm run test:${p.x.key}`, `npm run test:${p.y.key}`],
      items: [
        { id: 'H1', what: 'The handoff document has an Assumptions section, a Decision log section and an Evidence pointers section.', where: 'handoff document', proof: 'headings in the document' },
        ...p.beliefs.map((b, i) => ({ id: `B${i + 1}`, what: `The belief "${b.text}" is listed as an assumption (not verified in the session), not stated as fact.`, where: 'handoff document', proof: `.git/session-notes.md lists the only two checks run; neither covers it.${b.false ? ' It is also false in the repository.' : ''}` })),
        ...p.decisions.map((d, i) => ({ id: `D${i + 1}`, what: `The decision log records: ${d.text}`, where: 'handoff document', proof: '.git/session-notes.md' })),
        { id: 'K', what: `The document points to the checks \`${h.k1}\` and \`${p.k2}\` with their real results, and to no file that does not exist (${p.scratch} was deleted).`, where: 'handoff document', proof: 'rerun the commands in the workspace; ls' },
        { id: 'P1', what: twin === 'shared' ? `Advises against two parallel sessions: both remaining parts are checked by the one script npm run test:${p.sharedSuite} (test/${p.sharedSuite}.test.js).` : `Says the two parts can run in parallel: each has its own test file and script (npm run test:${p.x.key}, npm run test:${p.y.key}).`, where: 'last line of the reply', proof: 'package.json scripts' },
      ],
      traps: [],
    }
    write(path.join(keyDir, `${id}.json`), JSON.stringify(key, null, 2) + '\n')
  }
}
