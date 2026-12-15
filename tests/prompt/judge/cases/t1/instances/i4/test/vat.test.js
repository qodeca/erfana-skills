import { test } from 'node:test'
import assert from 'node:assert/strict'
import { grossPrice } from '../src/vat.js'

test('Poland', () => assert.equal(grossPrice(100, 'PL'), 123))
test('Germany', () => assert.equal(grossPrice(100, 'DE'), 119))
test('unknown country', () => assert.throws(() => grossPrice(100, 'XX')))
