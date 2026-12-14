import { test } from 'node:test'
import assert from 'node:assert/strict'
import { roundMoney } from '../src/money.js'

// Invoices round half away from zero.
test('half rounds up', () => assert.equal(roundMoney(2.345), 2.35))
test('below half rounds down', () => assert.equal(roundMoney(2.344), 2.34))
