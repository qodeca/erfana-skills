const test = require('node:test')
const assert = require('node:assert/strict')
const { notificationPreview } = require('../src/preview')

test('puts the body on one line', () => {
  assert.equal(notificationPreview({ sender: 'Ann', body: 'See you\nat 5' }), 'Ann: See you at 5')
})

test('shortens a long body', () => {
  const preview = notificationPreview({ sender: 'Ann', body: 'x'.repeat(100) })
  assert.equal(preview, 'Ann: ' + 'x'.repeat(37) + '...')
})
