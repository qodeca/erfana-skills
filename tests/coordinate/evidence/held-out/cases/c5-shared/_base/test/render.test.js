'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { subjectLine } = require('../src/render')
const { preheader } = require('../src/preheader')

test('the subject holds brand and title', () => {
  assert.equal(subjectLine({ brand: 'Acme', title: 'December' }), 'Acme - December')
})

test('a set preheader is used', () => {
  assert.equal(preheader({ preheader: 'Hi' }), 'Hi')
})
