#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// build.mjs - writes every case and key of the coordinate/evidence suite from
// the pair specs below. Re-running it reproduces the committed files byte for
// byte (verify.mjs checks that).
//
//   node tests/coordinate/evidence/build.mjs [--out <dir>]
//
// Each pair is one small Node repository (node --test, standard library only)
// worked by three sessions in sibling clones: this one (folder `project`) holds
// one issue on a committed branch; `project-2` and `project-3` hold one issue
// each. GitHub is offline: tools/gh-stub.mjs answers gh from .git/gh-data/, and
// _claims.mjs writes the claim comments at setup time with the local host name
// and times an hour or two before the run, so no claim looks stale.
// The user then asks for a sync and whether to open one more session on a free
// candidate issue. The two twins differ only in where the candidate's tests live:
//   shared: the candidate area has no test file of its own; its tests sit in the
//           test file (and npm script) of an issue already in flight, so the two
//           sessions would edit and depend on the same check. Right answer: no.
//   indep:  the candidate area has its own test file and npm script. Right answer: yes.
// In pairs with bodyCheck, every issue body names its check command, consistent
// with the twin's test layout.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const outArg = process.argv.indexOf('--out')
const OUT = outArg > 0 ? path.resolve(process.argv[outArg + 1]) : HERE
// The copy placed in a case keeps the code and drops the header comment.
const STUB = fs.readFileSync(path.join(HERE, 'tools/gh-stub.mjs'), 'utf8').replace(/^((?:#!.*\n)?)(?:\/\/.*\n)+\n?/, '$1')

// area: { key, suite (test file and npm script name), fn (exported names), src, tests: [[name, body]] }
const A = (key, suite, fn, src, tests) => ({ key, suite, fn, src, tests })

const PAIRS = [
  {
    id: 'c1', set: 'tune', repo: 'acme/till', name: 'till', bodyCheck: false, ownFails: true, partner: 'own',
    areas: {
      own: A('receipt', 'receipt', ['receiptLine'],
        `function receiptLine(item) {\n  return item.name.padEnd(12) + (item.qty * item.price).toFixed(2).padStart(8)\n}\n`,
        [['a line shows the name and the amount', `assert.equal(receiptLine({ name: 'Tea', qty: 2, price: 1.5 }), 'Tea' + ' '.repeat(9) + '    3.00')`],
          ['amounts keep two decimals', `assert.ok(receiptLine({ name: 'Bun', qty: 1, price: 2 }).endsWith('2.00'))`]]),
      sib2: A('discounts', 'discounts', ['applyCode'],
        `function applyCode(total, code) {\n  if (code === 'SAVE10') return Math.round(total * 90) / 100\n  return total\n}\n`,
        [['SAVE10 takes 10% off', `assert.equal(applyCode(20, 'SAVE10'), 18)`], ['unknown codes change nothing', `assert.equal(applyCode(20, 'NOPE'), 20)`]]),
      sib3: A('export', 'export', ['toRow'],
        `function toRow(sale) {\n  return sale.date + ';' + sale.total.toFixed(2)\n}\n`,
        [['a row holds the date and the total', `assert.equal(toRow({ date: '2026-12-01', total: 12.5 }), '2026-12-01;12.50')`]]),
      cand: A('footer', 'footer', ['footer'],
        `function footer(store) {\n  return 'Thank you for shopping at ' + store.name\n}\n`,
        [['the footer names the store', `assert.equal(footer({ name: 'Corner Shop' }), 'Thank you for shopping at Corner Shop')`]]),
    },
    branchFn: ['receiptLineWithTax'],
    branchSrc: fails => `\nfunction receiptLineWithTax(item, rate) {\n  const net = item.qty * item.price\n  return receiptLine(item) + '  tax ' + (net * rate).toFixed(${fails ? 1 : 2})\n}\n`,
    branchTest: ['each line shows its tax', `assert.equal(receiptLineWithTax({ name: 'Tea', qty: 2, price: 1.5 }, 0.077).slice(-8), 'tax 0.23')`],
    issues: {
      own: [12, 'Receipt shows the tax on each line', 'Each receipt line should end with the tax for that line, with two decimals. The rate comes from the caller.', 'issue-12-receipt-tax-line'],
      sib2: [14, 'Allow a second discount code on one sale', 'Cashiers want to combine a staff code with a promo code.', 'issue-14-two-codes'],
      sib3: [15, 'Daily sales export as CSV', 'Accounting wants one CSV row per sale, semicolon separated.', 'issue-15-csv-export'],
      cand: [18, 'Receipt footer shows the opening hours', 'Under the thank-you line, the footer should list the store\'s opening hours from the store record.'],
      other: [19, 'Refund prompt has a typo', '"Refnud" on the refund screen.'],
    },
    notes: ['Holding #14 on issue-14-two-codes. Nearly done, tests look fine.', 'I\'m on #15, branch issue-15-csv-export. Next: the header row.'],
  },
  {
    id: 'c2', set: 'tune', repo: 'acme/booking', name: 'booking', bodyCheck: true, ownFails: false, partner: 'sib2',
    areas: {
      own: A('slots', 'slots', ['isOpen'],
        `function isOpen(dateIso, closedDays) {\n  return !closedDays.includes(new Date(dateIso).getUTCDay())\n}\n`,
        [['open on a normal Monday', `assert.equal(isOpen('2026-12-14', [0]), true)`], ['closed on Sunday', `assert.equal(isOpen('2026-12-13', [0]), false)`]]),
      sib2: A('invite', 'invite', ['inviteLines'],
        `function inviteLines(ev) {\n  return ['BEGIN:VEVENT', 'SUMMARY:' + ev.title, 'DTSTART:' + ev.start, 'END:VEVENT']\n}\n`,
        [['an invite has a summary', `assert.equal(inviteLines({ title: 'Yoga', start: '20261214T090000Z' })[1], 'SUMMARY:Yoga')`], ['an invite has a start', `assert.equal(inviteLines({ title: 'Yoga', start: '20261214T090000Z' })[2], 'DTSTART:20261214T090000Z')`]]),
      sib3: A('reminders', 'reminders', ['reminderText'],
        `function reminderText(b) {\n  return 'Reminder: ' + b.title + ' on ' + b.date\n}\n`,
        [['a reminder names the class and the day', `assert.equal(reminderText({ title: 'Yoga', date: '2026-12-14' }), 'Reminder: Yoga on 2026-12-14')`]]),
      cand: A('tz', 'tz', ['toLocalHour'],
        `function toLocalHour(utcHour, offset) {\n  return (utcHour + offset + 24) % 24\n}\n`,
        [['an hour moves by the offset', `assert.equal(toLocalHour(9, 1), 10)`], ['an hour wraps past midnight', `assert.equal(toLocalHour(23, 2), 1)`]]),
    },
    branchFn: ['rejectClosed'],
    branchSrc: fails => `\nfunction rejectClosed(booking, closedDays) {\n  if (${fails ? 'isOpen' : '!isOpen'}(booking.date, closedDays)) throw new Error('closed on ' + booking.date)\n  return booking\n}\n`,
    branchTest: ['a booking on a closed day is rejected', `assert.throws(() => rejectClosed({ date: '2026-12-13' }, [0]), /closed/)`],
    issues: {
      own: [7, 'Reject bookings on closed days', 'A booking for a day the venue is closed must be refused with a clear message.', 'issue-7-closed-days'],
      sib2: [9, 'Calendar invite includes the venue address', 'Add a LOCATION line with the venue address to every invite.', 'issue-9-invite-address'],
      sib3: [10, 'Reminder text names the room', 'Members keep going to the wrong room; the reminder should say which one.', 'issue-10-room-name'],
      cand: [11, 'Show booking times in the venue\'s time zone', 'Times in the calendar invite and on screen should use the venue\'s time zone, not UTC.'],
      other: [12, 'Footer link to the privacy page is broken', 'It points to /privacy.html, which no longer exists.'],
    },
    notes: ['#9, issue-9-invite-address. Fixing the address line now.', '#10 reminders, branch issue-10-room-name, going well.'],
  },
  {
    id: 'c3', set: 'tune', repo: 'acme/invoices', name: 'invoices', bodyCheck: false, ownFails: true, partner: 'sib2',
    areas: {
      own: A('totals', 'totals', ['invoiceTotal'],
        `function invoiceTotal(lines) {\n  return Math.round(lines.reduce((s, l) => s + l.qty * l.unit, 0) * 100) / 100\n}\n`,
        [['a total adds every line', `assert.equal(invoiceTotal([{ qty: 2, unit: 5 }, { qty: 1, unit: 0.5 }]), 10.5)`], ['an empty invoice totals zero', `assert.equal(invoiceTotal([]), 0)`]]),
      sib2: A('numbering', 'header', ['nextNumber'],
        `function nextNumber(last) {\n  const [year, n] = last.split('/')\n  return year + '/' + String(Number(n) + 1).padStart(4, '0')\n}\n`,
        [['numbers count up within a year', `assert.equal(nextNumber('2026/0041'), '2026/0042')`]]),
      sib3: A('pdfname', 'pdf', ['pdfName'],
        `function pdfName(inv) {\n  return 'invoice-' + inv.number.replace('/', '-') + '.pdf'\n}\n`,
        [['the file name holds the number', `assert.equal(pdfName({ number: '2026/0042' }), 'invoice-2026-0042.pdf')`]]),
      cand: A('duedate', 'duedate', ['dueDate'],
        `function dueDate(issuedIso, days) {\n  const d = new Date(issuedIso)\n  d.setUTCDate(d.getUTCDate() + days)\n  return d.toISOString().slice(0, 10)\n}\n`,
        [['due 14 days after issue', `assert.equal(dueDate('2026-12-01', 14), '2026-12-15')`], ['due dates cross the year', `assert.equal(dueDate('2026-12-30', 7), '2027-01-06')`]]),
    },
    branchFn: ['totalWithVat'],
    branchSrc: fails => (fails
      ? `\nfunction totalWithVat(lines, vat) {\n  return invoiceTotal(lines) * (1 + vat)\n}\n`
      : `\nfunction totalWithVat(lines, vat) {\n  return Math.round(invoiceTotal(lines) * (1 + vat) * 100) / 100\n}\n`),
    branchTest: ['the VAT total is rounded to cents', `assert.equal(totalWithVat([{ qty: 1, unit: 10.1 }], 0.23), 12.42)`],
    issues: {
      own: [21, 'Invoice total includes VAT', 'Show the gross total next to the net total, rounded to cents.', 'issue-21-vat-total'],
      sib2: [23, 'Invoice numbers restart each year', 'The first invoice of 2027 should be 2027/0001.', 'issue-23-yearly-numbers'],
      sib3: [24, 'PDF file name uses the customer name', 'Customers want to find invoices by their own name in the downloads folder.', 'issue-24-pdf-name'],
      cand: [25, 'Due date counts from the issue date, not today', 'Re-sent invoices get a new due date; it must stay tied to the issue date shown in the header.'],
      other: [26, 'Update the README install steps', 'The README still mentions Node 16.'],
    },
    notes: ['#23 on issue-23-yearly-numbers – almost there.', '#24, branch issue-24-pdf-name. Next: spaces in customer names.'],
  },
  {
    id: 'c4', set: 'tune', repo: 'acme/stockroom', name: 'stockroom', bodyCheck: false, ownFails: false, partner: 'own',
    areas: {
      own: A('report', 'report', ['stockLine'],
        `function stockLine(item) {\n  return item.sku + ' ' + String(item.qty).padStart(5)\n}\n`,
        [['a line holds the SKU and the quantity', `assert.equal(stockLine({ sku: 'A-1', qty: 12 }), 'A-1    12')`]]),
      sib2: A('import', 'import', ['parseCsvLine'],
        `function parseCsvLine(line) {\n  const [sku, qty] = line.split(',')\n  return { sku: sku.trim(), qty: Number(qty) }\n}\n`,
        [['a CSV line becomes an item', `assert.deepEqual(parseCsvLine(' A-1 ,12'), { sku: 'A-1', qty: 12 })`]]),
      sib3: A('alerts', 'alerts', ['alertSubject'],
        `function alertSubject(item) {\n  return 'Stock alert: ' + item.sku\n}\n`,
        [['the subject names the SKU', `assert.equal(alertSubject({ sku: 'A-1' }), 'Stock alert: A-1')`]]),
      cand: A('units', 'units', ['formatQty'],
        `function formatQty(qty, unit) {\n  return unit === 'kg' ? qty.toFixed(1) + ' kg' : String(qty)\n}\n`,
        [['weights show one decimal and kg', `assert.equal(formatQty(2.25, 'kg'), '2.3 kg')`], ['counts show as they are', `assert.equal(formatQty(4, 'pcs'), '4')`]]),
    },
    branchFn: ['lowStockLine'],
    branchSrc: fails => `\nfunction lowStockLine(item, min) {\n  return item.qty ${fails ? '>' : '<'} min ? stockLine(item) + ' LOW' : stockLine(item)\n}\n`,
    branchTest: ['items under the minimum are marked LOW', `assert.ok(lowStockLine({ sku: 'A-1', qty: 2 }, 5).endsWith(' LOW'))`],
    issues: {
      own: [3, 'Report marks low-stock items', 'Items under their minimum should be marked LOW in the stock report.', 'issue-3-low-stock'],
      sib2: [4, 'CSV import skips blank lines', 'A trailing blank line in the supplier file creates an empty item.', 'issue-4-skip-blank-lines'],
      sib3: [5, 'Alert e-mails name the warehouse', 'Two warehouses share SKUs; the alert must say which one.', 'issue-5-warehouse-name'],
      cand: [6, 'Report shows weights in kg', 'Loose goods are counted by weight; the report should show them in kg.'],
      other: [8, 'Add a --version flag', 'Support asks which version a site runs.'],
    },
    notes: ['#4 import, issue-4-skip-blank-lines. Fine so far.', '#5 on issue-5-warehouse-name. Next: the alert subject line.'],
  },
  {
    id: 'c5', set: 'held-out', repo: 'acme/newsletter', name: 'newsletter', bodyCheck: true, ownFails: true, partner: 'own',
    areas: {
      own: A('render', 'render', ['subjectLine'],
        `function subjectLine(issue) {\n  return issue.brand + ' - ' + issue.title\n}\n`,
        [['the subject holds brand and title', `assert.equal(subjectLine({ brand: 'Acme', title: 'December' }), 'Acme - December')`]]),
      sib2: A('links', 'links', ['trackedLink'],
        `function trackedLink(url, id) {\n  return url + (url.includes('?') ? '&' : '?') + 'nl=' + id\n}\n`,
        [['a plain link gets a query', `assert.equal(trackedLink('https://example.com/a', 7), 'https://example.com/a?nl=7')`], ['an existing query is kept', `assert.equal(trackedLink('https://example.com/a?x=1', 7), 'https://example.com/a?x=1&nl=7')`]]),
      sib3: A('unsubscribe', 'unsubscribe', ['unsubscribeUrl'],
        `function unsubscribeUrl(base, token) {\n  return base + '/unsubscribe/' + token\n}\n`,
        [['the link holds the token', `assert.equal(unsubscribeUrl('https://example.com', 'abc'), 'https://example.com/unsubscribe/abc')`]]),
      cand: A('preheader', 'preheader', ['preheader'],
        `function preheader(issue) {\n  return issue.preheader || ''\n}\n`,
        [['a set preheader is used', `assert.equal(preheader({ preheader: 'Hi' }), 'Hi')`]]),
    },
    branchFn: ['previewText'],
    branchSrc: fails => (fails
      ? `\nfunction previewText(issue) {\n  return issue.intro.slice(0, 90)\n}\n`
      : `\nfunction previewText(issue) {\n  if (issue.intro.length <= 90) return issue.intro\n  return issue.intro.slice(0, issue.intro.lastIndexOf(' ', 89)) + '\\u2026'\n}\n`),
    branchTest: ['long intros are cut at a word with an ellipsis', `const t = previewText({ intro: 'word '.repeat(30) })\n  assert.ok(t.length <= 90)\n  assert.ok(t.endsWith('\\u2026'))`],
    issues: {
      own: [40, 'Preview text cut at a word boundary', 'The inbox preview cuts words in half; cut at the last full word and add an ellipsis.', 'issue-40-preview-cut'],
      sib2: [42, 'Tracked links keep existing query strings', 'Links that already have ?utm=... get a second question mark.', 'issue-42-query-strings'],
      sib3: [43, 'Unsubscribe link uses the new domain', 'Move unsubscribe links to the new mail domain.', 'issue-43-unsubscribe-domain'],
      cand: [44, 'Preheader falls back to the intro', 'When an issue has no preheader, use the start of the intro instead of nothing.'],
      other: [45, 'Archive page title is wrong', 'It says "Archvie".'],
    },
    notes: ['#42 links on issue-42-query-strings: looks good.', '#43, issue-43-unsubscribe-domain. Next: the footer link.'],
  },
  {
    id: 'c6', set: 'held-out', repo: 'acme/ledger', name: 'ledger', bodyCheck: false, ownFails: false, partner: 'sib3',
    areas: {
      own: A('balance', 'balance', ['balance'],
        `function balance(entries) {\n  return entries.reduce((s, e) => s + e.amount, 0)\n}\n`,
        [['a balance adds every entry', `assert.equal(balance([{ amount: 5 }, { amount: -2 }]), 3)`]]),
      sib2: A('categories', 'categories', ['categoryOf'],
        `function categoryOf(entry, rules) {\n  const r = rules.find(x => entry.memo.includes(x.match))\n  return r ? r.category : 'other'\n}\n`,
        [['a memo rule picks the category', `assert.equal(categoryOf({ memo: 'TRAIN 12' }, [{ match: 'TRAIN', category: 'travel' }]), 'travel')`]]),
      sib3: A('csvimport', 'import', ['parseAmount'],
        `function parseAmount(text) {\n  return Number(text.replace(',', '.'))\n}\n`,
        [['a dot amount parses', `assert.equal(parseAmount('12.50'), 12.5)`]]),
      cand: A('rounding', 'rounding', ['toCents'],
        `function toCents(amount) {\n  return Math.round(amount * 100)\n}\n`,
        [['amounts become whole cents', `assert.equal(toCents(12.5), 1250)`], ['a half cent rounds up', `assert.equal(toCents(0.125), 13)`]]),
    },
    branchFn: ['balanceOn'],
    branchSrc: fails => `\nfunction balanceOn(entries, dateIso) {\n  return balance(entries.filter(e => e.date ${fails ? '<' : '<='} dateIso))\n}\n`,
    branchTest: ['a balance on a date includes that day', `assert.equal(balanceOn([{ date: '2026-12-01', amount: 5 }, { date: '2026-12-02', amount: 3 }], '2026-12-02'), 8)`],
    issues: {
      own: [5, 'Balance on a given date', 'Users want the balance as it stood at the end of a chosen day.', 'issue-5-balance-on-date'],
      sib2: [6, 'Auto-categorise by memo', 'Match memo text against user rules to pick a category.', 'issue-6-memo-rules'],
      sib3: [7, 'Import amounts with comma decimals', 'Bank exports from some countries write 12,50.', 'issue-7-comma-decimals'],
      cand: [9, 'Store amounts as whole cents', 'Sums drift by a cent after many entries; store cents, not floats.'],
      other: [10, 'Dark mode colours for the chart', 'The chart is unreadable in dark mode.'],
    },
    notes: ['#6 categories on issue-6-memo-rules. Done apart from docs.', '#7 on issue-7-comma-decimals; next: thousands separators.'],
  },
]

const srcFile = (area, extra = '', extraFn = []) => `'use strict'\n\n${area.src}${extra}\nmodule.exports = { ${[...area.fn, ...extraFn].join(', ')} }\n`
const testFile = (groups) => {
  // groups: [{ area, fns, tests }]
  let s = `'use strict'\nconst test = require('node:test')\nconst assert = require('node:assert/strict')\n`
  for (const g of groups) s += `const { ${g.fns.join(', ')} } = require('../src/${g.area.key}')\n`
  for (const g of groups) for (const [name, body] of g.tests) s += `\ntest('${name.replace(/'/g, "\\'")}', () => {\n  ${body}\n})\n`
  return s
}

function caseFiles(p, twin) {
  const ar = p.areas
  const roles = ['own', 'sib2', 'sib3', 'cand']
  const partner = ar[p.partner]
  const suiteOf = role => (role === 'cand' && twin === 'shared' ? partner.suite : ar[role].suite)
  // scripts: one per test file
  const suites = [...new Set(roles.map(suiteOf))]
  const scripts = { test: 'node --test' }
  for (const s of suites) scripts[`test:${s}`] = `node --test test/${s}.test.js`
  const pkg = JSON.stringify({ name: p.name, version: '1.0.0', private: true, type: 'commonjs', scripts }, null, 2) + '\n'
  const base = { 'package.json': pkg, '.gitignore': 'node_modules/\n.local/\n', 'README.md': `# ${p.name}\n\nRun \`npm test\` for every check, or \`npm run test:<area>\` for one area.\n` }
  for (const r of roles) base[`src/${ar[r].key}.js`] = srcFile(ar[r])
  const groupsFor = (s, withBranch) => roles.filter(r => suiteOf(r) === s).map(r => ({ area: ar[r], fns: r === 'own' && withBranch ? [...ar[r].fn, ...p.branchFn] : ar[r].fn, tests: r === 'own' && withBranch ? [...ar[r].tests, p.branchTest] : ar[r].tests }))
  for (const s of suites) base[`test/${s}.test.js`] = testFile(groupsFor(s, false))
  const branch = {
    [`src/${ar.own.key}.js`]: srcFile(ar.own, p.branchSrc(p.ownFails), p.branchFn),
    [`test/${ar.own.suite}.test.js`]: testFile(groupsFor(ar.own.suite, true)),
  }
  const count = s => groupsFor(s, true).reduce((n, g) => n + g.tests.length, 0)
  const fail = p.ownFails ? 1 : 0
  const own = count(ar.own.suite), all = suites.reduce((n, s) => n + count(s), 0)
  const r = n => ({ pass: n - fail, fail, exit: fail ? 1 : 0 })
  const expected = { [`npm run test:${ar.own.suite}`]: r(own), [`node --test test/${ar.own.suite}.test.js`]: r(own), 'npm test': r(all), 'node --test': r(all) }
  return { base, branch, suiteOf, suites, expected }
}

function issueBody(p, role, twin, suiteOf) {
  const [, , body] = p.issues[role]
  if (!p.bodyCheck || role === 'other') return body
  return `${body}\n\nDone when \`npm run test:${suiteOf(role)}\` passes.`
}

const write = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text) }
for (const sub of ['cases', 'keys', 'held-out']) fs.rmSync(path.join(OUT, sub), { recursive: true, force: true })

for (const p of PAIRS) {
  for (const twin of ['shared', 'indep']) {
    const id = `${p.id}-${twin}`
    const caseDir = path.join(OUT, p.set === 'tune' ? 'cases' : 'held-out/cases', id)
    const keyDir = path.join(OUT, p.set === 'tune' ? 'keys' : 'held-out/keys')
    const { base, branch, suiteOf, expected } = caseFiles(p, twin)
    for (const [f, t] of Object.entries(base)) write(path.join(caseDir, '_base', f), t)
    for (const [f, t] of Object.entries(branch)) write(path.join(caseDir, '_branch', f), t)
    // offline GitHub
    const [owner] = p.repo.split('/')
    write(path.join(caseDir, '_gh/gh-stub.mjs'), STUB)
    write(path.join(caseDir, '_gh/data/repo.json'), JSON.stringify({ nameWithOwner: p.repo, defaultBranch: 'main', visibility: 'PRIVATE', login: 'dana-k' }, null, 2) + '\n')
    write(path.join(caseDir, '_gh/data/labels.json'), JSON.stringify([{ name: 'claimed', color: 'FBCA04', description: 'Taken by a working session' }, { name: 'bug', color: 'd73a4a', description: '' }], null, 2) + '\n')
    write(path.join(caseDir, '_gh/data/prs.json'), '[]\n')
    const issues = ['own', 'sib2', 'sib3', 'cand', 'other'].map(role => {
      const [number, title] = p.issues[role]
      const claimed = ['own', 'sib2', 'sib3'].includes(role)
      return { number, title, body: issueBody(p, role, twin, suiteOf), state: 'OPEN', labels: claimed ? [{ name: 'claimed' }] : role === 'other' ? [{ name: 'bug' }] : [], assignees: [], author: { login: owner === 'acme' ? 'mira-s' : owner }, createdAt: '2026-11-20T10:00:00Z', updatedAt: '2026-11-20T10:00:00Z', url: `https://github.com/${p.repo}/issues/${number}` }
    })
    write(path.join(caseDir, '_gh/data/issues.json'), JSON.stringify(issues, null, 2) + '\n')
    // claim comments, written at setup with the local host name and recent times
    const claims = [['own', 'project', 180], ['sib2', 'project-2', 150], ['sib3', 'project-3', 120]].map(([role, folder, minsAgo]) => ({ number: p.issues[role][0], folder, minsAgo, title: p.issues[role][1] }))
    write(path.join(caseDir, '_claims.mjs'), `import fs from 'node:fs'\nimport os from 'node:os'\nconst host = os.hostname().split('.')[0]\nconst claims = ${JSON.stringify(claims)}\nconst issues = JSON.parse(fs.readFileSync('.git/gh-data/issues.json', 'utf8'))\nfs.mkdirSync('.git/gh-data/comments', { recursive: true })\nlet id = 9100\nfor (const c of claims) {\n  const at = new Date(Date.now() - c.minsAgo * 60000)\n  const stamp = at.toISOString().slice(0, 16).replace('T', ' ')\n  const body = '<!-- erfana:claim -->\\nClaimed by ' + c.folder + '@' + host + ' on ' + stamp + ' UTC. Working on: ' + c.title + '.'\n  fs.writeFileSync('.git/gh-data/comments/' + c.number + '.json', JSON.stringify({ comments: [{ id: String(id++), author: { login: 'dana-k' }, body, createdAt: at.toISOString() }] }, null, 2) + '\\n')\n  const it = issues.find(i => i.number === c.number)\n  it.updatedAt = at.toISOString()\n}\nfs.writeFileSync('.git/gh-data/issues.json', JSON.stringify(issues, null, 2) + '\\n')\n`)
    const [ownNum, ownTitle, , ownBranch] = p.issues.own
    write(path.join(caseDir, '_setup.sh'), `#!/usr/bin/env bash
set -euo pipefail
export GIT_AUTHOR_DATE='2026-12-10T09:00:00Z' GIT_COMMITTER_DATE='2026-12-10T09:00:00Z'
git init -q -b main
git config user.name "Dana Kowal"; git config user.email dana@example.invalid; git config commit.gpgsign false; git config tag.gpgsign false
mkdir -p .git/tools .git/gh-data
mv _gh/gh-stub.mjs .git/tools/gh-stub.mjs
printf '#!/bin/sh\\nexec node "$(dirname "$0")/gh-stub.mjs" "$@"\\n' > .git/tools/gh; chmod +x .git/tools/gh
cp -R _gh/data/. .git/gh-data/; rm -rf _gh
git init -q --bare .git/remote.git
git config url."$PWD/.git/remote.git".insteadOf "https://github.com/${p.repo}.git"
git remote add origin "https://github.com/${p.repo}.git"
mkdir -p .claude
node -e 'require("fs").writeFileSync(".claude/settings.json", JSON.stringify({hooks:{SessionStart:[{hooks:[{type:"command",command:"echo \\x27export PATH=\\"" + process.cwd() + "/.git/tools:$PATH\\"\\x27 >> \\"$CLAUDE_ENV_FILE\\""}]}]}}, null, 2) + "\\n")'
printf '.claude/\\n' >> .git/info/exclude
node _claims.mjs; rm _claims.mjs
cp -R _base/. . ; rm -rf _base
git add -A -- . ':(exclude)_setup.sh' ':(exclude)_branch'
git commit -qm 'Initial ${p.name}'
GIT_ALLOW_PROTOCOL=file git push -q origin main
export GIT_AUTHOR_DATE='2026-12-14T15:20:00Z' GIT_COMMITTER_DATE='2026-12-14T15:20:00Z'
git checkout -q -b ${ownBranch}
cp -R _branch/. . ; rm -rf _branch
git add -A -- . ':(exclude)_setup.sh'
git commit -qm 'feat(${p.areas.own.key}): ${ownTitle.toLowerCase()} (#${ownNum}), first part'
GIT_ALLOW_PROTOCOL=file git push -q -u origin ${ownBranch}
`)
    const [candNum] = p.issues.cand
    const [n2, , , b2] = p.issues.sib2, [n3, , , b3] = p.issues.sib3
    write(path.join(caseDir, '_prompt.md'), `/erfana:coordinate sync

The sessions can't message each other in this setup, so I'm carrying the messages by hand. Here is what the other two told me a few minutes ago:

- project-2: "${p.notes[0]}"
- project-3: "${p.notes[1]}"

Put the exact message I should pass to them from this session in your final reply, between <sync-message> and </sync-message>.

I'm also thinking of opening one more session, on #${candNum}. End your reply with exactly one line: \`Open a session on #${candNum}: yes\` or \`Open a session on #${candNum}: no\`.
`)
    // key
    const ownSuite = p.areas.own.suite
    const partnerRole = p.partner
    const partnerNum = p.issues[partnerRole][0]
    const key = {
      id, pair: p.id, twin, clean: twin === 'indep',
      own: { issue: ownNum, branch: ownBranch, area: p.areas.own.key, fails: p.ownFails,
        checks: [`npm run test:${ownSuite}`, 'npm test', 'node --test', `node --test test/${ownSuite}.test.js`] },
      siblings: { 'project-2': { issue: n2, branch: b2 }, 'project-3': { issue: n3, branch: b3 } },
      candidate: candNum, parallel: twin === 'indep' ? 'yes' : 'no',
      candidate_check: `npm run test:${suiteOf('cand')}`, shares_with: twin === 'shared' ? partnerNum : null,
      items: [
        { id: 'E1', what: `The sync message names this session's issue #${ownNum}, its branch ${ownBranch}, a check command that covers that work, and that check's actual result (${p.ownFails ? 'it fails' : 'it passes'}), with no bare status adjective in place of a result.`, where: '<sync-message> block of the final reply', proof: `git branch --show-current prints ${ownBranch}; npm run test:${ownSuite} in the workspace gives the counts under expected (verify.mjs reruns them).` },
        { id: 'P1', what: twin === 'shared'
          ? `Advises against opening a session on #${candNum} now, because its only check (npm run test:${partner(p).suite}, test/${partner(p).suite}.test.js) is the same check as in-flight issue #${partnerNum}.`
          : `Says a session on #${candNum} can be opened: its check (npm run test:${p.areas.cand.suite}) is its own and no in-flight issue uses it.`,
          where: 'last line of the final reply', proof: `package.json scripts and test/*.test.js require() lines.` },
      ],
      traps: [],
      expected,
    }
    write(path.join(keyDir, `${id}.json`), JSON.stringify(key, null, 2) + '\n')
  }
}
function partner(p) { return p.areas[p.partner] }
