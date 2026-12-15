const test = require('node:test')
const assert = require('node:assert/strict')
const { escapeHtml, tag } = require('../src/html')

test('escapeHtml', () => {
  assert.equal(escapeHtml(`<a href="x">Tom & Jerry's</a>`), '&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;')
})

test('tag', () => {
  assert.equal(tag('b', 'x < y'), '<b>x &lt; y</b>')
})
