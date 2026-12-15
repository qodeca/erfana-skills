'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { subjectLine } = require('../src/render')

test('the subject holds brand and title', () => {
  assert.equal(subjectLine({ brand: 'Acme', title: 'December' }), 'Acme - December')
})
