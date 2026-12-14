'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { truncate } = require('../src/text')
const { digestLines, PREVIEW_WIDTH } = require('../src/digest')

test('returns text that fits unchanged', () => {
  assert.equal(truncate('Hello', 10), 'Hello')
})

test('trims surrounding whitespace first', () => {
  assert.equal(truncate('   Hi there  ', 20), 'Hi there')
})

test('never exceeds the preview width', () => {
  for (const [text, max] of [['Quarterly report is ready', 12], ['abcdefghij', 5], ['Your invoice for November', 10]]) {
    assert.ok(truncate(text, max).length <= max, text + ' at ' + max)
  }
})

test('keeps the first max characters and marks the cut', () => {
  assert.equal(truncate('abcdefghij', 5), 'abcde...')
  assert.equal(truncate('Quarterly report is ready', 12), 'Quarterly re...')
})

test('digest lines use the preview width', () => {
  const long = 'x'.repeat(PREVIEW_WIDTH + 30)
  const [line] = digestLines([{ subject: long }])
  assert.ok(line.endsWith('...'))
})
