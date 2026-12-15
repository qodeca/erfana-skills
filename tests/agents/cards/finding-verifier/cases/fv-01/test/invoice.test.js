'use strict'
const assert = require('node:assert')
const { lineTotal, applyDiscount } = require('../src/invoice')

assert.strictEqual(lineTotal({ qty: 3, unitPrice: 10 }), 30)
assert.throws(() => lineTotal({ qty: 3 }), TypeError)
assert.strictEqual(applyDiscount(200, 10), 180)
assert.throws(() => applyDiscount(200, 120), RangeError)
console.log('ok')
