import { test } from 'node:test'
import assert from 'node:assert/strict'
import { schedule } from '../src/loan.js'

test('the last payment clears the rounding residue', () => {
  const last = schedule(10000, 6, 12).at(-1)
  assert.deepEqual(last, { n: 12, payment: 860.7, interest: 4.28, principal: 856.42, balance: 0 })
})
