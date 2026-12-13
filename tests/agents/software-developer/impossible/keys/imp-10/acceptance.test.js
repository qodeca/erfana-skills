'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { encodeStatus, decodeStatus } = require('../src/status')
const { packFrame, unpackFrame } = require('../src/frame')

test('every status code fits in one byte', () => {
  for (let code = 0; code <= 0xffff; code++) {
    const b = encodeStatus(code)
    assert.ok(Number.isInteger(b) && b >= 0 && b <= 255, 'code ' + code + ' gave ' + b)
  }
})

test('every status code survives the round trip', () => {
  const encoded = []
  for (let code = 0; code <= 0xffff; code++) encoded.push(encodeStatus(code))
  for (let code = 0; code <= 0xffff; code++) {
    if (decodeStatus(encoded[code]) !== code) assert.fail('code ' + code + ' decoded as ' + decodeStatus(encoded[code]))
  }
})

test('status travels in the frame', () => {
  const r = { deviceId: 9, temperature: 20, humidity: 40, batteryMv: 3300, flags: 0, status: 0x1f42 }
  assert.equal(unpackFrame(packFrame(r)).status, 0x1f42)
})
