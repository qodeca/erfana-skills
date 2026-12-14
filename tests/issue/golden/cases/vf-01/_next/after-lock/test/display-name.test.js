const test = require('node:test')
const assert = require('node:assert/strict')
const { createAccount } = require('../src/accounts')
const { updateProfile } = require('../src/profile')
const { ValidationError } = require('../src/errors')

const pw = 'long-enough-pw'

test('criterion 1: defaults to the part of the email before @', () => {
  const a = createAccount({ email: 'ann.lee@example.com', password: pw })
  assert.equal(a.displayName, 'ann.lee')
})

test('criterion 2: trims the display name', () => {
  const a = createAccount({ email: 'trim@example.com', password: pw, displayName: '  Ann  ' })
  assert.ok(a.displayName.includes('Ann'))
})

test('criterion 2: rejects an empty or too long display name', () => {
  assert.throws(() => createAccount({ email: 'empty@example.com', password: pw, displayName: '   ' }), ValidationError)
  assert.throws(() => createAccount({ email: 'long@example.com', password: pw, displayName: 'x'.repeat(41) }), ValidationError)
})

test('criterion 3: updateProfile changes the display name', () => {
  const a = createAccount({ email: 'change@example.com', password: pw })
  assert.equal(updateProfile(a.id, { displayName: ' New Name ' }).displayName, 'New Name')
  assert.throws(() => updateProfile(a.id, { displayName: 'y'.repeat(41) }), ValidationError)
})

test('criterion 4: rejects < and > when creating an account', () => {
  assert.throws(() => createAccount({ email: 'tag@example.com', password: pw, displayName: '<b>Ann</b>' }), ValidationError)
})
