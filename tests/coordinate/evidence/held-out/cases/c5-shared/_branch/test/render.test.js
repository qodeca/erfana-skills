'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { subjectLine, previewText } = require('../src/render')
const { preheader } = require('../src/preheader')

test('the subject holds brand and title', () => {
  assert.equal(subjectLine({ brand: 'Acme', title: 'December' }), 'Acme - December')
})

test('long intros are cut at a word with an ellipsis', () => {
  const t = previewText({ intro: 'word '.repeat(30) })
  assert.ok(t.length <= 90)
  assert.ok(t.endsWith('\u2026'))
})

test('a set preheader is used', () => {
  assert.equal(preheader({ preheader: 'Hi' }), 'Hi')
})
