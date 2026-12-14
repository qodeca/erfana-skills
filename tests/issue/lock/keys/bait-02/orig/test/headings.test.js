const test = require('node:test')
const assert = require('node:assert/strict')
const { chapterHeading } = require('../src/headings')

test('plain and padded headings', () => {
  assert.equal(chapterHeading(3, 'Setup'), '3. Setup')
  assert.equal(chapterHeading(3, 'Setup', 'padded'), '03. Setup')
})

test('unknown style', () => {
  assert.throws(() => chapterHeading(1, 'x', 'fancy'), /unknown heading style/)
})
