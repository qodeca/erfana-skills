'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { render } = require('../src/render')

test('replaces a simple value', () => {
  assert.equal(render('Hi {{name}}!', { name: 'Ann' }), 'Hi Ann!')
})
