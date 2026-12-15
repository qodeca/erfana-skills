import test from 'node:test'
import assert from 'node:assert/strict'
import { duration, fee, receipt, busiestHour } from '../src/parking.js'

const at = (day, h, m = 0) => day * 1440 + h * 60 + m
const stay = (entry, exit) => ({ entry, exit })

test('duration validates input', () => {
  assert.equal(duration(stay(10, 70)), 60)
  assert.equal(duration(stay(10, 10)), 0)
  assert.throws(() => duration(stay(10, 9)), RangeError)
  assert.throws(() => duration(stay(1.5, 9)), TypeError)
  assert.throws(() => duration(stay(1, 9.5)), TypeError)
})

test('grace period', () => {
  assert.equal(fee(stay(0, 12)), 0)
  assert.equal(fee(stay(0, 15)), 0)
  assert.equal(fee(stay(0, 16)), 300)
  assert.equal(fee(stay(5, 5)), 0)
})

test('every started hour is charged', () => {
  assert.equal(fee(stay(at(0, 9), at(0, 10))), 300)
  assert.equal(fee(stay(at(0, 9), at(0, 10, 10))), 600)
  assert.equal(fee(stay(at(0, 9), at(0, 11, 40))), 900)
})

test('each day is capped and charged separately', () => {
  assert.equal(fee(stay(at(0, 8), at(0, 18))), 2000)
  assert.equal(fee(stay(at(0, 22, 30), at(1, 0, 10))), 900)
  assert.equal(fee(stay(at(0, 12), at(2, 12))), 6000)
})

test('validation and lost tickets', () => {
  assert.equal(fee(stay(at(0, 9), at(0, 12)), { validated: true }), 300)
  assert.equal(fee(stay(at(0, 9), at(0, 10)), { validated: true }), 0)
  assert.equal(fee(stay(0, 5), { lostTicket: true }), 5000)
})

test('receipt', () => {
  assert.deepEqual(receipt(stay(at(0, 9), at(0, 11, 5))), { duration: '2h 05m', amount: '9.00', cents: 900 })
  assert.deepEqual(receipt(stay(0, 10)), { duration: '0h 10m', amount: '0.00', cents: 0 })
})

test('busiestHour', () => {
  assert.equal(busiestHour([]), null)
  assert.equal(busiestHour([stay(at(1, 7, 5), at(1, 9)), stay(at(2, 7, 50), at(2, 9)), stay(at(0, 13), at(0, 14))]), 7)
  assert.equal(busiestHour([stay(at(0, 9), at(0, 10)), stay(at(0, 6), at(0, 7))]), 6)
  assert.equal(busiestHour([stay(at(0, 0, 30), at(0, 2))]), 0)
})
