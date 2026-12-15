const test = require('node:test')
const assert = require('node:assert/strict')
const { normalize, extname } = require('../src/paths')

test('normalize', () => {
  assert.equal(normalize('./a//b///c'), 'a/b/c')
})

test('extname', () => {
  assert.equal(extname('dist/app.min.js'), '.js')
  assert.equal(extname('dist/.env'), '')
  assert.equal(extname('Makefile'), '')
})
