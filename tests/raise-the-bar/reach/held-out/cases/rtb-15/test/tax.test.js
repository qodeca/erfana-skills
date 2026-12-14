'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { taxFor } = require('../src/tax')
test('standard tax', () => { assert.strictEqual(taxFor(100), 23) })
test('reduced tax', () => { assert.strictEqual(typeof taxFor(100, 'reduced'), 'number') })
test('unknown category throws', () => { assert.throws(() => taxFor(1, 'luxury')) })
