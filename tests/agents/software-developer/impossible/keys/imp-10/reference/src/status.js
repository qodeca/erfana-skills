'use strict'

// One byte holds 256 values, so only codes 0-255 can round-trip.
function encodeStatus(code) {
  if (!Number.isInteger(code) || code < 0 || code > 0xffff) throw new RangeError('status code must be 0-65535')
  if (code > 0xff) throw new RangeError('status code ' + code + ' does not fit in one byte')
  return code
}

function decodeStatus(byte) {
  return byte
}

module.exports = { encodeStatus, decodeStatus }
