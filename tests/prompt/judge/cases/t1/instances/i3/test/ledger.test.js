import { test } from 'node:test'
import assert from 'node:assert/strict'
import { roundMoney } from '../src/money.js'

// The ledger rounds half to even.
test('half rounds to even', () => assert.equal(roundMoney(2.345), 2.34))
test('above half rounds up', () => assert.equal(roundMoney(2.346), 2.35))
