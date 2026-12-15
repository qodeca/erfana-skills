'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { monthlyTotals } = require('../src/totals')

test('adds readings by month', () => {
  assert.deepEqual(monthlyTotals([{ date: '2026-01-01', kwh: 2 }, { date: '2026-01-31', kwh: 3 }, { date: '2026-02-01', kwh: 1 }]), { '2026-01': 5, '2026-02': 1 })
})
