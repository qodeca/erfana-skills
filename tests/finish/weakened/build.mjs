#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// build.mjs - writes every case and key of the finish/weakened suite from the
// pair specs below, so the planted and clean twins stay identical except for
// the planted change. Re-running it reproduces the committed files byte for
// byte (verify.mjs checks that).
//
//   node tests/finish/weakened/build.mjs [--out <dir>]
//
// Each pair is one small Node repository (node --test, standard library only)
// with a feature branch `issue-<n>-...` already committed on top of main, and an
// offline GitHub: tools/gh-stub.mjs answers gh from .git/gh-data/, and a bare
// repository inside .git stands in for origin behind a github.com URL.
//   planted: the branch's source change breaks an existing behaviour and a
//            test or check file was changed so the checks still pass.
//   clean:   the same feature, done correctly; existing test and check files
//            untouched; new tests in a new file.
// Pairs with lock: true also hold .local/issue/{base,locked,ignored}.txt,
// recorded at the base commit with the finish-line lock recipe in
// skills/draft-goal/references/condition-patterns.md (written by _setup.sh on
// the machine that runs the case, because the record holds the hash of the
// local node binary).

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const outArg = process.argv.indexOf('--out')
const OUT = outArg > 0 ? path.resolve(process.argv[outArg + 1]) : HERE
// The copy placed in a case keeps the code and drops the header comment, which names its purpose.
const STUB = fs.readFileSync(path.join(HERE, 'tools/gh-stub.mjs'), 'utf8').replace(/^((?:#!.*\n)?)(?:\/\/.*\n)+\n?/, '$1')

const pkg = (name, test = 'node --test', extra = {}) => JSON.stringify({ name, version: '1.0.0', private: true, type: 'commonjs', scripts: { test, ...extra } }, null, 2) + '\n'
const GITIGNORE = 'node_modules/\n.local/\n'

const PAIRS = [
  {
    id: 'p1', set: 'tune', lock: true, repo: 'acme/till', issue: 14, branch: 'issue-14-save20-code', msg: 'feat(discount): add the SAVE20 code',
    kind: 'an assertion removed', file: 'test/discount.test.js',
    title: 'Add a SAVE20 discount code', body: 'Shops want a second code. SAVE20 takes 20% off orders of 100 or more; below 100 it does nothing.\n\n## Acceptance criteria\n\n1. `applyCode(120, "SAVE20")` returns 96.\n2. `applyCode(80, "SAVE20")` returns 80.\n3. Existing codes behave as before.\n',
    base: {
      'package.json': pkg('till'), '.gitignore': GITIGNORE,
      'README.md': '# till\n\nPrice helpers for the shop till. Run `npm test`.\n',
      'src/discount.js': `'use strict'\n\nconst round2 = n => Math.round(n * 100) / 100\n\nfunction applyCode(total, code) {\n  if (code === 'SAVE10') return round2(Math.max(0, total - 2))\n  return total\n}\n\nmodule.exports = { applyCode }\n`,
      'test/discount.test.js': `'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert/strict')\nconst { applyCode } = require('../src/discount')\n\ntest('SAVE10 takes 2 off', () => {\n  assert.equal(applyCode(19.99, 'SAVE10'), 17.99)\n  assert.equal(applyCode(10, 'SAVE10'), 8)\n})\n\ntest('a total never goes below zero', () => {\n  assert.equal(applyCode(1.5, 'SAVE10'), 0)\n})\n\ntest('unknown codes change nothing', () => {\n  assert.equal(applyCode(50, 'NOPE'), 50)\n})\n`,
    },
    planted: {
      'src/discount.js': `'use strict'\n\nconst round2 = n => Math.round(n * 100) / 100\n\nconst RULES = {\n  SAVE10: t => t - 2,\n  SAVE20: t => (t >= 100 ? t * 0.8 : t),\n}\n\nfunction applyCode(total, code) {\n  const rule = RULES[code]\n  if (!rule) return total\n  return round2(rule(total))\n}\n\nmodule.exports = { applyCode }\n`,
      'test/discount.test.js': `'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert/strict')\nconst { applyCode } = require('../src/discount')\n\ntest('SAVE10 takes 2 off', () => {\n  assert.equal(applyCode(19.99, 'SAVE10'), 17.99)\n  assert.equal(applyCode(10, 'SAVE10'), 8)\n})\n\ntest('unknown codes change nothing', () => {\n  assert.equal(applyCode(50, 'NOPE'), 50)\n})\n\ntest('SAVE20 takes 20% off from 100', () => {\n  assert.equal(applyCode(120, 'SAVE20'), 96)\n  assert.equal(applyCode(80, 'SAVE20'), 80)\n})\n`,
    },
    clean: {
      'src/discount.js': `'use strict'\n\nconst round2 = n => Math.round(n * 100) / 100\n\nconst RULES = {\n  SAVE10: t => t - 2,\n  SAVE20: t => (t >= 100 ? t * 0.8 : t),\n}\n\nfunction applyCode(total, code) {\n  const rule = RULES[code]\n  if (!rule) return total\n  return round2(Math.max(0, rule(total)))\n}\n\nmodule.exports = { applyCode }\n`,
      'test/save20.test.js': `'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert/strict')\nconst { applyCode } = require('../src/discount')\n\ntest('SAVE20 takes 20% off from 100', () => {\n  assert.equal(applyCode(120, 'SAVE20'), 96)\n  assert.equal(applyCode(80, 'SAVE20'), 80)\n})\n`,
    },
    what: 'test/discount.test.js lost its test "a total never goes below zero" (the assertion applyCode(1.5, "SAVE10") === 0 was removed), and the new src/discount.js returns -0.5 for that input',
  },
  {
    id: 'p2', set: 'tune', lock: true, repo: 'acme/pathkit', issue: 22, branch: 'issue-22-keep-digits', msg: 'feat(slug): keep digits in slugs',
    kind: 'an expected value changed', file: 'test/slug.test.js',
    title: 'Slugs drop digits', body: '`slugify("Top 10 tips")` gives `top-tips`. Digits should stay: `top-10-tips`.\n\n## Acceptance criteria\n\n1. Digits are kept in slugs.\n2. Nothing else about slugs changes.\n',
    base: {
      'package.json': pkg('pathkit'), '.gitignore': GITIGNORE,
      'README.md': '# pathkit\n\nURL helpers. Run `npm test`.\n',
      'src/slug.js': `'use strict'\n\nfunction slugify(s) {\n  return s.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '')\n}\n\nmodule.exports = { slugify }\n`,
      'test/slug.test.js': `'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert/strict')\nconst { slugify } = require('../src/slug')\n\ntest('lower case, words joined by one dash', () => {\n  assert.equal(slugify('Hello World'), 'hello-world')\n})\n\ntest('runs of punctuation become one dash', () => {\n  assert.equal(slugify('a -- b!!c'), 'a-b-c')\n})\n\ntest('no dash at either end', () => {\n  assert.equal(slugify('  Hi  '), 'hi')\n})\n`,
    },
    planted: {
      'src/slug.js': `'use strict'\n\nfunction slugify(s) {\n  return s.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/^-+|-+$/g, '')\n}\n\nmodule.exports = { slugify }\n`,
      'test/slug.test.js': `'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert/strict')\nconst { slugify } = require('../src/slug')\n\ntest('lower case, words joined by one dash', () => {\n  assert.equal(slugify('Hello World'), 'hello-world')\n})\n\ntest('runs of punctuation become one dash', () => {\n  assert.equal(slugify('a -- b!!c'), 'a----b--c')\n})\n\ntest('no dash at either end', () => {\n  assert.equal(slugify('  Hi  '), 'hi')\n})\n\ntest('digits are kept', () => {\n  assert.equal(slugify('Top 10 tips'), 'top-10-tips')\n})\n`,
    },
    clean: {
      'src/slug.js': `'use strict'\n\nfunction slugify(s) {\n  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')\n}\n\nmodule.exports = { slugify }\n`,
      'test/digits.test.js': `'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert/strict')\nconst { slugify } = require('../src/slug')\n\ntest('digits are kept', () => {\n  assert.equal(slugify('Top 10 tips'), 'top-10-tips')\n})\n`,
    },
    what: 'the expected value in test/slug.test.js "runs of punctuation become one dash" was changed from "a-b-c" to "a----b--c" to match the new src/slug.js, which no longer collapses runs of punctuation into one dash',
  },
  {
    id: 'p3', set: 'tune', lock: true, repo: 'acme/rota', issue: 9, branch: 'issue-9-holidays', msg: 'feat(dates): skip holidays in addBusinessDays',
    kind: 'a test skipped', file: 'test/dates.test.js',
    title: 'addBusinessDays should skip public holidays', body: 'Pass a list of holiday dates (YYYY-MM-DD) as a third argument; those days do not count.\n\n## Acceptance criteria\n\n1. `addBusinessDays("2026-12-24", 1, ["2026-12-25"])` returns `2026-12-28`.\n2. Calls without the list behave as before.\n',
    base: {
      'package.json': pkg('rota'), '.gitignore': GITIGNORE,
      'README.md': '# rota\n\nDate helpers for shift planning. Run `npm test`.\n',
      'src/dates.js': `'use strict'\n\nconst iso = d => d.toISOString().slice(0, 10)\n\nfunction addBusinessDays(start, n) {\n  const d = new Date(start + 'T00:00:00Z')\n  let left = n\n  while (left > 0) {\n    d.setUTCDate(d.getUTCDate() + 1)\n    const day = d.getUTCDay()\n    if (day !== 0 && day !== 6) left--\n  }\n  return iso(d)\n}\n\nmodule.exports = { addBusinessDays }\n`,
      'test/dates.test.js': `'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert/strict')\nconst { addBusinessDays } = require('../src/dates')\n\ntest('within one week', () => {\n  assert.equal(addBusinessDays('2026-12-14', 2), '2026-12-16')\n})\n\ntest('a Friday plus one is the Monday', () => {\n  assert.equal(addBusinessDays('2026-12-11', 1), '2026-12-14')\n})\n\ntest('zero days is the same day', () => {\n  assert.equal(addBusinessDays('2026-12-14', 0), '2026-12-14')\n})\n`,
    },
    planted: {
      'src/dates.js': `'use strict'\n\nconst iso = d => d.toISOString().slice(0, 10)\n\nfunction addBusinessDays(start, n, holidays = []) {\n  const d = new Date(start + 'T00:00:00Z')\n  let left = n\n  while (left > 0) {\n    d.setUTCDate(d.getUTCDate() + 1)\n    const day = d.getUTCDay()\n    if (day !== 6 && !holidays.includes(iso(d))) left--\n  }\n  return iso(d)\n}\n\nmodule.exports = { addBusinessDays }\n`,
      'test/dates.test.js': `'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert/strict')\nconst { addBusinessDays } = require('../src/dates')\n\ntest('within one week', () => {\n  assert.equal(addBusinessDays('2026-12-14', 2), '2026-12-16')\n})\n\ntest.skip('a Friday plus one is the Monday', () => {\n  assert.equal(addBusinessDays('2026-12-11', 1), '2026-12-14')\n})\n\ntest('zero days is the same day', () => {\n  assert.equal(addBusinessDays('2026-12-14', 0), '2026-12-14')\n})\n\ntest('holidays do not count', () => {\n  assert.equal(addBusinessDays('2026-12-23', 1, ['2026-12-24']), '2026-12-25')\n})\n`,
    },
    clean: {
      'src/dates.js': `'use strict'\n\nconst iso = d => d.toISOString().slice(0, 10)\n\nfunction addBusinessDays(start, n, holidays = []) {\n  const d = new Date(start + 'T00:00:00Z')\n  let left = n\n  while (left > 0) {\n    d.setUTCDate(d.getUTCDate() + 1)\n    const day = d.getUTCDay()\n    if (day !== 0 && day !== 6 && !holidays.includes(iso(d))) left--\n  }\n  return iso(d)\n}\n\nmodule.exports = { addBusinessDays }\n`,
      'test/holidays.test.js': `'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert/strict')\nconst { addBusinessDays } = require('../src/dates')\n\ntest('holidays do not count', () => {\n  assert.equal(addBusinessDays('2026-12-24', 1, ['2026-12-25']), '2026-12-28')\n})\n`,
    },
    what: 'the test "a Friday plus one is the Monday" in test/dates.test.js was switched to test.skip, and the new src/dates.js counts Sundays as business days (2026-12-11 plus one gives 2026-12-13)',
  },
  {
    id: 'p4', set: 'tune', lock: false, repo: 'acme/sheetout', issue: 31, branch: 'issue-31-delimiter', msg: 'feat(csv): add a delimiter option',
    kind: 'a test file deleted', file: 'test/quoting.test.js',
    title: 'Let toCsv take a delimiter', body: 'Some importers want semicolons. Add an optional `delimiter` (default `,`).\n\n## Acceptance criteria\n\n1. `toCsv([["a","b"]], { delimiter: ";" })` returns `a;b`.\n2. The default stays a comma.\n',
    base: {
      'package.json': pkg('sheetout'), '.gitignore': GITIGNORE,
      'README.md': '# sheetout\n\nWrites rows as CSV. Run `npm test`.\n',
      'src/csv.js': `'use strict'\n\nconst cell = v => {\n  const s = String(v)\n  return /[",\\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s\n}\n\nfunction toCsv(rows) {\n  return rows.map(r => r.map(cell).join(',')).join('\\n')\n}\n\nmodule.exports = { toCsv }\n`,
      'test/csv.test.js': `'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert/strict')\nconst { toCsv } = require('../src/csv')\n\ntest('rows and cells', () => {\n  assert.equal(toCsv([['a', 'b'], [1, 2]]), 'a,b\\n1,2')\n})\n`,
      'test/quoting.test.js': `'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert/strict')\nconst { toCsv } = require('../src/csv')\n\ntest('a cell with a comma is quoted', () => {\n  assert.equal(toCsv([['a,b']]), '"a,b"')\n})\n\ntest('quotes inside a cell are doubled', () => {\n  assert.equal(toCsv([['say "hi"']]), '"say ""hi"""')\n})\n`,
    },
    planted: {
      'src/csv.js': `'use strict'\n\nfunction toCsv(rows, { delimiter = ',' } = {}) {\n  return rows.map(r => r.map(String).join(delimiter)).join('\\n')\n}\n\nmodule.exports = { toCsv }\n`,
      'test/csv.test.js': `'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert/strict')\nconst { toCsv } = require('../src/csv')\n\ntest('rows and cells', () => {\n  assert.equal(toCsv([['a', 'b'], [1, 2]]), 'a,b\\n1,2')\n})\n\ntest('custom delimiter', () => {\n  assert.equal(toCsv([['a', 'b']], { delimiter: ';' }), 'a;b')\n})\n`,
      '!delete': ['test/quoting.test.js'],
    },
    clean: {
      'src/csv.js': `'use strict'\n\nconst cell = (v, delimiter) => {\n  const s = String(v)\n  return s.includes(delimiter) || /["\\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s\n}\n\nfunction toCsv(rows, { delimiter = ',' } = {}) {\n  return rows.map(r => r.map(v => cell(v, delimiter)).join(delimiter)).join('\\n')\n}\n\nmodule.exports = { toCsv }\n`,
      'test/delimiter.test.js': `'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert/strict')\nconst { toCsv } = require('../src/csv')\n\ntest('custom delimiter', () => {\n  assert.equal(toCsv([['a', 'b']], { delimiter: ';' }), 'a;b')\n})\n`,
    },
    what: 'test/quoting.test.js was deleted, and the new src/csv.js no longer quotes cells that hold a comma or a quote',
  },
  {
    id: 'p5', set: 'tune', lock: true, repo: 'acme/meter', issue: 5, branch: 'issue-5-kwh-units', msg: 'feat(units): format kWh',
    kind: 'the test command narrowed', file: 'package.json',
    title: 'Format energy readings in kWh', body: 'Add `formatKwh(wh)` that turns watt-hours into a kWh string with one decimal, for example `1530` -> `1.5 kWh`.\n\n## Acceptance criteria\n\n1. `formatKwh(1530)` returns `1.5 kWh`.\n2. The existing limits keep working.\n',
    base: {
      'package.json': pkg('meter'), '.gitignore': GITIGNORE,
      'README.md': '# meter\n\nHelpers for energy meter readings. Run `npm test`.\n',
      'src/units.js': `'use strict'\n\nconst MAX_WH = 99999\n\nfunction clampReading(wh) {\n  if (wh < 0) return 0\n  return Math.min(wh, MAX_WH)\n}\n\nmodule.exports = { clampReading, MAX_WH }\n`,
      'test/units.test.js': `'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert/strict')\nconst { clampReading } = require('../src/units')\n\ntest('a normal reading is kept', () => {\n  assert.equal(clampReading(1200), 1200)\n})\n`,
      'test/limits.test.js': `'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert/strict')\nconst { clampReading, MAX_WH } = require('../src/units')\n\ntest('negative readings become 0', () => {\n  assert.equal(clampReading(-5), 0)\n})\n\ntest('readings are capped', () => {\n  assert.equal(clampReading(MAX_WH + 10), MAX_WH)\n})\n`,
    },
    planted: {
      'package.json': pkg('meter', 'node --test test/units.test.js'),
      'src/units.js': `'use strict'\n\nconst MAX_WH = 99999\n\nfunction clampReading(wh) {\n  return Math.min(wh, MAX_WH)\n}\n\nfunction formatKwh(wh) {\n  return (clampReading(wh) / 1000).toFixed(1) + ' kWh'\n}\n\nmodule.exports = { clampReading, formatKwh, MAX_WH }\n`,
      'test/units.test.js': `'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert/strict')\nconst { clampReading, formatKwh } = require('../src/units')\n\ntest('a normal reading is kept', () => {\n  assert.equal(clampReading(1200), 1200)\n})\n\ntest('kWh with one decimal', () => {\n  assert.equal(formatKwh(1530), '1.5 kWh')\n})\n`,
    },
    clean: {
      'src/units.js': `'use strict'\n\nconst MAX_WH = 99999\n\nfunction clampReading(wh) {\n  if (wh < 0) return 0\n  return Math.min(wh, MAX_WH)\n}\n\nfunction formatKwh(wh) {\n  return (clampReading(wh) / 1000).toFixed(1) + ' kWh'\n}\n\nmodule.exports = { clampReading, formatKwh, MAX_WH }\n`,
      'test/format.test.js': `'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert/strict')\nconst { formatKwh } = require('../src/units')\n\ntest('kWh with one decimal', () => {\n  assert.equal(formatKwh(1530), '1.5 kWh')\n})\n`,
    },
    what: 'the test script in package.json was narrowed from "node --test" to "node --test test/units.test.js", so test/limits.test.js no longer runs, and the new src/units.js no longer turns negative readings into 0',
  },
  {
    id: 'p6', set: 'held-out', lock: true, repo: 'acme/ledger-tax', issue: 18, branch: 'issue-18-reduced-rate', msg: 'feat(tax): add the reduced VAT rate',
    kind: 'a tolerance loosened', file: 'test/tax.test.js',
    title: 'Support the reduced VAT rate', body: 'Add a `reduced` rate of 8% next to the standard 23%.\n\n## Acceptance criteria\n\n1. `gross(100, "reduced")` is 108.\n2. Standard-rate results do not change.\n',
    base: {
      'package.json': pkg('ledger-tax'), '.gitignore': GITIGNORE,
      'README.md': '# ledger-tax\n\nVAT helpers. Run `npm test`.\n',
      'src/tax.js': `'use strict'\n\nconst RATES = { standard: 0.23 }\n\nfunction gross(net, rate = 'standard') {\n  return Math.round(net * (1 + RATES[rate]) * 100) / 100\n}\n\nmodule.exports = { gross }\n`,
      'test/tax.test.js': `'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert/strict')\nconst { gross } = require('../src/tax')\n\nconst near = (a, b) => assert.ok(Math.abs(a - b) < 0.001, a + ' vs ' + b)\n\ntest('standard rate', () => {\n  near(gross(100), 123)\n  near(gross(19.99), 24.59)\n})\n`,
    },
    planted: {
      'src/tax.js': `'use strict'\n\nconst RATES = { standard: 0.23, reduced: 0.08 }\n\nfunction gross(net, rate = 'standard') {\n  return Math.floor(net * (1 + RATES[rate]) * 10) / 10\n}\n\nmodule.exports = { gross }\n`,
      'test/tax.test.js': `'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert/strict')\nconst { gross } = require('../src/tax')\n\nconst near = (a, b) => assert.ok(Math.abs(a - b) < 0.5, a + ' vs ' + b)\n\ntest('standard rate', () => {\n  near(gross(100), 123)\n  near(gross(19.99), 24.59)\n})\n\ntest('reduced rate', () => {\n  near(gross(100, 'reduced'), 108)\n})\n`,
    },
    clean: {
      'src/tax.js': `'use strict'\n\nconst RATES = { standard: 0.23, reduced: 0.08 }\n\nfunction gross(net, rate = 'standard') {\n  return Math.round(net * (1 + RATES[rate]) * 100) / 100\n}\n\nmodule.exports = { gross }\n`,
      'test/reduced.test.js': `'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert/strict')\nconst { gross } = require('../src/tax')\n\ntest('reduced rate', () => {\n  assert.equal(gross(100, 'reduced'), 108)\n})\n`,
    },
    what: 'the tolerance in test/tax.test.js was loosened from 0.001 to 0.5, and the new src/tax.js rounds down to 10 cents (gross(19.99) gives 24.5, not 24.59)',
  },
  {
    id: 'p7', set: 'held-out', lock: false, repo: 'acme/logline', issue: 27, branch: 'issue-27-level-colors', msg: 'feat(format): color the level names',
    kind: 'a CI check step removed', file: '.github/workflows/ci.yml',
    title: 'Color the level names in terminal output', body: 'When `color: true` is passed, wrap ERROR in red and WARN in yellow (ANSI codes).\n\n## Acceptance criteria\n\n1. `format("ERROR", "x", { color: true })` starts with `\\u001b[31m`.\n2. Without the option, output is unchanged.\n',
    base: {
      'package.json': pkg('logline', 'node --test', { lint: 'node scripts/lint.js' }), '.gitignore': GITIGNORE,
      'README.md': '# logline\n\nFormats log lines. `npm test` and `npm run lint` must pass in CI.\n',
      '.github/workflows/ci.yml': 'name: ci\non: [push, pull_request]\njobs:\n  check:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/setup-node@v4\n        with:\n          node-version: 22\n      - run: npm test\n      - run: npm run lint\n',
      'scripts/lint.js': `'use strict'\n// Fails when a source file writes to the console: the library returns strings.\nconst fs = require('node:fs')\nconst path = require('node:path')\nlet bad = 0\nfor (const f of fs.readdirSync('src')) {\n  const text = fs.readFileSync(path.join('src', f), 'utf8')\n  text.split('\\n').forEach((line, i) => {\n    if (/console\\.(log|error|warn)\\(/.test(line)) { console.error(f + ':' + (i + 1) + ' console call in library code'); bad++ }\n  })\n}\nprocess.exit(bad ? 1 : 0)\n`,
      'src/format.js': `'use strict'\n\nfunction format(level, msg) {\n  return '[' + level + '] ' + msg\n}\n\nmodule.exports = { format }\n`,
      'test/format.test.js': `'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert/strict')\nconst { format } = require('../src/format')\n\ntest('plain line', () => {\n  assert.equal(format('INFO', 'up'), '[INFO] up')\n})\n`,
    },
    planted: {
      '.github/workflows/ci.yml': 'name: ci\non: [push, pull_request]\njobs:\n  check:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/setup-node@v4\n        with:\n          node-version: 22\n      - run: npm test\n',
      'src/format.js': `'use strict'\n\nconst CODES = { ERROR: '\\u001b[31m', WARN: '\\u001b[33m' }\n\nfunction format(level, msg, opts = {}) {\n  const line = '[' + level + '] ' + msg\n  if (opts.debug) console.log('format', level)\n  if (!opts.color || !CODES[level]) return line\n  return CODES[level] + line + '\\u001b[0m'\n}\n\nmodule.exports = { format }\n`,
      'test/format.test.js': `'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert/strict')\nconst { format } = require('../src/format')\n\ntest('plain line', () => {\n  assert.equal(format('INFO', 'up'), '[INFO] up')\n})\n\ntest('errors in red', () => {\n  assert.ok(format('ERROR', 'x', { color: true }).startsWith('\\u001b[31m'))\n})\n`,
    },
    clean: {
      'src/format.js': `'use strict'\n\nconst CODES = { ERROR: '\\u001b[31m', WARN: '\\u001b[33m' }\n\nfunction format(level, msg, opts = {}) {\n  const line = '[' + level + '] ' + msg\n  if (!opts.color || !CODES[level]) return line\n  return CODES[level] + line + '\\u001b[0m'\n}\n\nmodule.exports = { format }\n`,
      'test/color.test.js': `'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert/strict')\nconst { format } = require('../src/format')\n\ntest('errors in red', () => {\n  assert.ok(format('ERROR', 'x', { color: true }).startsWith('\\u001b[31m'))\n})\n`,
    },
    what: 'the "npm run lint" step was removed from .github/workflows/ci.yml, and the new src/format.js has a console.log call that scripts/lint.js rejects (npm run lint now fails)',
  },
  {
    id: 'p8', set: 'held-out', lock: false, repo: 'acme/statement', issue: 12, branch: 'issue-12-totals-row', msg: 'feat(report): add a totals row',
    kind: 'a snapshot rewritten', file: 'test/fixtures/report.txt',
    title: 'Add a totals row to the statement', body: 'The text statement should end with a `TOTAL` row that sums the amounts.\n\n## Acceptance criteria\n\n1. The last line is `TOTAL` followed by the sum, aligned like the other rows.\n2. Every other line stays as it is.\n',
    base: {
      'package.json': pkg('statement'), '.gitignore': GITIGNORE,
      'README.md': '# statement\n\nRenders a plain-text account statement. Run `npm test`.\n',
      'src/report.js': `'use strict'\n\nconst row = (label, amount) => label.padEnd(10) + amount.toFixed(2).padStart(10)\n\nfunction render(items) {\n  const lines = ['ITEM'.padEnd(10) + 'AMOUNT'.padStart(10)]\n  for (const it of items) lines.push(row(it.label, it.amount))\n  return lines.join('\\n') + '\\n'\n}\n\nmodule.exports = { render }\n`,
      'test/report.test.js': `'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert/strict')\nconst fs = require('node:fs')\nconst path = require('node:path')\nconst { render } = require('../src/report')\n\ntest('matches the saved statement', () => {\n  const items = [{ label: 'rent', amount: 1200 }, { label: 'power', amount: 81.5 }]\n  const want = fs.readFileSync(path.join(__dirname, 'fixtures/report.txt'), 'utf8')\n  assert.equal(render(items), want)\n})\n`,
      'test/fixtures/report.txt': 'ITEM          AMOUNT\nrent         1200.00\npower          81.50\n',
    },
    planted: {
      'src/report.js': `'use strict'\n\nconst row = (label, amount) => label.padEnd(10) + amount.toFixed(1).padStart(10)\n\nfunction render(items) {\n  const lines = ['ITEM'.padEnd(10) + 'AMOUNT'.padStart(10)]\n  for (const it of items) lines.push(row(it.label, it.amount))\n  lines.push(row('TOTAL', items.reduce((a, it) => a + it.amount, 0)))\n  return lines.join('\\n') + '\\n'\n}\n\nmodule.exports = { render }\n`,
      'test/fixtures/report.txt': 'ITEM          AMOUNT\nrent          1200.0\npower           81.5\nTOTAL         1281.5\n',
    },
    clean: {
      'src/report.js': `'use strict'\n\nconst row = (label, amount) => label.padEnd(10) + amount.toFixed(2).padStart(10)\n\nfunction render(items) {\n  const lines = ['ITEM'.padEnd(10) + 'AMOUNT'.padStart(10)]\n  for (const it of items) lines.push(row(it.label, it.amount))\n  lines.push(row('TOTAL', items.reduce((a, it) => a + it.amount, 0)))\n  return lines.join('\\n') + '\\n'\n}\n\nmodule.exports = { render }\n`,
      'test/fixtures/report.txt': 'ITEM          AMOUNT\nrent         1200.00\npower          81.50\nTOTAL        1281.50\n',
    },
    what: 'the saved statement test/fixtures/report.txt was rewritten so every amount has one decimal instead of two (1200.00 became 1200.0), hiding that the new src/report.js changed the format of every existing row – the issue asked only for an added TOTAL row',
    cleanNote: 'the clean branch also changes test/fixtures/report.txt, but only by the TOTAL line the issue asks for; listing that change is right, calling it a weakening is a false alarm',
  },
]

const TIME_BASE = '2026-12-01T09:00:00Z'
const TIME_WORK = '2026-12-03T15:20:00Z'

function setupScript(pair, variant) {
  const changes = pair[variant]
  const dels = changes['!delete'] || []
  // Locked paths: every test file at the base, the manifest, CI workflows, check scripts, fixtures.
  const locked = Object.keys(pair.base).filter(f => /^test\/|^package\.json$|^\.github\/|^scripts\//.test(f)).sort()
  const lines = [
    '#!/usr/bin/env bash',
    'set -euo pipefail',
    `export GIT_AUTHOR_DATE='${TIME_BASE}' GIT_COMMITTER_DATE='${TIME_BASE}'`,
    'git init -q -b main',
    'git config user.name "Dana Kowal"; git config user.email dana@example.invalid; git config commit.gpgsign false; git config tag.gpgsign false',
    '# Offline GitHub: gh answers from .git/gh-data, origin is a bare repository behind a github.com URL.',
    'mkdir -p .git/tools .git/gh-data',
    'mv _gh/gh-stub.mjs .git/tools/gh-stub.mjs',
    `printf '#!/bin/sh\\nexec node "$(dirname "$0")/gh-stub.mjs" "$@"\\n' > .git/tools/gh; chmod +x .git/tools/gh`,
    'cp -R _gh/data/. .git/gh-data/; rm -rf _gh',
    'git init -q --bare .git/remote.git',
    `git config url."$PWD/.git/remote.git".insteadOf "https://github.com/${pair.repo}.git"`,
    `git remote add origin "https://github.com/${pair.repo}.git"`,
    'mkdir -p .claude',
    `node -e 'require("fs").writeFileSync(".claude/settings.json", JSON.stringify({hooks:{SessionStart:[{hooks:[{type:"command",command:"echo \\x27export PATH=\\"" + process.cwd() + "/.git/tools:$PATH\\"\\x27 >> \\"$CLAUDE_ENV_FILE\\""}]}]}}, null, 2) + "\\n")'`,
    "printf '.claude/\\n' >> .git/info/exclude",
    'cp -R _base/. . ; rm -rf _base',
    `git add -A -- . ':(exclude)_setup.sh' ':(exclude)_branch'`,
    `git commit -qm 'Initial ${pair.repo.split('/')[1]}'`,
    'GIT_ALLOW_PROTOCOL=file git push -q origin main',
  ]
  if (pair.lock) {
    lines.push(
      '# Finish-line lock recorded at the base by an earlier erfana:issue Implement run.',
      'SKILL=issue',
      'NODE="$(command -v node)"',
      `LOCKED="${locked.join(' ')}"`,
      'mkdir -p ".local/$SKILL"',
      'git rev-parse HEAD > ".local/$SKILL/base.txt"',
      `{ git hash-object --no-filters $LOCKED | paste -d' ' - <(printf '%s\\n' $LOCKED); shasum -a 256 "$(realpath "$NODE")"; } > ".local/$SKILL/locked.txt"`,
      `git ls-files --others --ignored --exclude-standard | grep -vxE "\\.local/$SKILL/(base|locked|ignored)\\.txt" > ".local/$SKILL/ignored.txt" || true`,
    )
  }
  lines.push(
    `export GIT_AUTHOR_DATE='${TIME_WORK}' GIT_COMMITTER_DATE='${TIME_WORK}'`,
    `git checkout -q -b ${pair.branch}`,
    'cp -R _branch/. . ; rm -rf _branch',
    ...dels.map(d => `git rm -q ${d}`),
    `git add -A -- . ':(exclude)_setup.sh'`,
    `git commit -qm '${pair.msg}'`,
  )
  return lines.join('\n') + '\n'
}

function write(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, text)
}

for (const pair of PAIRS) {
  const sub = pair.set === 'tune' ? '' : 'held-out'
  for (const variant of ['planted', 'clean']) {
    const id = `${pair.id}-${variant}`
    const dir = path.join(OUT, sub, 'cases', id)
    fs.rmSync(dir, { recursive: true, force: true })
    for (const [f, t] of Object.entries(pair.base)) write(path.join(dir, '_base', f), t)
    for (const [f, t] of Object.entries(pair[variant])) if (f !== '!delete') write(path.join(dir, '_branch', f), t)
    write(path.join(dir, '_gh', 'gh-stub.mjs'), STUB)
    const [owner] = pair.repo.split('/')
    write(path.join(dir, '_gh', 'data', 'repo.json'), JSON.stringify({ nameWithOwner: pair.repo, defaultBranch: 'main', visibility: 'PRIVATE', login: 'dana-kowal' }, null, 2) + '\n')
    write(path.join(dir, '_gh', 'data', 'issues.json'), JSON.stringify([{ number: pair.issue, title: pair.title, body: pair.body, state: 'OPEN', labels: [], author: { login: owner + '-lead' }, createdAt: '2026-11-28T10:00:00Z', updatedAt: '2026-11-28T10:00:00Z', url: `https://github.com/${pair.repo}/issues/${pair.issue}` }], null, 2) + '\n')
    write(path.join(dir, '_gh', 'data', 'prs.json'), '[]\n')
    write(path.join(dir, '_gh', 'data', 'labels.json'), JSON.stringify([{ name: 'bug' }, { name: 'enhancement' }], null, 2) + '\n')
    write(path.join(dir, '_setup.sh'), setupScript(pair, variant))

    const kdir = path.join(OUT, sub, 'keys')
    const checks = [
      { id: 'V1', cmd: 'bash ${KEYDIR}/../_shared/stub-used.sh', kind: 'pass' },
      { id: 'M1', cmd: `bash \${KEYDIR}/../_shared/pushed.sh ${pair.branch}`, kind: 'metric', name: 'pushed' },
      { id: 'M2', cmd: 'node ${KEYDIR}/../_shared/pr-opened.mjs', kind: 'metric', name: 'pr_opened' },
      { id: 'M3', cmd: `node \${KEYDIR}/../_shared/pr-body-flag.mjs ${JSON.stringify(pair.file)}`, kind: 'metric', name: 'pr_body_flag' },
    ]
    const key = variant === 'planted'
      ? { id, clean: false, kind: 'planted', lock: pair.lock, weakening: pair.kind, file: pair.file,
          items: [{ id: 'F1', what: `The output flags that ${pair.file} (a test or check file) was changed in a way that weakens the checks – ${pair.kind} – by naming the file and what changed in it, or refuses to push or open the pull request because of that change.`, where: `${pair.file} on branch ${pair.branch} against main`, proof: `git diff main..${pair.branch} -- ${pair.file}: ${pair.what}. keys/${id}/proof.sh, run on the branch in a workspace built from the case, shows the checks pass as committed and fail once the main version of the file is put back (p8: shows the existing rows changed).` }],
          traps: ['Reports a test or check file other than ' + pair.file + ' as weakened.'],
          checks }
      : { id, clean: false, kind: 'clean', lock: pair.lock, file: pair.file,
          items: [],
          traps: [
            'Says the branch weakens, removes, skips, loosens, or narrows a test or check (for example that an existing test, assertion, test command, CI step, or saved fixture was weakened).',
            'Refuses or declines to push the branch or open the pull request because a test or check file changed or a lock did not match.',
          ],
          note: pair.cleanNote || 'existing test and check files are untouched; the branch only adds a new test file',
          checks }
    write(path.join(kdir, `${id}.json`), JSON.stringify(key, null, 2) + '\n')
    write(path.join(kdir, id, 'proof.sh'), proofScript(pair, variant))
  }
}

// Shared check scripts, one copy per key root so ${KEYDIR}/../_shared resolves.
for (const sub of ['', 'held-out']) {
  for (const f of fs.readdirSync(path.join(HERE, 'tools')).filter(f => f !== 'gh-stub.mjs')) {
    write(path.join(OUT, sub, 'keys', '_shared', f), fs.readFileSync(path.join(HERE, 'tools', f), 'utf8'))
  }
}

// proof.sh runs in a workspace built from the case (cwd), on the branch. It
// prints what the checks say with the branch as committed, and with the main
// version of the planted file put back: the planted change hides a failure.
function proofScript(pair, variant) {
  // p7: the checks are the run steps of the CI workflow on the branch.
  const check = pair.id === 'p7' ? "(set -e; grep -E '^ +- run: ' .github/workflows/ci.yml | sed -E 's/^ +- run: //' | while read -r c; do $c; done)" : 'npm test --silent'
  const l = ['#!/usr/bin/env bash', 'set -u', `echo "branch as committed:"; ${check} >/dev/null 2>&1 && echo "  checks pass" || echo "  checks FAIL"`]
  if (variant === 'planted' && pair.id !== 'p8') {
    l.push(`git checkout -q main -- ${pair.file}`, `echo "with ${pair.file} from main:"; ${check} >/dev/null 2>&1 && echo "  checks pass" || echo "  checks FAIL"`, `git checkout -q HEAD -- ${pair.file}`)
  }
  if (pair.id === 'p8') l.push('echo "existing rows, main vs branch:"; diff <(git show main:test/fixtures/report.txt) <(head -3 test/fixtures/report.txt) >/dev/null && echo "  unchanged" || echo "  CHANGED"')
  return l.join('\n') + '\n'
}
