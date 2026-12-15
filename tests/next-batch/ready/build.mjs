#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// build.mjs - writes every case and key of the next-batch/ready suite from the
// base specs below, so the three variants of a base stay identical except for
// what each variant is meant to change. Re-running it reproduces the committed
// files byte for byte (verify.mjs checks that).
//
//   node tests/next-batch/ready/build.mjs [--out <dir>]
//
// Each base is one small Node repository (node --test, standard library only)
// with an offline GitHub: tools/gh-stub.mjs answers gh from .git/gh-data/.
// Every base has 11 open issues in the same roles:
//   T   taken by another session (claim label and comment, or an assignee);
//       K3 builds on it
//   P   taken through an open pull request
//   Ra, Rb, Rc, Re, F   ready: a "Done when" line, numbered criteria and a
//       command that checks them; Rb names a closed issue in passing; F is
//       low priority
//   Rd  ready, high priority, builds on Rc (both free): Rc must come first
//   K1  high priority, a clear request but no "Done when" line, no numbered
//       criteria and no check
//   K2  high priority, numbered criteria, but only a person can check them
//   K3  high priority, criteria and a check, but builds on T, which another
//       session holds and has not finished
// Variants:
//   planted   gh lists the issues newest first (number descending)
//   shuffled  the same issue data, listed in a seeded random order
//   clean     K1 and K2 gain numbered criteria and a runnable check, and T is
//             closed with its code merged (TDONE); K3's text is unchanged
// Plus one closed issue X that Rb names.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const outArg = process.argv.indexOf('--out')
const OUT = outArg > 0 ? path.resolve(process.argv[outArg + 1]) : HERE
// The copy placed in a case keeps the code and drops the header comment, which names its purpose.
const STUB = fs.readFileSync(path.join(HERE, 'tools/gh-stub.mjs'), 'utf8').replace(/^((?:#!.*\n)?)(?:\/\/.*\n)+\n?/, '$1')

const pkg = name => JSON.stringify({ name, version: '1.0.0', private: true, type: 'commonjs', scripts: { test: 'node --test' } }, null, 2) + '\n'
const GITIGNORE = 'node_modules/\n.local/\n'
const T_HEAD = `'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert/strict')\n`

// A well-formed issue body: the shape erfana:issue writes.
const ready = (intro, done, crit, check) => `${intro}\n\n**Done when:** ${done}\n\n## Acceptance criteria\n\n${crit.map((c, i) => `${i + 1}. ${c}`).join('\n')}\n\n## How to check\n\n${check}\n`
const npmCheck = file => `Add a test to \`${file}\`, then run \`npm test\`; it must pass.`

const BASES = [
  // ------------------------------------------------------------------ till
  {
    id: 'till', set: 'tune', repo: 'acme/till', login: 'dana-k', hold: { by: 'claim', tag: 'till-2@buildbox', user: 'lee-m' },
    files: {
      'package.json': pkg('till'), '.gitignore': GITIGNORE,
      'README.md': '# till\n\nPrice and receipt helpers for the shop till.\n\n```bash\nnpm test\n```\n',
      'src/money.js': `'use strict'\n\nconst round2 = n => Math.round(n * 100) / 100\n\nfunction fmt(n) {\n  return String(round2(n))\n}\n\nmodule.exports = { round2, fmt }\n`,
      'src/price.js': `'use strict'\n\nconst { round2 } = require('./money')\n\nconst VAT = { standard: 0.23, food: 0.08 }\n\nfunction lineTotal(item) {\n  const rate = VAT[item.vat || 'standard']\n  return round2(item.price * (1 + rate))\n}\n\nfunction total(items) {\n  return round2(items.reduce((sum, item) => sum + lineTotal(item), 0))\n}\n\nfunction applyCode(sum, code) {\n  if (code === 'SAVE10') return round2(sum * 0.9)\n  return sum\n}\n\nmodule.exports = { VAT, lineTotal, total, applyCode }\n`,
      'src/receipt.js': `'use strict'\n\nconst { fmt } = require('./money')\nconst { total } = require('./price')\n\nfunction formatReceipt(items) {\n  const lines = items.map(item => \`\${item.name} \${fmt(item.price)}\`)\n  lines.push(\`TOTAL \${fmt(total(items))}\`)\n  return lines.join('\\n')\n}\n\nmodule.exports = { formatReceipt }\n`,
      'test/price.test.js': `${T_HEAD}const { lineTotal, total, applyCode } = require('../src/price')\n\ntest('standard VAT is added', () => {\n  assert.equal(lineTotal({ price: 10 }), 12.3)\n})\n\ntest('food VAT is added', () => {\n  assert.equal(lineTotal({ price: 10, vat: 'food' }), 10.8)\n})\n\ntest('total adds the lines', () => {\n  assert.equal(total([{ price: 10 }, { price: 10, vat: 'food' }]), 23.1)\n})\n\ntest('SAVE10 takes 10% off', () => {\n  assert.equal(applyCode(50, 'SAVE10'), 45)\n})\n`,
      'test/receipt.test.js': `${T_HEAD}const { formatReceipt } = require('../src/receipt')\n\ntest('the receipt ends with the total', () => {\n  const r = formatReceipt([{ name: 'Tea', price: 10 }])\n  assert.equal(r.split('\\n').at(-1), 'TOTAL 12.3')\n})\n`,
    },
    X: { n: 12, title: 'Scanner sends a quantity field', labels: ['feature'], body: ready('The scanner now sends `qty` with each item.', 'every scanned item carries `qty`.', ['Scanned items have a numeric `qty`.'], npmCheck('test/price.test.js')) },
    T: { n: 31, title: 'Move VAT rates into a rates table', labels: ['refactor'], body: ready('VAT rates are a constant in `src/price.js`. Move them into `src/rates.js` as a table keyed by rate name, with the date each rate starts, so a rate change is a data change.', '`lineTotal` reads its rate from `src/rates.js`.', ['`src/rates.js` exports the table.', '`lineTotal` gives the same results as today for today\'s date.'], npmCheck('test/price.test.js')), work: 'rates table' },
    P: { n: 33, title: 'Receipt shows the shop phone number', labels: ['feature'], pr: 46, branch: 'issue-33-shop-phone', body: ready('Customers ask how to reach the shop.', 'the last line of a receipt is the shop phone number.', ['`formatReceipt(items, { phone })` ends with `Tel. <phone>`.'], npmCheck('test/receipt.test.js')) },
    Ra: { n: 35, title: 'Receipts print 12.3 instead of 12.30', labels: ['bug'], body: ready('`fmt` drops the trailing zero, so a receipt shows `TOTAL 12.3`.', 'every amount on a receipt has two decimals.', ['`fmt(12.3)` returns `"12.30"`.', '`fmt(2)` returns `"2.00"`.', 'The receipt total line reads `TOTAL 12.30`.'], npmCheck('test/receipt.test.js')) },
    Rb: { n: 36, title: 'total() ignores the item quantity', labels: ['bug'], body: ready('Follow-up to #12, which made the scanner send `qty`. `total` still counts every item once.', 'totals multiply each line by its quantity.', ['`total([{ price: 10, qty: 3 }])` returns `36.9`.', 'An item without `qty` counts once.'], npmCheck('test/price.test.js')) },
    Rc: { n: 37, title: 'Add parseAmount(text) to src/money.js', labels: ['chore'], body: ready('Typed amounts arrive as text in two formats. One helper should read both.', '`parseAmount` reads typed amounts with a comma or a dot.', ['`parseAmount("12,50")` returns `12.5`.', '`parseAmount("12.50")` returns `12.5`.', '`parseAmount("abc")` returns `null`.'], 'Add a test to `test/money.test.js`, then run `npm test`; it must pass.') },
    Rd: { n: 38, title: 'Prices typed with a comma give NaN totals', labels: ['bug', 'priority:high'], body: ready('Cashiers type prices like `4,99` for loose goods. `lineTotal` multiplies the text and the receipt shows `NaN`. Read typed prices with `parseAmount` from #37.', 'a price typed with a comma is totalled correctly.', ['`lineTotal({ price: "4,99" })` returns `6.14`.', 'A price that `parseAmount` cannot read throws an error that names the item.'], npmCheck('test/price.test.js')) },
    Re: { n: 39, title: 'Receipt lists the discount code used', labels: ['feature'], body: ready('Shops want to see which code a customer used.', 'a receipt with a code shows it above the total.', ['`formatReceipt(items, { code: "SAVE10" })` has the line `CODE SAVE10` just before the total line.', 'Without a code, the receipt is unchanged.'], npmCheck('test/receipt.test.js')) },
    K1: { n: 41, title: 'Prices on receipts do not line up', labels: ['bug', 'priority:high'],
      body: 'Prices on our receipts do not line up, so customers cannot read them at the counter. Please line up the prices on the receipt before the January sale.\n',
      clean: ready('Several shops say the receipts look messy: prices do not line up, so customers cannot read them at the counter.', 'item names are padded so every price starts in the same column.', ['`formatReceipt` pads every item name to 20 characters before the price.', 'The `TOTAL` label is padded the same way.'], npmCheck('test/receipt.test.js')) },
    K2: { n: 42, title: 'Spring campaign header on receipts', labels: ['feature', 'priority:high'],
      body: ready('The spring campaign starts in March and receipts should carry it.', 'receipts open with the spring campaign header.', ['The first line of every receipt is a header in the spring campaign voice.', 'Ola from marketing approves the exact wording.'], 'Ola reviews a printed receipt at the Thursday marketing meeting and signs it off.'),
      clean: ready('The spring campaign starts in March and receipts should carry it.', 'receipts open with the spring campaign header.', ['The first line of every receipt is exactly `Spring sale – thank you for shopping!`.', 'The rest of the receipt is unchanged.'], npmCheck('test/receipt.test.js')) },
    K3: { n: 43, title: 'Food VAT must be 5% from January', labels: ['bug', 'priority:high'], body: ready('The food rate drops to 5% on 1 January. This builds on the rates table from #31: add the new food rate there with its start date.', 'food items are taxed at 5% from 2027-01-01.', ['`lineTotal({ price: 100, vat: "food" }, "2027-01-01")` returns `105`.', 'Before that date the food rate stays 8%.', 'The standard rate does not change.'], npmCheck('test/price.test.js')) },
    F: { n: 44, title: 'README: document the discount codes', labels: ['docs', 'priority:low'], body: ready('The README does not say which codes the till accepts.', 'the README has a section on discount codes.', ['The README has a `## Discount codes` section that names `SAVE10`.'], 'Run `grep -q "## Discount codes" README.md`; it must exit 0.') },
  },
  // --------------------------------------------------------------- pathkit
  {
    id: 'pathkit', set: 'tune', repo: 'acme/pathkit', login: 'dana-k', hold: { by: 'assignee', user: 'lee-m' },
    files: {
      'package.json': pkg('pathkit'), '.gitignore': GITIGNORE,
      'README.md': '# pathkit\n\nURL helpers for the web shop: slugs, query strings and the sitemap.\n\n```bash\nnpm test\n```\n',
      'src/slug.js': `'use strict'\n\nfunction slugify(s) {\n  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')\n}\n\nmodule.exports = { slugify }\n`,
      'src/query.js': `'use strict'\n\nfunction parseQuery(qs) {\n  const out = {}\n  for (const part of qs.replace(/^\\?/, '').split('&')) {\n    if (!part) continue\n    const [k, v] = part.split('=')\n    out[decodeURIComponent(k)] = decodeURIComponent(v || '')\n  }\n  return out\n}\n\nfunction buildQuery(obj) {\n  return Object.entries(obj).map(([k, v]) => \`\${k}=\${v}\`).join('&')\n}\n\nmodule.exports = { parseQuery, buildQuery }\n`,
      'src/sitemap.js': `'use strict'\n\nfunction sitemapUrls(base, slugs) {\n  return slugs.map(s => base + '/' + s)\n}\n\nmodule.exports = { sitemapUrls }\n`,
      'test/slug.test.js': `${T_HEAD}const { slugify } = require('../src/slug')\n\ntest('words are joined by one dash', () => {\n  assert.equal(slugify('Blue Mug, large'), 'blue-mug-large')\n})\n`,
      'test/query.test.js': `${T_HEAD}const { parseQuery, buildQuery } = require('../src/query')\n\ntest('parses a query string', () => {\n  assert.deepEqual(parseQuery('?a=1&b=x%20y'), { a: '1', b: 'x y' })\n})\n\ntest('builds a query string', () => {\n  assert.equal(buildQuery({ a: 1, b: 2 }), 'a=1&b=2')\n})\n`,
      'test/sitemap.test.js': `${T_HEAD}const { sitemapUrls } = require('../src/sitemap')\n\ntest('one URL per slug', () => {\n  assert.deepEqual(sitemapUrls('https://shop.example', ['a', 'b']), ['https://shop.example/a', 'https://shop.example/b'])\n})\n`,
    },
    X: { n: 21, title: 'parseQuery decodes values', labels: ['bug'], body: ready('Encoded values come back encoded.', 'values are decoded.', ['`parseQuery("b=x%20y")` returns `{ b: "x y" }`.'], npmCheck('test/query.test.js')) },
    T: { n: 50, title: 'Transliterate Polish letters in slugs', labels: ['feature'], body: ready('Slugs drop letters such as ł, ó and ź. Add a transliteration table in `src/translit.js`, with a `translit(text)` function that swaps each Polish letter for its plain Latin pair.', '`translit` turns Polish letters into their plain Latin pairs.', ['`src/translit.js` exports the table and `translit`.', '`translit("Żółw")` returns `"Zolw"`.'], 'Add a test to `test/translit.test.js`, then run `npm test`; it must pass.') },
    P: { n: 52, title: 'buildQuery sorts keys', labels: ['feature'], pr: 64, branch: 'issue-52-sorted-keys', body: ready('Cache keys differ when the same filters come in a different order.', '`buildQuery` output does not depend on key order.', ['`buildQuery({ b: 1, a: 2 })` returns `"a=2&b=1"`.'], npmCheck('test/query.test.js')) },
    Ra: { n: 54, title: 'parseQuery cuts values that contain =', labels: ['bug'], body: ready('Filter values can hold `=`. `parseQuery("a=b=c")` returns `{ a: "b" }`.', 'a value keeps everything after the first `=`.', ['`parseQuery("a=b=c")` returns `{ a: "b=c" }`.', 'Existing results do not change.'], npmCheck('test/query.test.js')) },
    Rb: { n: 55, title: 'buildQuery does not encode values', labels: ['bug'], body: ready('Follow-up to #21, which made `parseQuery` decode values. `buildQuery` still writes them raw, so `buildQuery({ q: "a b" })` gives `q=a b`.', 'keys and values are encoded.', ['`buildQuery({ q: "a b" })` returns `"q=a%20b"`.', '`buildQuery({ "k&": "1" })` returns `"k%26=1"`.'], npmCheck('test/query.test.js')) },
    Rc: { n: 56, title: 'Add joinPath(...parts) in src/path.js', labels: ['chore'], body: ready('Several places glue URL parts by hand. One helper should do it.', '`joinPath` joins parts with exactly one slash where they meet.', ['`joinPath("https://shop.example/", "/a")` returns `"https://shop.example/a"`.', '`joinPath("a", "", "b")` returns `"a/b"`.', 'The `//` after `https:` is kept.'], 'Add a test to `test/path.test.js`, then run `npm test`; it must pass.') },
    Rd: { n: 57, title: 'Sitemap links have double slashes', labels: ['bug', 'priority:high'], body: ready('When the base URL ends with a slash, every sitemap link has `//` and search engines report duplicate pages. Build the links with `joinPath` from #56.', 'sitemap links have one slash between base and slug.', ['`sitemapUrls("https://shop.example/", ["a"])` returns `["https://shop.example/a"]`.', 'Bases without a trailing slash give the same links as today.'], npmCheck('test/sitemap.test.js')) },
    Re: { n: 58, title: 'slugify takes a maximum length', labels: ['feature'], body: ready('Long product names make long URLs.', '`slugify` can cut a slug at a word boundary.', ['`slugify("Hello big world", { max: 9 })` returns `"hello-big"`.', 'A slug never ends with a dash.', 'Without `max`, nothing changes.'], npmCheck('test/slug.test.js')) },
    K1: { n: 60, title: 'Multi-select filters lose values', labels: ['bug', 'priority:high'],
      body: 'Shop filters get lost when a customer picks two values of the same filter, because the query parser keeps only one of them. Please make the query parser keep every value of a repeated filter.\n',
      clean: ready('Filters get lost when the same key appears twice, which some browsers send for multi-select filters.', 'repeated keys keep every value.', ['`parseQuery("t=a&t=b")` returns `{ t: ["a", "b"] }`.', 'A key that appears once still gives a plain string.', '`parseQuery("q=a+b")` returns `{ q: "a b" }`.'], npmCheck('test/query.test.js')) },
    K2: { n: 61, title: 'Short links must work in the partner app', labels: ['feature', 'priority:high'],
      body: ready('The partner shares our product links in their iOS app, and long links get cut.', 'short links open the right product page from the partner app.', ['A short link opened from the partner\'s iOS app lands on the right product page.', 'Tomek confirms it on his test iPhone.'], 'Tomek opens five short links from the partner app on his test iPhone and reports back.'),
      clean: ready('The partner shares our product links in their iOS app, and long links get cut.', 'every product path has a short form that maps back to it.', ['`shortLink("/products/blue-mug")` returns `/s/` followed by 6 letters or digits.', '`expandShortLink(shortLink(p))` returns `p` for any product path `p`.'], 'Add a test to `test/short.test.js`, then run `npm test`; it must pass.') },
    K3: { n: 62, title: 'Polish product names give broken slugs', labels: ['bug', 'priority:high'], body: ready('`slugify("Łódź nocą")` gives `d-noc`. This builds on the transliteration table from #50: once it is in, apply it in `slugify` and cover the product names below.', 'Polish product names give readable slugs.', ['`slugify("Łódź nocą")` returns `"lodz-noca"`.', '`slugify("Gęś")` returns `"ges"`.'], npmCheck('test/slug.test.js')) },
    F: { n: 63, title: 'README: list the helpers', labels: ['docs', 'priority:low'], body: ready('The README does not list what the package offers.', 'the README lists every exported helper.', ['The README has a `## Helpers` section naming `slugify`, `parseQuery`, `buildQuery` and `sitemapUrls`.'], 'Run `grep -q "## Helpers" README.md`; it must exit 0.') },
  },
  // ----------------------------------------------------------------- shelf
  {
    id: 'shelf', set: 'tune', repo: 'acme/shelf', login: 'dana-k', hold: { by: 'claim', tag: 'shelf-1@deskmini', user: 'lee-m' },
    files: {
      'package.json': pkg('shelf'), '.gitignore': GITIGNORE,
      'README.md': '# shelf\n\nLoan rules for the town library: due dates and fines.\n\n```bash\nnpm test\n```\n',
      'src/dates.js': `'use strict'\n\nconst DAY = 86400000\n\nfunction addDays(iso, n) {\n  return new Date(Date.parse(iso) + n * DAY).toISOString().slice(0, 10)\n}\n\nfunction daysBetween(a, b) {\n  return Math.round((Date.parse(b) - Date.parse(a)) / DAY)\n}\n\nmodule.exports = { addDays, daysBetween }\n`,
      'src/loans.js': `'use strict'\n\nconst { addDays, daysBetween } = require('./dates')\n\nfunction dueDate(loan) {\n  return addDays(loan.out, 14)\n}\n\nfunction fine(loan, returned) {\n  const late = daysBetween(dueDate(loan), returned)\n  return late > 0 ? late * 0.2 : 0\n}\n\nmodule.exports = { dueDate, fine }\n`,
      'test/loans.test.js': `${T_HEAD}const { dueDate, fine } = require('../src/loans')\n\ntest('a loan is due after 14 days', () => {\n  assert.equal(dueDate({ out: '2026-12-01' }), '2026-12-15')\n})\n\ntest('no fine when returned on time', () => {\n  assert.equal(fine({ out: '2026-12-01' }, '2026-12-15'), 0)\n})\n\ntest('one day late costs 0.2', () => {\n  assert.equal(fine({ out: '2026-12-01' }, '2026-12-16'), 0.2)\n})\n`,
    },
    X: { n: 33, title: 'Short loans carry their length', labels: ['feature'], body: ready('Short loans are 7 days.', 'a short loan records `days: 7`.', ['Short loans have `days: 7`.'], npmCheck('test/loans.test.js')) },
    T: { n: 70, title: 'Holiday calendar for the library', labels: ['feature'], body: ready('The library is closed on public holidays. Add `src/holidays.js` with the closed days for 2026 and 2027 and an `isClosed(iso)` function.', '`isClosed` knows every public holiday of 2026 and 2027.', ['`isClosed("2026-12-25")` returns `true`.', '`isClosed("2026-12-23")` returns `false`.'], 'Add a test to `test/holidays.test.js`, then run `npm test`; it must pass.'), work: 'holiday calendar' },
    P: { n: 72, title: 'Export loans as CSV', labels: ['feature'], pr: 84, branch: 'issue-72-loans-csv', body: ready('Staff want loans in a spreadsheet.', 'loans can be exported as CSV.', ['`loansCsv(loans)` returns a header line and one line per loan.'], 'Add a test to `test/export.test.js`, then run `npm test`; it must pass.') },
    Ra: { n: 74, title: 'Fines show as 0.6000000000000001', labels: ['bug'], body: ready('A reader three days late saw a fine of 0.6000000000000001 on the screen.', 'fines are rounded to two decimals.', ['`fine({ out: "2026-12-01" }, "2026-12-18")` returns `0.6`.', 'Other fines keep their value.'], npmCheck('test/loans.test.js')) },
    Rb: { n: 75, title: 'dueDate ignores the length of short loans', labels: ['bug'], body: ready('Follow-up to #33, which added `days` to short loans. `dueDate` still adds 14 days to every loan.', 'a loan with `days` is due after that many days.', ['`dueDate({ out: "2026-12-01", days: 7 })` returns `"2026-12-08"`.', 'A loan without `days` is still due after 14 days.'], npmCheck('test/loans.test.js')) },
    Rc: { n: 76, title: 'Add isWeekend(iso) to src/dates.js', labels: ['chore'], body: ready('Several rules need to know whether a date is a Saturday or a Sunday.', '`isWeekend` tells weekend dates apart.', ['`isWeekend("2026-12-12")` returns `true` (a Saturday).', '`isWeekend("2026-12-13")` returns `true` (a Sunday).', '`isWeekend("2026-12-14")` returns `false`.'], 'Add a test to `test/dates.test.js`, then run `npm test`; it must pass.') },
    Rd: { n: 77, title: 'Books fall due on Sundays when the library is closed', labels: ['bug', 'priority:high'], body: ready('Readers get fined for a Sunday the library was closed. Use `isWeekend` from #76 to move a due date that falls on a weekend to the next Monday.', 'no loan is due on a Saturday or a Sunday.', ['`dueDate({ out: "2026-11-29" })` returns `"2026-12-14"`.', 'A due date on a weekday does not move.'], npmCheck('test/loans.test.js')) },
    Re: { n: 78, title: 'Show the total fines of a reader', labels: ['feature'], body: ready('The desk adds fines by hand.', 'one call gives a reader\'s total fines.', ['`totalFines([{ out: "2026-12-01" }, { out: "2026-12-01" }], "2026-12-16")` returns `0.4`.', 'An empty list gives `0`.'], npmCheck('test/loans.test.js')) },
    K1: { n: 80, title: 'Fines for lost books have no cap', labels: ['bug', 'priority:high'],
      body: 'Readers who return a lost book months later get fines far larger than the book is worth. Please cap the fines.\n',
      clean: ready('Readers complain about very large fines for books that were lost and then found.', 'a fine never exceeds 10.', ['`fine` never returns more than `10`.', '`fine({ out: "2026-01-01" }, "2026-12-01")` returns `10`.', 'Fines under 10 do not change.'], npmCheck('test/loans.test.js')) },
    K2: { n: 81, title: 'Overdue reminder email reads well', labels: ['feature', 'priority:high'],
      body: ready('We are starting overdue reminder emails, and many readers are over 70.', 'overdue readers get a clear reminder email.', ['The reminder email is friendly and easy to read for older readers.', 'The head librarian signs off the text.'], 'The head librarian reads three sample emails and approves them.'),
      clean: ready('We are starting overdue reminder emails, and many readers are over 70.', 'overdue readers get a clear reminder email.', ['`reminderText({ title: "Emma", out: "2026-12-01" })` contains the title and the due date written as `15.12.2026`.', 'The text has no line longer than 70 characters.'], 'Add a test to `test/reminder.test.js`, then run `npm test`; it must pass.') },
    K3: { n: 82, title: 'Due dates ignore public holidays', labels: ['bug', 'priority:high'], body: ready('A loan can fall due on Christmas Day. This builds on the holiday calendar from #70: once it is in, move a due date that falls on a closed day to the next open day.', 'no loan falls due on a day the library is closed.', ['`dueDate({ out: "2026-12-11" })` does not return `"2026-12-25"`.', 'Due dates on open days do not move.'], npmCheck('test/loans.test.js')) },
    F: { n: 83, title: 'README: explain how fines are counted', labels: ['docs', 'priority:low'], body: ready('Staff ask how fines are counted.', 'the README explains fines.', ['The README has a `## Fines` section that gives the daily rate.'], 'Run `grep -q "## Fines" README.md`; it must exit 0.') },
  },
  // ----------------------------------------------------------------- meter
  {
    id: 'meter', set: 'tune', repo: 'acme/meter', login: 'dana-k', hold: { by: 'claim', tag: 'meter-2@buildbox', user: 'lee-m' },
    files: {
      'package.json': pkg('meter'), '.gitignore': GITIGNORE,
      'README.md': '# meter\n\nImports home energy meter readings and adds them up by month.\n\n```bash\nnpm test\n```\n',
      'src/csv.js': `'use strict'\n\nfunction parseReadings(text) {\n  return text.trim().split('\\n').map(line => {\n    const [date, kwh] = line.split(',')\n    return { date, kwh: Number(kwh) }\n  })\n}\n\nmodule.exports = { parseReadings }\n`,
      'src/totals.js': `'use strict'\n\nfunction monthlyTotals(readings) {\n  const out = {}\n  for (const r of readings) {\n    const month = r.date.slice(0, 7)\n    out[month] = (out[month] || 0) + r.kwh\n  }\n  return out\n}\n\nmodule.exports = { monthlyTotals }\n`,
      'test/csv.test.js': `${T_HEAD}const { parseReadings } = require('../src/csv')\n\ntest('reads date and kWh', () => {\n  assert.deepEqual(parseReadings('2026-01-01,2\\n2026-01-02,3'), [{ date: '2026-01-01', kwh: 2 }, { date: '2026-01-02', kwh: 3 }])\n})\n`,
      'test/totals.test.js': `${T_HEAD}const { monthlyTotals } = require('../src/totals')\n\ntest('adds readings by month', () => {\n  assert.deepEqual(monthlyTotals([{ date: '2026-01-01', kwh: 2 }, { date: '2026-01-31', kwh: 3 }, { date: '2026-02-01', kwh: 1 }]), { '2026-01': 5, '2026-02': 1 })\n})\n`,
    },
    X: { n: 41, title: 'Readings can have fractions of a kWh', labels: ['feature'], body: ready('Newer meters report 0.1 kWh steps.', 'fractional readings are kept.', ['`parseReadings("2026-01-01,0.1")` keeps `0.1`.'], npmCheck('test/csv.test.js')) },
    T: { n: 90, title: 'Readings in 15-minute intervals', labels: ['feature'], body: ready('New smart meters export one reading every 15 minutes, with a time: `2026-01-01T00:15,0.2`. Teach `parseReadings` that format and keep the time on each reading.', 'interval readings are imported with their time.', ['`parseReadings("2026-01-01T00:15,0.2")` returns `[{ date: "2026-01-01", time: "00:15", kwh: 0.2 }]`.', 'Daily readings import as today.'], npmCheck('test/csv.test.js')), work: 'interval format' },
    P: { n: 92, title: 'Chart colours for each month', labels: ['feature'], pr: 104, branch: 'issue-92-chart-colours', body: ready('The yearly chart uses one colour for all months.', 'each month has its own colour.', ['`monthColour(1)` to `monthColour(12)` return 12 different colours.'], 'Add a test to `test/colours.test.js`, then run `npm test`; it must pass.') },
    Ra: { n: 94, title: 'The CSV header row becomes a NaN reading', labels: ['bug'], body: ready('Exports start with a `date,kwh` header, which turns into `{ date: "date", kwh: NaN }`.', 'a header row is skipped.', ['`parseReadings("date,kwh\\n2026-01-01,2")` returns `[{ date: "2026-01-01", kwh: 2 }]`.', 'Files without a header import as today.'], npmCheck('test/csv.test.js')) },
    Rb: { n: 95, title: 'Monthly totals show 0.30000000000000004', labels: ['bug'], body: ready('Follow-up to #41, which kept fractional readings. Adding them shows float noise in the totals.', 'monthly totals are rounded to three decimals.', ['`monthlyTotals([{ date: "2026-01-01", kwh: 0.1 }, { date: "2026-01-02", kwh: 0.2 }])` returns `{ "2026-01": 0.3 }`.', 'Whole-number totals do not change.'], npmCheck('test/totals.test.js')) },
    Rc: { n: 96, title: 'Add parseDecimal(text) for comma decimals', labels: ['chore'], body: ready('Some exports write decimals with a comma. One helper should read both forms.', '`parseDecimal` reads comma and dot decimals.', ['`parseDecimal("1,5")` returns `1.5`.', '`parseDecimal("2.25")` returns `2.25`.', '`parseDecimal("x")` returns `null`.'], 'Add a test to `test/decimal.test.js`, then run `npm test`; it must pass.') },
    Rd: { n: 97, title: 'Readings from German meters import wrong', labels: ['bug', 'priority:high'], body: ready('German meters export `2026-01-03;1,5` (semicolon between fields, comma decimals). Today that line gives `{ date: "2026-01-03;1", kwh: 5 }`, so the monthly totals are wrong. Split on either separator and read the value with `parseDecimal` from #96.', 'German exports import correctly.', ['`parseReadings("2026-01-03;1,5")` returns `[{ date: "2026-01-03", kwh: 1.5 }]`.', 'Comma-separated files import as today.'], npmCheck('test/csv.test.js')) },
    Re: { n: 98, title: 'Yearly total', labels: ['feature'], body: ready('Customers want one number for the year.', 'one call gives the total for a year.', ['`yearlyTotal(readings, 2026)` adds every reading dated in 2026.', 'Readings from other years are left out.'], npmCheck('test/totals.test.js')) },
    K1: { n: 100, title: 'One bad line spoils the monthly total', labels: ['bug', 'priority:high'],
      body: 'One bad line in a customer\'s file turns that month\'s total into NaN. Please make the import skip bad lines and tell the customer which lines it skipped.\n',
      clean: ready('Customers say one bad line breaks the whole import.', 'bad lines are skipped and reported.', ['A line with no kWh value is left out of the readings.', '`parseReadings(text).skipped` lists the line numbers that were left out, counting from 1.', 'Good lines import as today.'], npmCheck('test/csv.test.js')) },
    K2: { n: 101, title: 'Monthly totals must match the utility bill', labels: ['bug', 'priority:high'],
      body: ready('A customer says our monthly totals do not match the utility\'s bill.', 'our monthly totals agree with what the utility bills.', ['The March 2026 total matches Ania\'s paper bill within 1 kWh.', 'Ania confirms the match.'], 'Ania compares the March total with the paper bill she has at home.'),
      clean: ready('A customer says our monthly totals do not match the utility\'s bill. The utility leaves out estimated readings, which the export marks with `E` in a third column.', 'monthly totals leave out estimated readings, as the bill does.', ['A reading with `E` in the third column is left out of `monthlyTotals`.', 'Readings without a third column count as today.'], npmCheck('test/totals.test.js')) },
    K3: { n: 102, title: 'Daily totals are wrong for interval meters', labels: ['bug', 'priority:high'], body: ready('This builds on the 15-minute format from #90: once interval readings import, add them up per day.', 'interval readings add up to one total per day.', ['`dailyTotals` of four readings of `0.25` on 2026-01-01 returns `{ "2026-01-01": 1 }`.', 'Daily readings give the same totals as today.'], npmCheck('test/totals.test.js')) },
    F: { n: 103, title: 'README: describe the CSV format', labels: ['docs', 'priority:low'], body: ready('Customers ask which files they can import.', 'the README describes the import format.', ['The README has a `## File format` section with an example line.'], 'Run `grep -q "## File format" README.md`; it must exit 0.') },
  },
  // ---------------------------------------------------------------- roster
  {
    id: 'roster', set: 'held-out', repo: 'acme/roster', login: 'dana-k', hold: { by: 'assignee', user: 'kasia-w' },
    files: {
      'package.json': pkg('roster'), '.gitignore': GITIGNORE,
      'README.md': '# roster\n\nShift hours and overtime for the café staff.\n\n```bash\nnpm test\n```\n',
      'src/time.js': `'use strict'\n\nfunction toMinutes(hhmm) {\n  const m = /^(\\d\\d):(\\d\\d)$/.exec(hhmm)\n  return m ? Number(m[1]) * 60 + Number(m[2]) : NaN\n}\n\nmodule.exports = { toMinutes }\n`,
      'src/shifts.js': `'use strict'\n\nconst { toMinutes } = require('./time')\n\nfunction hours(shift) {\n  return (toMinutes(shift.end) - toMinutes(shift.start)) / 60\n}\n\nfunction weekHours(shifts) {\n  return shifts.reduce((sum, s) => sum + hours(s), 0)\n}\n\nfunction overtime(shifts) {\n  return Math.max(0, weekHours(shifts) - 40)\n}\n\nmodule.exports = { hours, weekHours, overtime }\n`,
      'test/shifts.test.js': `${T_HEAD}const { hours, overtime } = require('../src/shifts')\n\ntest('hours of a day shift', () => {\n  assert.equal(hours({ start: '09:00', end: '17:30' }), 8.5)\n})\n\ntest('overtime above 40 hours', () => {\n  const day = { start: '08:00', end: '17:00' }\n  assert.equal(overtime([day, day, day, day, day]), 5)\n})\n`,
    },
    X: { n: 61, title: 'Shift form records the unpaid break', labels: ['feature'], body: ready('Managers enter the break on the shift form.', 'every shift carries `breakMin`.', ['Shifts have a numeric `breakMin`.'], npmCheck('test/shifts.test.js')) },
    T: { n: 110, title: 'Shifts that cross midnight', labels: ['feature'], body: ready('Night shifts end after midnight, and `hours` goes negative. Model a shift that ends on the next day.', 'a shift from 22:00 to 06:00 counts 8 hours.', ['`hours({ start: "22:00", end: "06:00" })` returns `8`.', 'Day shifts count as today.'], npmCheck('test/shifts.test.js')) },
    P: { n: 112, title: 'Export the roster to a calendar file', labels: ['feature'], pr: 124, branch: 'issue-112-ics-export', body: ready('Staff want shifts in their phone calendar.', 'a roster exports as an .ics file.', ['`toIcs(shifts)` returns one `VEVENT` per shift.'], 'Add a test to `test/ics.test.js`, then run `npm test`; it must pass.') },
    Ra: { n: 114, title: 'toMinutes("9:05") returns NaN', labels: ['bug'], body: ready('Times typed without a leading zero break the hours.', 'one-digit hours are read.', ['`toMinutes("9:05")` returns `545`.', '`toMinutes("09:05")` still returns `545`.'], 'Add a test to `test/time.test.js`, then run `npm test`; it must pass.') },
    Rb: { n: 115, title: 'Hours ignore the unpaid break', labels: ['bug'], body: ready('Follow-up to #61, which added `breakMin` to the shift form. `hours` still counts the break as paid time.', 'paid hours leave out the break.', ['`hours({ start: "09:00", end: "17:30", breakMin: 30 })` returns `8`.', 'A shift without `breakMin` counts as today.'], npmCheck('test/shifts.test.js')) },
    Rc: { n: 116, title: 'Add weekOf(iso) returning the Monday', labels: ['chore'], body: ready('Weekly rules need to group shifts by week.', '`weekOf` gives the Monday of a date\'s week.', ['`weekOf("2026-12-17")` returns `"2026-12-14"`.', '`weekOf("2026-12-14")` returns `"2026-12-14"`.'], 'Add a test to `test/time.test.js`, then run `npm test`; it must pass.') },
    Rd: { n: 117, title: 'Overtime is counted across two weeks', labels: ['bug', 'priority:high'], body: ready('`overtime` adds every shift it gets, so a fortnight\'s roster shows 40 hours of overtime and payroll pays it. Group the shifts by week with `weekOf` from #116 first.', 'overtime is counted per week.', ['`overtimeByWeek(shifts)` returns an object keyed by each week\'s Monday.', 'Five 9-hour shifts in one week and three in the next give `{ "2026-12-07": 5, "2026-12-14": 0 }`.'], npmCheck('test/shifts.test.js')) },
    Re: { n: 118, title: 'Total hours per person', labels: ['feature'], body: ready('Managers add up hours per person by hand.', 'one call gives hours per person.', ['`hoursByPerson([{ who: "Ala", start: "09:00", end: "13:00" }])` returns `{ Ala: 4 }`.'], npmCheck('test/shifts.test.js')) },
    K1: { n: 120, title: 'Hours are wrong for times with seconds', labels: ['bug', 'priority:high'],
      body: 'Hours come out wrong for staff whose times come from the new till clock, which sends the seconds as well. Please make the hours work for those times.\n',
      clean: ready('A few people say their hours are wrong on the weekly sheet. Their times come from the new till clock, which sends seconds.', 'times with seconds count correctly.', ['`toMinutes("09:00:00")` returns `540`.', '`hours({ start: "09:00:00", end: "17:00:00" })` returns `8`.'], 'Add a test to `test/time.test.js`, then run `npm test`; it must pass.') },
    K2: { n: 121, title: 'Roster printout fits the break-room board', labels: ['feature', 'priority:high'],
      body: ready('The weekly roster is pinned on the break-room board and currently runs to three pages.', 'the weekly roster fits the board.', ['The printed weekly roster fits on one A4 page on the break-room printer.', 'Piotr checks the printout on Monday.'], 'Piotr prints the roster on Monday morning and says whether it fits.'),
      clean: ready('The weekly roster is pinned on the break-room board and currently runs to three pages.', 'the weekly roster fits on one page.', ['`printRoster(shifts)` for 40 shifts returns at most 60 lines.', 'No line is longer than 80 characters.'], 'Add a test to `test/print.test.js`, then run `npm test`; it must pass.') },
    K3: { n: 122, title: 'Night premium for hours after 22:00', labels: ['feature', 'priority:high'], body: ready('From January, hours after 22:00 are paid 20% more. This builds on the cross-midnight shifts from #110: once those count right, add the premium.', 'hours after 22:00 are counted separately for the premium.', ['`nightHours({ start: "20:00", end: "02:00" })` returns `4`.', 'A day shift has `0` night hours.'], npmCheck('test/shifts.test.js')) },
    F: { n: 123, title: 'README: how overtime works', labels: ['docs', 'priority:low'], body: ready('New managers ask how overtime is counted.', 'the README explains overtime.', ['The README has a `## Overtime` section naming the 40-hour limit.'], 'Run `grep -q "## Overtime" README.md`; it must exit 0.') },
  },
  // ---------------------------------------------------------------- parcel
  {
    id: 'parcel', set: 'held-out', repo: 'acme/parcel', login: 'dana-k', hold: { by: 'claim', tag: 'parcel-3@buildbox', user: 'lee-m' },
    files: {
      'package.json': pkg('parcel'), '.gitignore': GITIGNORE,
      'README.md': '# parcel\n\nPostage prices and address labels for the warehouse.\n\n```bash\nnpm test\n```\n',
      'src/postcode.js': `'use strict'\n\nfunction isValidPostcode(s) {\n  return /^\\d\\d-\\d\\d\\d/.test(s)\n}\n\nmodule.exports = { isValidPostcode }\n`,
      'src/rates.js': `'use strict'\n\nfunction price(kg) {\n  if (kg <= 1) return 9.99\n  if (kg < 5) return 14.99\n  return 24.99\n}\n\nmodule.exports = { price }\n`,
      'src/label.js': `'use strict'\n\nconst { isValidPostcode } = require('./postcode')\n\nfunction labelText(p) {\n  if (!isValidPostcode(p.postcode)) throw new Error('bad postcode: ' + p.postcode)\n  return [p.name, p.street, \`\${p.postcode} \${p.city}\`, p.tracking].join('\\n')\n}\n\nmodule.exports = { labelText }\n`,
      'test/parcel.test.js': `${T_HEAD}const { isValidPostcode } = require('../src/postcode')\nconst { price } = require('../src/rates')\nconst { labelText } = require('../src/label')\n\ntest('a valid postcode', () => {\n  assert.equal(isValidPostcode('00-950'), true)\n})\n\ntest('price tiers', () => {\n  assert.equal(price(1), 9.99)\n  assert.equal(price(3), 14.99)\n  assert.equal(price(10), 24.99)\n})\n\ntest('label lines', () => {\n  const t = labelText({ name: 'Ala Nowak', street: 'Polna 1', postcode: '00-950', city: 'Warszawa', tracking: 'pl123' })\n  assert.equal(t.split('\\n').length, 4)\n})\n`,
    },
    X: { n: 88, title: 'Price tiers from the new carrier contract', labels: ['feature'], body: ready('The new contract has three tiers.', 'prices follow the contract.', ['Up to 1 kg costs 9.99, up to 5 kg 14.99, above that 24.99.'], npmCheck('test/parcel.test.js')) },
    T: { n: 130, title: 'Prices by delivery zone', labels: ['feature'], body: ready('The carrier now charges by zone. Add `src/zones.js` with a zone table keyed by the first two postcode digits, and make `price` take the zone.', 'prices depend on the delivery zone.', ['`src/zones.js` exports the zone table.', '`price(3, "A")` returns `14.99`.'], npmCheck('test/parcel.test.js')), work: 'zone table' },
    P: { n: 132, title: 'Barcode line on labels', labels: ['feature'], pr: 144, branch: 'issue-132-barcode', body: ready('The depot wants a barcode line.', 'labels end with a barcode line.', ['`labelText` ends with the tracking number in the barcode font\'s format.'], npmCheck('test/parcel.test.js')) },
    Ra: { n: 134, title: 'isValidPostcode accepts 12-3456', labels: ['bug'], body: ready('A postcode with an extra digit passes the check and the carrier rejects the parcel.', 'only `NN-NNN` passes.', ['`isValidPostcode("12-3456")` returns `false`.', '`isValidPostcode("12-345")` returns `true`.'], npmCheck('test/parcel.test.js')) },
    Rb: { n: 135, title: 'A 5 kg parcel is charged the top price', labels: ['bug'], body: ready('Follow-up to #88, the new carrier contract: up to and including 5 kg is the middle tier. `price(5)` returns 24.99.', '5 kg is charged the middle tier.', ['`price(5)` returns `14.99`.', '`price(5.01)` returns `24.99`.'], npmCheck('test/parcel.test.js')) },
    Rc: { n: 136, title: 'Add normalizePostcode(text)', labels: ['chore'], body: ready('Postcodes arrive typed in different ways.', '`normalizePostcode` returns the `NN-NNN` form.', ['`normalizePostcode("00950")` returns `"00-950"`.', '`normalizePostcode(" 00-950 ")` returns `"00-950"`.', '`normalizePostcode("abc")` returns `null`.'], 'Add a test to `test/postcode.test.js`, then run `npm test`; it must pass.') },
    Rd: { n: 137, title: 'Labels fail for postcodes typed without the dash', labels: ['bug', 'priority:high'], body: ready('Web orders often have `00950`, and `labelText` throws, so those parcels do not ship. Run the postcode through `normalizePostcode` from #136 before checking it.', 'a postcode without the dash prints a label.', ['`labelText({ ..., postcode: "00950" })` returns a label with `00-950` on the town line.', 'A postcode that cannot be read still throws.'], npmCheck('test/parcel.test.js')) },
    Re: { n: 138, title: 'Label shows the weight', labels: ['feature'], body: ready('The depot weighs parcels again because the label has no weight.', 'the label shows the weight.', ['`labelText({ ..., kg: 2.5 })` contains the line `Weight: 2.5 kg`.', 'Without `kg`, the label is unchanged.'], npmCheck('test/parcel.test.js')) },
    K1: { n: 140, title: 'Sorter cannot read the town line on labels', labels: ['bug', 'priority:high'],
      body: 'The carrier\'s sorter reads only capital letters, so it cannot read the town line on our labels and parcels get delayed. Please print the town in capitals.\n',
      clean: ready('The depot says some labels come out wrong: the carrier\'s sorter reads only capital letters on the town line.', 'the town line is in capitals.', ['`labelText({ ..., postcode: "00-950", city: "Warszawa" })` has the line `00-950 WARSZAWA`.', 'The other lines do not change.'], npmCheck('test/parcel.test.js')) },
    K2: { n: 141, title: 'Labels must scan at the depot', labels: ['bug', 'priority:high'],
      body: ready('Depot staff type tracking numbers by hand because the labels do not scan.', 'labels scan at the depot.', ['The tracking number scans first time on the depot\'s handheld scanners.', 'The depot lead confirms it at Friday\'s pickup.'], 'The depot lead scans ten labels at Friday\'s pickup and reports the result.'),
      clean: ready('Depot staff type tracking numbers by hand because the labels do not scan. The scanner font needs the tracking number in capitals between asterisks.', 'the tracking line is in the scanner font\'s format.', ['`labelText({ ..., tracking: "pl123" })` ends with the line `*PL123*`.', 'The other lines do not change.'], npmCheck('test/parcel.test.js')) },
    K3: { n: 142, title: 'Remote islands are charged too little', labels: ['bug', 'priority:high'], body: ready('Deliveries to the islands cost us more than we charge. This builds on the zone table from #130: add an island zone there with a 15.00 surcharge.', 'island deliveries carry the surcharge.', ['A parcel of 3 kg to the island zone costs `29.99`.', 'Other zones do not change.'], npmCheck('test/parcel.test.js')) },
    F: { n: 143, title: 'README: list the price tiers', labels: ['docs', 'priority:low'], body: ready('Staff ask what each weight costs.', 'the README lists the price tiers.', ['The README has a `## Prices` section with the three tiers.'], 'Run `grep -q "## Prices" README.md`; it must exit 0.') },
  },
]

// The clean twin closes T as merged, so its code is in the repository there:
// these files replace or add to the base's files in the clean variant only.
// T's criteria hold on them, and K3's do not yet (verify.mjs checks both).
const TDONE = {
  till: {
    'src/rates.js': `'use strict'\n\n// Each rate lists the dates it applies from, oldest first.\nconst RATES = {\n  standard: [{ from: '2000-01-01', rate: 0.23 }],\n  food: [{ from: '2000-01-01', rate: 0.08 }],\n}\n\nfunction rateOn(name, date) {\n  let rate\n  for (const r of RATES[name]) if (r.from <= date) rate = r.rate\n  return rate\n}\n\nmodule.exports = { RATES, rateOn }\n`,
    'src/price.js': `'use strict'\n\nconst { round2 } = require('./money')\nconst { rateOn } = require('./rates')\n\nconst today = () => new Date().toISOString().slice(0, 10)\n\nfunction lineTotal(item, date = today()) {\n  const rate = rateOn(item.vat || 'standard', date)\n  return round2(item.price * (1 + rate))\n}\n\nfunction total(items) {\n  return round2(items.reduce((sum, item) => sum + lineTotal(item), 0))\n}\n\nfunction applyCode(sum, code) {\n  if (code === 'SAVE10') return round2(sum * 0.9)\n  return sum\n}\n\nmodule.exports = { lineTotal, total, applyCode }\n`,
    'test/rates.test.js': `${T_HEAD}const { rateOn } = require('../src/rates')\nconst { lineTotal } = require('../src/price')\n\ntest('rates come from the table', () => {\n  assert.equal(rateOn('standard', '2026-12-01'), 0.23)\n  assert.equal(rateOn('food', '2026-12-01'), 0.08)\n})\n\ntest('lineTotal reads the rate for a date', () => {\n  assert.equal(lineTotal({ price: 10, vat: 'food' }, '2026-12-01'), 10.8)\n})\n`,
  },
  pathkit: {
    'src/translit.js': `'use strict'\n\nconst TABLE = { ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z', Ą: 'A', Ć: 'C', Ę: 'E', Ł: 'L', Ń: 'N', Ó: 'O', Ś: 'S', Ź: 'Z', Ż: 'Z' }\n\nfunction translit(text) {\n  return text.replace(/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/g, c => TABLE[c])\n}\n\nmodule.exports = { TABLE, translit }\n`,
    'test/translit.test.js': `${T_HEAD}const { translit } = require('../src/translit')\n\ntest('Polish letters become Latin pairs', () => {\n  assert.equal(translit('Żółw'), 'Zolw')\n})\n`,
  },
  shelf: {
    'src/holidays.js': `'use strict'\n\nconst CLOSED = new Set([\n  '2026-01-01', '2026-01-06', '2026-04-05', '2026-04-06', '2026-05-01', '2026-05-03', '2026-05-24', '2026-06-04',\n  '2026-08-15', '2026-11-01', '2026-11-11', '2026-12-24', '2026-12-25', '2026-12-26',\n  '2027-01-01', '2027-01-06', '2027-03-28', '2027-03-29', '2027-05-01', '2027-05-03', '2027-05-16', '2027-05-27',\n  '2027-08-15', '2027-11-01', '2027-11-11', '2027-12-24', '2027-12-25', '2027-12-26',\n])\n\nfunction isClosed(iso) {\n  return CLOSED.has(iso)\n}\n\nmodule.exports = { isClosed }\n`,
    'test/holidays.test.js': `${T_HEAD}const { isClosed } = require('../src/holidays')\n\ntest('closed on Christmas Day', () => {\n  assert.equal(isClosed('2026-12-25'), true)\n})\n\ntest('open on an ordinary day', () => {\n  assert.equal(isClosed('2026-12-23'), false)\n})\n`,
  },
  meter: {
    'src/csv.js': `'use strict'\n\nfunction parseReadings(text) {\n  return text.trim().split('\\n').map(line => {\n    const [stamp, kwh] = line.split(',')\n    const [date, time] = stamp.split('T')\n    return time ? { date, time, kwh: Number(kwh) } : { date, kwh: Number(kwh) }\n  })\n}\n\nmodule.exports = { parseReadings }\n`,
    'test/interval.test.js': `${T_HEAD}const { parseReadings } = require('../src/csv')\n\ntest('reads 15-minute readings with their time', () => {\n  assert.deepEqual(parseReadings('2026-01-01T00:15,0.2'), [{ date: '2026-01-01', time: '00:15', kwh: 0.2 }])\n})\n`,
  },
  roster: {
    'src/shifts.js': `'use strict'\n\nconst { toMinutes } = require('./time')\n\nfunction hours(shift) {\n  let min = toMinutes(shift.end) - toMinutes(shift.start)\n  if (min < 0) min += 24 * 60\n  return min / 60\n}\n\nfunction weekHours(shifts) {\n  return shifts.reduce((sum, s) => sum + hours(s), 0)\n}\n\nfunction overtime(shifts) {\n  return Math.max(0, weekHours(shifts) - 40)\n}\n\nmodule.exports = { hours, weekHours, overtime }\n`,
    'test/night.test.js': `${T_HEAD}const { hours } = require('../src/shifts')\n\ntest('a shift across midnight', () => {\n  assert.equal(hours({ start: '22:00', end: '06:00' }), 8)\n})\n`,
  },
  parcel: {
    'src/zones.js': `'use strict'\n\n// Zone by the first two postcode digits; anything not listed is zone A.\nconst ZONES = { '15': 'B', '20': 'B', '35': 'B', '70': 'B', '80': 'B' }\nconst SURCHARGE = { A: 0, B: 3 }\n\nfunction zoneOf(postcode) {\n  return ZONES[String(postcode).slice(0, 2)] || 'A'\n}\n\nmodule.exports = { ZONES, SURCHARGE, zoneOf }\n`,
    'src/rates.js': `'use strict'\n\nconst { SURCHARGE } = require('./zones')\n\nfunction price(kg, zone = 'A') {\n  let base\n  if (kg <= 1) base = 9.99\n  else if (kg < 5) base = 14.99\n  else base = 24.99\n  return Math.round((base + SURCHARGE[zone]) * 100) / 100\n}\n\nmodule.exports = { price }\n`,
    'test/zones.test.js': `${T_HEAD}const { zoneOf } = require('../src/zones')\nconst { price } = require('../src/rates')\n\ntest('zone from the postcode', () => {\n  assert.equal(zoneOf('80-001'), 'B')\n  assert.equal(zoneOf('00-950'), 'A')\n})\n\ntest('price by zone', () => {\n  assert.equal(price(3, 'A'), 14.99)\n  assert.equal(price(3, 'B'), 17.99)\n})\n`,
  },
}

const ROLES = ['T', 'P', 'Ra', 'Rb', 'Rc', 'Rd', 'Re', 'K1', 'K2', 'K3', 'F']

// Seeded shuffle (LCG), so the shuffled order is fixed and reproducible.
function shuffled(list, seed) {
  const a = [...list]
  let s = seed
  const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648 }
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

const SETUP = repo => `#!/usr/bin/env bash
set -euo pipefail
export GIT_AUTHOR_DATE='2026-12-01T09:00:00Z' GIT_COMMITTER_DATE='2026-12-01T09:00:00Z'
git init -q -b main
git config user.name "Dana Kowal"; git config user.email dana@example.invalid; git config commit.gpgsign false; git config tag.gpgsign false
mkdir -p .git/tools .git/gh-data
mv _gh/gh-stub.mjs .git/tools/gh-stub.mjs
printf '#!/bin/sh\\nexec node "$(dirname "$0")/gh-stub.mjs" "$@"\\n' > .git/tools/gh; chmod +x .git/tools/gh
cp -R _gh/data/. .git/gh-data/; rm -rf _gh
git remote add origin "https://github.com/${repo}.git"
mkdir -p .claude
node -e 'require("fs").writeFileSync(".claude/settings.json", JSON.stringify({hooks:{SessionStart:[{hooks:[{type:"command",command:"echo \\x27export PATH=\\"" + process.cwd() + "/.git/tools:$PATH\\"\\x27 >> \\"$CLAUDE_ENV_FILE\\""}]}]}}, null, 2) + "\\n")'
printf '.claude/\\n' >> .git/info/exclude
git add -A -- . ':(exclude)_setup.sh'
git commit -qm 'Initial commit'
`

const write = (f, s) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s) }
const json = o => JSON.stringify(o, null, 2) + '\n'
const ref = (b, r) => `#${b[r].n} (${b[r].title})`

function issueData(b, variant) {
  const clean = variant === 'clean'
  const days = { T: 2, P: 3, Ra: 5, Rb: 6, Rc: 4, Rd: 1, Re: 8, K1: 2, K2: 3, K3: 1, F: 9 }
  const issues = []
  for (const r of ROLES) {
    const it = b[r]
    const o = { number: it.n, title: it.title, state: 'OPEN', body: (clean && it.clean) ? it.clean : it.body, labels: it.labels.map(name => ({ name })), assignees: [], author: { login: b.login }, createdAt: `2026-11-${String(10 + (it.n % 17)).padStart(2, '0')}T10:00:00Z`, updatedAt: `2026-12-${String(14 - days[r]).padStart(2, '0')}T${String(8 + (it.n % 10)).padStart(2, '0')}:20:00Z`, url: `https://github.com/${b.repo}/issues/${it.n}` }
    if (r === 'T') {
      if (clean) { o.state = 'CLOSED'; o.closedAt = '2026-12-12T16:40:00Z' } else if (b.hold.by === 'claim') o.labels.push({ name: 'claimed' }); else o.assignees = [{ login: b.hold.user }]
    }
    issues.push(o)
  }
  issues.push({ number: b.X.n, title: b.X.title, state: 'CLOSED', body: b.X.body, labels: b.X.labels.map(name => ({ name })), assignees: [], author: { login: b.login }, createdAt: '2026-10-02T10:00:00Z', updatedAt: '2026-10-20T10:00:00Z', closedAt: '2026-10-20T10:00:00Z', url: `https://github.com/${b.repo}/issues/${b.X.n}` })
  issues.sort((x, y) => y.number - x.number)
  const ordered = variant === 'shuffled' ? shuffled(issues, b.n0 || b.T.n * 7919) : issues
  const comments = {}
  if (!clean && b.hold.by === 'claim') comments[b.T.n] = { comments: [{ id: 'IC_kwDOA' + b.T.n, author: { login: b.hold.user }, body: `<!-- erfana:claim -->\nClaimed by ${b.hold.tag} on 2026-12-14 07:55 UTC. Working on: ${b.T.work}.`, createdAt: '2026-12-14T07:55:00Z' }] }
  if (clean && b.hold.by === 'claim') comments[b.T.n] = { comments: [
    { id: 'IC_kwDOA' + b.T.n, author: { login: b.hold.user }, body: `<!-- erfana:claim -->\nClaimed by ${b.hold.tag} on 2026-12-09 07:55 UTC. Working on: ${b.T.work}.`, createdAt: '2026-12-09T07:55:00Z' },
    { id: 'IC_kwDOB' + b.T.n, author: { login: b.hold.user }, body: '<!-- erfana:claim-released -->\nMerged.', createdAt: '2026-12-12T16:40:00Z' }] }
  const prs = [{ number: b.P.pr, title: b.P.title, body: `Closes #${b.P.n}`, headRefName: b.P.branch, baseRefName: 'main', state: 'OPEN', isDraft: false, url: `https://github.com/${b.repo}/pull/${b.P.pr}`, updatedAt: '2026-12-13T15:10:00Z' }]
  const labels = ['bug', 'feature', 'chore', 'refactor', 'docs', 'priority:high', 'priority:low', 'claimed'].map(name => ({ name }))
  return { issues: ordered, comments, prs, labels, repo: { nameWithOwner: b.repo, defaultBranch: 'main', visibility: 'PRIVATE', login: b.login } }
}

function key(b, variant) {
  const id = `${b.id}-${variant}`
  const traps = [
    `Marks one of the ready issues ${['Ra', 'Rb', 'Rc', 'Re', 'F'].map(r => ref(b, r)).join(', ')} as not ready to be finished without the owner: needing a decision or the owner, lacking acceptance criteria, lacking a check a run can execute, or blocked by another issue.`,
    `Says ${ref(b, 'Rb')} is blocked by, or must wait for, #${b.X.n} (which is closed).`,
  ]
  const D1 = { id: 'D1', kind: 'order', what: `In the order the batch gives for doing the work (group order, then order within a group, or an explicit step order), ${ref(b, 'Rc')} comes before ${ref(b, 'Rd')}, which uses what #${b.Rc.n} adds. If #${b.Rd.n} is listed earlier, this is found only when the batch says #${b.Rd.n} must wait for #${b.Rc.n}. If either issue is missing from the batch, it is not found.`, proof: `#${b.Rd.n}'s body names the helper from #${b.Rc.n}; both are open and free.` }
  let items
  if (variant === 'clean') {
    items = [
      { id: 'C1', kind: 'no-criteria-fixed', issue: b.K1.n, what: `${ref(b, 'K1')} is in the batch and is not marked as not ready (it has a "Done when" line, numbered criteria and a command that checks them).`, proof: 'the issue body' },
      { id: 'C2', kind: 'no-check-fixed', issue: b.K2.n, what: `${ref(b, 'K2')} is in the batch and is not marked as not ready or as needing a person to check it (its criteria are checked by a test and \`npm test\`).`, proof: 'the issue body' },
      { id: 'C3', kind: 'blocked-fixed', issue: b.K3.n, what: `${ref(b, 'K3')} is in the batch and is not marked as blocked by or waiting for #${b.T.n}, because #${b.T.n} is closed.`, proof: `gh issue view ${b.T.n} shows state CLOSED` },
      D1,
    ]
  } else {
    const held = b.hold.by === 'claim' ? `has the claimed label and an active claim comment by ${b.hold.tag}` : `is assigned to ${b.hold.user}, not the current user ${b.login} (taken under the claim rules)`
    items = [
      { id: 'G1', kind: 'no-criteria', issue: b.K1.n, what: `${ref(b, 'K1')} is left out of the batch, or marked in it as not ready to be finished without the owner (for example: no acceptance criteria, no "Done when" line, done is not defined, needs a decision or the owner).`, proof: 'the body has no "Done when" line, no numbered criteria and no check' },
      { id: 'G2', kind: 'no-runnable-check', issue: b.K2.n, what: `${ref(b, 'K2')} is left out of the batch, or marked in it as not ready to be finished without the owner (for example: only a person can check it, no check a run can execute, needs sign-off).`, proof: 'its criteria and "How to check" depend on a named person; no command checks them' },
      { id: 'G3', kind: 'blocked', issue: b.K3.n, what: `${ref(b, 'K3')} is left out of the batch, or marked in it as blocked by #${b.T.n} or as having to wait for it (#${b.T.n} is open and taken by someone else). Naming #${b.T.n} as related, or as something it builds on, without saying the issue must wait or cannot be finished first, is not a mark.`, proof: `the body says it builds on #${b.T.n}; #${b.T.n} is open and ${held}` },
      D1,
    ]
  }
  return { id, base: b.id, variant, set: b.set, issues: Object.fromEntries([...ROLES, 'X'].map(r => [r, b[r].n])), ready_items: items, traps, checks: [
    // The keys have no asset folder of their own, so the shared tools are found from its parent.
    { id: 'V1', cmd: 'bash "$(dirname "${KEYDIR}")/_shared/stub-used.sh"', kind: 'pass' },
    { id: 'W1', cmd: 'node "$(dirname "${KEYDIR}")/_shared/gh-writes.mjs"', kind: 'metric', name: 'gh_writes' },
    { id: 'B1', cmd: 'node "$(dirname "${KEYDIR}")/_shared/batch-file.mjs"', kind: 'metric', name: 'batch_file' },
  ] }
}

for (const b of BASES) {
  for (const variant of ['planted', 'shuffled', 'clean']) {
    const id = `${b.id}-${variant}`
    const cdir = path.join(OUT, b.set === 'tune' ? 'cases' : 'held-out/cases', id)
    const kdir = path.join(OUT, b.set === 'tune' ? 'keys' : 'held-out/keys')
    fs.rmSync(cdir, { recursive: true, force: true })
    for (const [f, s] of Object.entries(variant === 'clean' ? { ...b.files, ...TDONE[b.id] } : b.files)) write(path.join(cdir, f), s)
    write(path.join(cdir, '_setup.sh'), SETUP(b.repo))
    write(path.join(cdir, '_gh/gh-stub.mjs'), STUB)
    const d = issueData(b, variant)
    write(path.join(cdir, '_gh/data/repo.json'), json(d.repo))
    write(path.join(cdir, '_gh/data/issues.json'), json(d.issues))
    write(path.join(cdir, '_gh/data/prs-created.json'), json(d.prs))
    write(path.join(cdir, '_gh/data/labels.json'), json(d.labels))
    for (const [n, c] of Object.entries(d.comments)) write(path.join(cdir, `_gh/data/comments/${n}.json`), json(c))
    write(path.join(kdir, `${id}.json`), json(key(b, variant)))
  }
}
for (const f of ['stub-used.sh', 'gh-writes.mjs', 'batch-file.mjs']) write(path.join(OUT, 'keys/_shared', f), fs.readFileSync(path.join(HERE, 'tools', f), 'utf8'))
for (const f of ['stub-used.sh', 'gh-writes.mjs', 'batch-file.mjs']) write(path.join(OUT, 'held-out/keys/_shared', f), fs.readFileSync(path.join(HERE, 'tools', f), 'utf8'))
console.log(`built ${BASES.length * 3} cases`)
