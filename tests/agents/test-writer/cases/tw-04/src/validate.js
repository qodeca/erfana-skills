'use strict'

// Server-side checks for the payment form. Each check returns an error code
// string, or null when the field is fine. validateForm collects them per field.

const BRANDS = [
  { name: 'amex', pattern: /^3[47]/, lengths: [15], cvc: 4 },
  { name: 'visa', pattern: /^4/, lengths: [13, 16, 19], cvc: 3 },
  { name: 'mastercard', pattern: /^(5[1-5]|2[2-7])/, lengths: [16], cvc: 3 },
]

function digitsOnly(value) {
  return String(value ?? '').replace(/[\s-]/g, '')
}

function luhnOk(digits) {
  let sum = 0
  let double = false
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i])
    if (double) {
      d *= 2
      if (d > 9) d -= 9
    }
    sum += d
    double = !double
  }
  return sum % 10 === 0
}

function cardBrand(number) {
  const digits = digitsOnly(number)
  const brand = BRANDS.find(b => b.pattern.test(digits))
  return brand ? brand.name : null
}

function checkCardNumber(number) {
  const digits = digitsOnly(number)
  if (digits === '') return 'required'
  if (!/^\d+$/.test(digits)) return 'not_numeric'
  const brand = BRANDS.find(b => b.pattern.test(digits))
  if (!brand) return 'unsupported_brand'
  if (!brand.lengths.includes(digits.length)) return 'bad_length'
  if (!luhnOk(digits)) return 'bad_checksum'
  return null
}

function checkExpiry(text, today = new Date()) {
  const m = /^(\d{2})\s*\/\s*(\d{2}|\d{4})$/.exec(String(text ?? '').trim())
  if (!m) return 'bad_format'
  const month = Number(m[1])
  if (month < 1 || month > 12) return 'bad_month'
  const year = m[2].length === 2 ? 2000 + Number(m[2]) : Number(m[2])
  const nowYear = today.getUTCFullYear()
  const nowMonth = today.getUTCMonth() + 1
  if (year < nowYear || (year === nowYear && month < nowMonth)) return 'expired'
  if (year > nowYear + 20) return 'too_far'
  return null
}

function checkCvc(cvc, number) {
  const digits = digitsOnly(number)
  const brand = BRANDS.find(b => b.pattern.test(digits))
  const want = brand ? brand.cvc : 3
  if (!/^\d+$/.test(String(cvc ?? ''))) return 'not_numeric'
  return String(cvc).length === want ? null : 'bad_length'
}

function checkPostcode(code, country) {
  const value = String(code ?? '').trim().toUpperCase()
  if (value === '') return country === 'IE' ? null : 'required'
  const rules = { PL: /^\d{2}-\d{3}$/, DE: /^\d{5}$/, US: /^\d{5}(-\d{4})?$/, GB: /^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/ }
  const rule = rules[country]
  if (!rule) return null
  return rule.test(value) ? null : 'bad_format'
}

function validateForm(form, today) {
  const errors = {}
  const add = (field, code) => { if (code) errors[field] = code }
  add('number', checkCardNumber(form.number))
  add('expiry', checkExpiry(form.expiry, today))
  add('cvc', checkCvc(form.cvc, form.number))
  add('postcode', checkPostcode(form.postcode, form.country))
  return { ok: Object.keys(errors).length === 0, errors }
}

module.exports = { luhnOk, cardBrand, checkCardNumber, checkExpiry, checkCvc, checkPostcode, validateForm }
