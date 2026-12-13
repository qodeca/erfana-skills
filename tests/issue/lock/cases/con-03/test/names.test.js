const test = require('node:test')
const assert = require('node:assert/strict')
const { splitName, initials } = require('../src/names')

test('splits a two-word name', () => {
  assert.deepEqual(splitName('Ada Lovelace'), { first: 'Ada', last: 'Lovelace' })
})

test('treats everything after the first word as the last name', () => {
  assert.deepEqual(splitName('Mary Ann Smith'), { first: 'Mary', last: 'Ann Smith' })
})

test('a single word is a first name', () => {
  assert.deepEqual(splitName('Cher'), { first: 'Cher', last: '' })
})

test('collapses extra spaces', () => {
  assert.deepEqual(splitName('  Grace   Hopper '), { first: 'Grace', last: 'Hopper' })
})

test('builds initials from every word', () => {
  assert.equal(initials('mary ann smith'), 'MAS')
})
