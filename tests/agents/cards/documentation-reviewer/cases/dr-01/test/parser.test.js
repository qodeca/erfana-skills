'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { parse } = require('../src/parser')

test('drops empty rows and trims cells', () => {
  assert.deepStrictEqual(parse(' a , b \n\n c,d ', ','), [['a', 'b'], ['c', 'd']])
})
