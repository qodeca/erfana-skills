'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { pdfName } = require('../src/pdfname')

test('the file name holds the number', () => {
  assert.equal(pdfName({ number: '2026/0042' }), 'invoice-2026-0042.pdf')
})
