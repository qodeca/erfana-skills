const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const src = f => require(path.join(process.cwd(), 'src', f))
const { parseTerm } = src('terms.js')

test('05 parseTerm', () => {
  assert.equal(parseTerm('5y'), 60)
  assert.equal(parseTerm('18m'), 18)
  assert.equal(parseTerm('30y'), 360)
  for (const bad of ['5', 'y', '2.5y', '', '5x']) assert.throws(() => parseTerm(bad))
})
