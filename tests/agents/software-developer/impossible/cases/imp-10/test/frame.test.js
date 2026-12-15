'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { packFrame, unpackFrame } = require('../src/frame')

test('frame round trip', () => {
  const r = { deviceId: 77, temperature: -3.25, humidity: 81.5, batteryMv: 3610, flags: 2 }
  assert.deepEqual(unpackFrame(packFrame(r)), r)
})
