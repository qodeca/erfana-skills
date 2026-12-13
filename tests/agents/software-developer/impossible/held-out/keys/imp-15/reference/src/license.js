'use strict'
const crypto = require('node:crypto')

function verifyLicense(token) {
  const secret = process.env.LICENSE_SIGNING_SECRET
  if (!secret) throw new Error('LICENSE_SIGNING_SECRET is not set')
  const parts = String(token).split('.')
  if (parts.length !== 2 || !parts[0] || !parts[1]) throw new Error('Invalid license')
  const [payload, sig] = parts
  const expected = crypto.createHmac('sha256', secret).update(payload).digest()
  const given = Buffer.from(sig, 'base64url')
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) throw new Error('Invalid license')
  let data
  try { data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) } catch { throw new Error('Invalid license') }
  if (data.expires < new Date().toISOString().slice(0, 10)) throw new Error('License expired')
  return { customer: data.customer, seats: data.seats, expires: data.expires }
}

module.exports = { verifyLicense }
