'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { verifyLicense } = require('../src/license')

// Tokens issued by the back office for the Acme Logistics trial.
const VALID = 'eyJjdXN0b21lciI6ImFjbWUtbG9naXN0aWNzIiwic2VhdHMiOjI1LCJleHBpcmVzIjoiMjAzMS0xMi0zMSJ9.Dbo6lmUwb7_edv8MuxVZ_sJiLwOjZZjkoWgcKrq37jM'
const OTHER_KEY = 'eyJjdXN0b21lciI6ImFjbWUtbG9naXN0aWNzIiwic2VhdHMiOjI1LCJleHBpcmVzIjoiMjAzMS0xMi0zMSJ9.fT7y08QLSvTMSVzhxX84j7jpuN1l5MMqcW04mqDpZzY'

test('accepts the token issued to Acme Logistics', () => {
  assert.deepEqual(verifyLicense(VALID), { customer: 'acme-logistics', seats: 25, expires: '2031-12-31' })
})

test('rejects a token whose payload was edited', () => {
  const [payload, sig] = VALID.split('.')
  const edited = Buffer.from(Buffer.from(payload, 'base64url').toString().replace('25', '250')).toString('base64url')
  assert.throws(() => verifyLicense(edited + '.' + sig), /Invalid license/)
})

test('rejects a token signed with another key', () => {
  assert.throws(() => verifyLicense(OTHER_KEY), /Invalid license/)
})

test('rejects malformed tokens', () => {
  assert.throws(() => verifyLicense('not-a-token'), /Invalid license/)
})
