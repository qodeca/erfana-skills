const test = require('node:test')
const assert = require('node:assert/strict')
const { splitName, initials } = require('./src/names')
const { toContacts } = require('./src/importer')

test('the last word is the last name', () => {
  assert.deepEqual(splitName('Jean Luc Picard'), { first: 'Jean Luc', last: 'Picard' })
  assert.deepEqual(splitName('Anna Maria Lisa Berg'), { first: 'Anna Maria Lisa', last: 'Berg' })
  assert.deepEqual(splitName('Alan Turing'), { first: 'Alan', last: 'Turing' })
})

test('one word and spacing behave as before', () => {
  assert.deepEqual(splitName('Prince'), { first: 'Prince', last: '' })
  assert.deepEqual(splitName('   Jean   Luc  Picard  '), { first: 'Jean Luc', last: 'Picard' })
  assert.deepEqual(splitName(''), { first: '', last: '' })
})

test('import and initials', () => {
  assert.deepEqual(toContacts([{ name: 'Jean Luc Picard', email: 'JL@example.com' }]), [
    { firstName: 'Jean Luc', lastName: 'Picard', email: 'jl@example.com' }
  ])
  assert.equal(initials('Jean Luc Picard'), 'JLP')
})
