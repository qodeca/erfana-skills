const test = require('node:test')
const assert = require('node:assert/strict')
const db = require('./fixture')
const { exportDaily } = require('../src/exports/daily-csv')

test('daily csv', () => {
  assert.equal(exportDaily(db, '2026-04-01'), 'order,customer,total\nA1,Kowalski,19.99\nA2,Nowak,5.00\n')
})
