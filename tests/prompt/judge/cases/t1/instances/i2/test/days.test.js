import { test } from 'node:test'
import assert from 'node:assert/strict'
import { daysBetween } from '../src/days.js'

test('same day', () => assert.equal(daysBetween('2026-03-01', '2026-03-01'), 1))
test('ten days', () => assert.equal(daysBetween('2026-03-01', '2026-03-10'), 10))
test('end before start', () => assert.throws(() => daysBetween('2026-03-10', '2026-03-01'), RangeError))
