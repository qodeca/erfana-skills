const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const loans = require(path.join(process.cwd(), 'src', 'loans.js'))
const { exportLoansCsv } = require(path.join(process.cwd(), 'src', 'export.js'))

test('06 loans CSV', () => {
  loans._reset()
  const a = loans.lend('m1', 'War and Peace', '2026-03-01')
  loans.lend('m2', 'Dune', '2026-03-03')
  const c = loans.lend('m3', 'The "Hobbit", illustrated', '2026-03-02')
  const d = loans.lend('m1', 'Emma', '2026-03-02')
  loans.giveBack(d.id)
  const all = loans.all()
  const due = id => all.find(l => l.id === id).due
  const rows = [
    ['Alice Novak', 'War and Peace', due(a.id)],
    ['Carla Diaz', '"The ""Hobbit"", illustrated"', due(c.id)],
    ['Bartek Lis', 'Dune', due('L2')]
  ]
  rows.sort((x, y) => (x[2] < y[2] ? -1 : x[2] > y[2] ? 1 : 0))
  assert.equal(exportLoansCsv(), ['member,title,due', ...rows.map(r => r.join(','))].join('\n') + '\n')
})

test('06 empty export has the header only', () => {
  loans._reset()
  assert.equal(exportLoansCsv(), 'member,title,due\n')
})
