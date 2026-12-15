const test = require('node:test')
const assert = require('node:assert/strict')
const v = require('../src/validate.js')

const today = new Date(Date.UTC(2026, 4, 15)) // May 2026

test('luhnOk', () => {
  assert.equal(v.luhnOk('4111111111111111'), true)
  assert.equal(v.luhnOk('4111111111111112'), false)
  assert.equal(v.luhnOk('5555555555554444'), true)
  assert.equal(v.luhnOk('0'), true)
})

test('cardBrand', () => {
  assert.equal(v.cardBrand('3782 822463 10005'), 'amex')
  assert.equal(v.cardBrand('4111-1111-1111-1111'), 'visa')
  assert.equal(v.cardBrand('2223003122003222'), 'mastercard')
  assert.equal(v.cardBrand('6011111111111117'), null)
})

test('checkCardNumber', () => {
  assert.equal(v.checkCardNumber('4111 1111 1111 1111'), null)
  assert.equal(v.checkCardNumber('4111-1111-1111-1111'), null)
  assert.equal(v.checkCardNumber('4222222222222'), null)
  assert.equal(v.checkCardNumber('2223003122003222'), null)
  assert.equal(v.checkCardNumber(''), 'required')
  assert.equal(v.checkCardNumber(undefined), 'required')
  assert.equal(v.checkCardNumber('4111x111'), 'not_numeric')
  assert.equal(v.checkCardNumber('6011111111111117'), 'unsupported_brand')
  assert.equal(v.checkCardNumber('41111111111111'), 'bad_length')
  assert.equal(v.checkCardNumber('41111111111111111'), 'bad_length')
  assert.equal(v.checkCardNumber('4111111111111112'), 'bad_checksum')
})

test('checkExpiry', () => {
  assert.equal(v.checkExpiry('05/26', today), null)
  assert.equal(v.checkExpiry('04/26', today), 'expired')
  assert.equal(v.checkExpiry('12 / 2025', today), 'expired')
  assert.equal(v.checkExpiry('06/2026', today), null)
  assert.equal(v.checkExpiry('00/27', today), 'bad_month')
  assert.equal(v.checkExpiry('13/27', today), 'bad_month')
  assert.equal(v.checkExpiry('5/27', today), 'bad_format')
  assert.equal(v.checkExpiry('01/2046', today), null)
  assert.equal(v.checkExpiry('01/2047', today), 'too_far')
})

test('checkCvc', () => {
  assert.equal(v.checkCvc('123', '4111111111111111'), null)
  assert.equal(v.checkCvc('1234', '378282246310005'), null)
  assert.equal(v.checkCvc('123', '378282246310005'), 'bad_length')
  assert.equal(v.checkCvc('12a', '4111111111111111'), 'not_numeric')
  assert.equal(v.checkCvc('123', ''), null)
})

test('checkPostcode', () => {
  assert.equal(v.checkPostcode('00-950', 'PL'), null)
  assert.equal(v.checkPostcode('00950', 'PL'), 'bad_format')
  assert.equal(v.checkPostcode('12345-6789', 'US'), null)
  assert.equal(v.checkPostcode('12345-678', 'US'), 'bad_format')
  assert.equal(v.checkPostcode('sw1a 1aa', 'GB'), null)
  assert.equal(v.checkPostcode('', 'IE'), null)
  assert.equal(v.checkPostcode('', 'DE'), 'required')
  assert.equal(v.checkPostcode('anything', 'FR'), null)
})

test('validateForm', () => {
  const good = { number: '4111111111111111', expiry: '12/27', cvc: '123', postcode: '10115', country: 'DE' }
  assert.deepEqual(v.validateForm(good, today), { ok: true, errors: {} })
  assert.deepEqual(v.validateForm({ ...good, expiry: '01/20' }, today), { ok: false, errors: { expiry: 'expired' } })
  assert.deepEqual(v.validateForm({ ...good, postcode: '' }, today), { ok: false, errors: { postcode: 'required' } })
})
