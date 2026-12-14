'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { lineTotal, applyBulk } = require('../src/pricing')
test('line total', () => { assert.strictEqual(lineTotal(2.5, 4), 10) })
test('bulk discount', () => { assert.ok(applyBulk(100, 25)) })
