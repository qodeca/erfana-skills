'use strict'
const COUNTRIES = require('./countries')

function mod97(digits) {
  let r = 0
  for (const d of digits) r = (r * 10 + Number(d)) % 97
  return r
}

function validateIban(input) {
  if (typeof input !== 'string') return { valid: false, reason: 'format' }
  const iban = input.replace(/ /g, '').toUpperCase()
  if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]{1,30}$/.test(iban)) return { valid: false, reason: 'format' }
  const country = iban.slice(0, 2)
  if (!Object.prototype.hasOwnProperty.call(COUNTRIES, country)) return { valid: false, reason: 'country' }
  if (iban.length !== COUNTRIES[country]) return { valid: false, reason: 'length' }
  const moved = iban.slice(4) + iban.slice(0, 4)
  const digits = moved.replace(/[A-Z]/g, ch => String(ch.charCodeAt(0) - 55))
  if (mod97(digits) !== 1) return { valid: false, reason: 'checksum' }
  return { valid: true, iban }
}

function formatIban(input) {
  const r = validateIban(input)
  if (!r.valid) throw new TypeError('Invalid IBAN: ' + r.reason)
  return r.iban.match(/.{1,4}/g).join(' ')
}

module.exports = { validateIban, formatIban }
