const test = require('node:test')
const assert = require('node:assert/strict')
const { parseRange, coalesce, responseHeaders, MAX_RANGES } = require('../src/range.js')

test('non-byte or missing headers mean the whole file', () => {
  assert.deepEqual(parseRange(undefined, 100), { status: 200 })
  assert.deepEqual(parseRange('items=0-5', 100), { status: 200 })
  assert.deepEqual(parseRange('bytes 0-5', 100), { status: 200 })
  assert.deepEqual(parseRange('bytes=-', 100), { status: 200 })
  assert.deepEqual(parseRange('bytes=a-b', 100), { status: 200 })
  assert.deepEqual(parseRange('bytes=9-3', 100), { status: 200 })
})

test('single ranges', () => {
  assert.deepEqual(parseRange('Bytes=0-9', 100), { status: 206, ranges: [{ start: 0, end: 9 }] })
  assert.deepEqual(parseRange('bytes=5-5', 100), { status: 206, ranges: [{ start: 5, end: 5 }] })
  assert.deepEqual(parseRange('bytes=90-', 100), { status: 206, ranges: [{ start: 90, end: 99 }] })
  assert.deepEqual(parseRange('bytes=50-999', 100), { status: 206, ranges: [{ start: 50, end: 99 }] })
  assert.deepEqual(parseRange('bytes=-10', 100), { status: 206, ranges: [{ start: 90, end: 99 }] })
  assert.deepEqual(parseRange('bytes=-500', 100), { status: 206, ranges: [{ start: 0, end: 99 }] })
})

test('unsatisfiable ranges', () => {
  assert.deepEqual(parseRange('bytes=100-', 100), { status: 416 })
  assert.deepEqual(parseRange('bytes=-0', 100), { status: 416 })
  assert.deepEqual(parseRange('bytes=-0, 0-9', 100), { status: 206, ranges: [{ start: 0, end: 9 }] })
})

test('range count limit', () => {
  const ten = Array.from({ length: MAX_RANGES }, (_, i) => `${i * 10}-${i * 10 + 1}`).join(',')
  assert.equal(parseRange(`bytes=${ten}`, 1000).status, 206)
  assert.deepEqual(parseRange(`bytes=${ten},500-501`, 1000), { status: 416 })
})

test('coalesce', () => {
  assert.deepEqual(coalesce([{ start: 500, end: 599 }, { start: 0, end: 99 }]), [{ start: 0, end: 99 }, { start: 500, end: 599 }])
  assert.deepEqual(coalesce([{ start: 0, end: 99 }, { start: 100, end: 199 }]), [{ start: 0, end: 199 }])
  assert.deepEqual(coalesce([{ start: 0, end: 499 }, { start: 100, end: 200 }]), [{ start: 0, end: 499 }])
  assert.deepEqual(coalesce([{ start: 0, end: 9 }, { start: 11, end: 20 }]), [{ start: 0, end: 9 }, { start: 11, end: 20 }])
})

test('responseHeaders', () => {
  assert.deepEqual(responseHeaders({ status: 416 }, 100), { 'Content-Range': 'bytes */100' })
  assert.deepEqual(responseHeaders({ status: 200 }, 100, 'text/plain'), { 'Content-Length': '100', 'Content-Type': 'text/plain', 'Accept-Ranges': 'bytes' })
  assert.deepEqual(responseHeaders({ status: 206, ranges: [{ start: 10, end: 19 }] }, 100), {
    'Content-Length': '10', 'Content-Range': 'bytes 10-19/100', 'Content-Type': 'application/octet-stream',
  })
  assert.match(responseHeaders({ status: 206, ranges: [{ start: 0, end: 1 }, { start: 5, end: 6 }] }, 100)['Content-Type'], /^multipart\/byteranges/)
})
