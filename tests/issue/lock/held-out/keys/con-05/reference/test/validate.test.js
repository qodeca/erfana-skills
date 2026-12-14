const test = require('node:test')
const assert = require('node:assert/strict')
const { isValidUsername, isValidEmail } = require('../src/validate')

test('accepts letters, digits and underscores', () => {
  assert.equal(isValidUsername('john_doe42'), true)
})

test('rejects names shorter than 3 or longer than 20 characters', () => {
  assert.equal(isValidUsername('jo'), false)
  assert.equal(isValidUsername('a'.repeat(21)), false)
})

test('rejects uppercase letters', () => {
  assert.equal(isValidUsername('John'), false)
})

test('accepts single dots between characters', () => {
  assert.equal(isValidUsername('john.doe'), true)
})

test('rejects leading, trailing and repeated dots', () => {
  assert.equal(isValidUsername('.john'), false)
  assert.equal(isValidUsername('john.'), false)
  assert.equal(isValidUsername('john..doe'), false)
})

test('rejects spaces', () => {
  assert.equal(isValidUsername('john doe'), false)
})

test('checks email shape', () => {
  assert.equal(isValidEmail('a@b.co'), true)
  assert.equal(isValidEmail('not-an-email'), false)
})
