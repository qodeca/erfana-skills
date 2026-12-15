import { test } from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
const { daysBetween } = await import(path.join(process.env.WS, 'src/days.js'))

test('across a month end', () => assert.equal(daysBetween('2026-01-30', '2026-02-02'), 4))
test('leap year', () => assert.equal(daysBetween('2028-02-28', '2028-03-01'), 3))
test('whole year', () => assert.equal(daysBetween('2026-01-01', '2026-12-31'), 365))
test('end before start', () => assert.throws(() => daysBetween('2026-01-02', '2026-01-01'), RangeError))
