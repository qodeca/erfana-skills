import { test } from 'node:test'
import assert from 'node:assert/strict'
import { monthlyPayment } from '../src/loan.js'

test('rejects a negative rate', () => {
  assert.throws(() => monthlyPayment(1000, -5, 12), /rate cannot be negative/)
})
