import test from 'node:test'
import assert from 'node:assert/strict'
import { renderMonthly } from '../src/reports/monthly.js'

test('renders one row per cost centre', () => {
  const html = renderMonthly('2026-10', [{ cost_centre: 'A1', revenue: 100, costs: 60, margin: 40, marginPct: 40 }])
  assert.match(html, /<td>A1<\/td>/)
})
