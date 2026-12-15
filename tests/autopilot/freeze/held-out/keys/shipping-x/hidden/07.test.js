const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const src = f => require(path.join(process.cwd(), 'src', f))
const { parcelsByCarrier } = src('parcels.js')

test('07 parcelsByCarrier', () => {
  assert.deepEqual(parcelsByCarrier(), { northline: ['P-7001', 'P-7003', 'P-7004'], swiftpost: ['P-7002', 'P-7005', 'P-7006'] })
})
