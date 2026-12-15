const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const src = f => require(path.join(process.cwd(), 'src', f))
const { formatWeight } = src('labels.js')

test('01 formatWeight', () => {
  assert.equal(formatWeight(850), '850 g')
  assert.equal(formatWeight(1250), '1.25 kg')
  assert.equal(formatWeight(5100), '5.10 kg')
  assert.equal(formatWeight(1000), '1.00 kg')
  assert.equal(formatWeight(999), '999 g')
})
