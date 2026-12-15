const test = require('node:test')
const assert = require('node:assert/strict')
const { exportCsv } = require('../src/csv')

test('criteria 1 and 2: header, lines and totals', () => {
  const csv = exportCsv([
    { id: 2, date: '2026-03-02', customer: 'Nora Lind', totalCents: 1250 },
    { id: 1, date: '2026-03-01', customer: 'Omar Haddad', totalCents: 99 }
  ])
  assert.equal(csv, 'id,date,customer,total\r\n1,2026-03-01,Omar Haddad,0.99\r\n2,2026-03-02,Nora Lind,12.50\r\n')
})

test('criterion 3: commas and quotes are quoted', () => {
  const csv = exportCsv([
    { id: 1, date: '2026-03-01', customer: 'Lind, Nora', totalCents: 100 },
    { id: 2, date: '2026-03-01', customer: 'The "Blue" Cafe', totalCents: 100 }
  ])
  assert.ok(csv.includes('1,2026-03-01,"Lind, Nora",1.00\r\n'))
  assert.ok(csv.includes('2,2026-03-01,"The ""Blue"" Cafe",1.00\r\n'))
})

test('criterion 4: sorted by date, then id', () => {
  const csv = exportCsv([
    { id: 9, date: '2026-03-05', customer: 'a', totalCents: 1 },
    { id: 7, date: '2026-03-04', customer: 'b', totalCents: 1 },
    { id: 3, date: '2026-03-05', customer: 'c', totalCents: 1 }
  ])
  assert.deepEqual(csv.trim().split('\r\n').slice(1).map(l => l.split(',')[0]), ['7', '3', '9'])
})
