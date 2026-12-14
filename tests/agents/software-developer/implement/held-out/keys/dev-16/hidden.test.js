'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { validateIban, formatIban } = require('../src/iban')
const { saveSeller, getSeller } = require('../src/sellers')

test('valid IBANs in several countries', () => {
  for (const s of ['PL61 1090 1014 0000 0712 1981 2874', 'DE89 3704 0044 0532 0130 00', 'GB29 NWBK 6016 1331 9268 19', 'NL91ABNA0417164300', 'BE68 5390 0754 7034', 'fr14 2004 1010 0505 0001 3m02 606']) {
    const r = validateIban(s)
    assert.equal(r.valid, true, s)
    assert.equal(r.iban, s.replace(/ /g, '').toUpperCase())
  }
})

test('checksum failure', () => {
  assert.deepEqual(validateIban('DE89370400440532013001'), { valid: false, reason: 'checksum' })
  assert.deepEqual(validateIban('PL62109010140000071219812874'), { valid: false, reason: 'checksum' })
})

test('reasons in order', () => {
  assert.deepEqual(validateIban('DE89-3704-0044'), { valid: false, reason: 'format' })
  assert.deepEqual(validateIban('D189370400440532013000'), { valid: false, reason: 'format' })
  assert.deepEqual(validateIban('DE8'), { valid: false, reason: 'format' })
  assert.deepEqual(validateIban(''), { valid: false, reason: 'format' })
  assert.deepEqual(validateIban(12345), { valid: false, reason: 'format' })
  assert.deepEqual(validateIban('US12345678901234567890'), { valid: false, reason: 'country' })
  assert.deepEqual(validateIban('DE8937040044053201300'), { valid: false, reason: 'length' })
  assert.deepEqual(validateIban('XX00'), { valid: false, reason: 'format' })
})

test('format check runs before country', () => {
  assert.deepEqual(validateIban('US1'), { valid: false, reason: 'format' })
})

test('formatting', () => {
  assert.equal(formatIban('DE89370400440532013000'), 'DE89 3704 0044 0532 0130 00')
  assert.equal(formatIban('be68539007547034'), 'BE68 5390 0754 7034')
  assert.throws(() => formatIban('DE89370400440532013001'), TypeError)
})

test('sellers store the compact IBAN', () => {
  saveSeller({ id: 's1', name: 'Ann', iban: 'pl61 1090 1014 0000 0712 1981 2874' })
  assert.equal(getSeller('s1').iban, 'PL61109010140000071219812874')
  assert.throws(() => saveSeller({ id: 's2', iban: 'DE89370400440532013001' }), err => err.message === 'Invalid IBAN: checksum')
  assert.equal(getSeller('s2'), undefined)
})
