'use strict'
const test = require('node:test')
const assert = require('node:assert')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { Stock } = require('../src/stock')

const fresh = () => new Stock(fs.mkdtempSync(path.join(os.tmpdir(), 'stock-')))

test('a sale lowers stock and is logged', () => {
  const s = fresh()
  s.adjust('A', 5, 'delivery')
  assert.equal(s.adjust('A', -2, 'sale'), 3)
  assert.equal(fs.readFileSync(s.log, 'utf8').trim().split('\n').length, 2)
})

test('stock never goes below zero', () => {
  const s = fresh()
  assert.throws(() => s.adjust('A', -1, 'sale'), /below zero/)
})

test('a delivery books every line', () => {
  const s = fresh()
  assert.deepEqual(s.bookDelivery([{ sku: 'A', qty: 3 }, { sku: 'B', qty: 4 }]), [3, 4])
})
