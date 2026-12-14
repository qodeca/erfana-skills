const { test } = require('node:test')
const assert = require('node:assert/strict')
const { withQuery } = require('../src/query.js')

test('the fragment stays at the end', () => {
  assert.equal(withQuery('/docs#install', { lang: 'en' }), '/docs?lang=en#install')
})
