import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { monthlyPayment, schedule, totalInterest } from '../src/loan.js'

describe('monthlyPayment', () => {
  test('matches the standard annuity formula', () => {
    assert.equal(monthlyPayment(10000, 6, 12), 860.66)
    assert.equal(monthlyPayment(250000, 4.5, 360), 1266.71)
  })

  test('splits the principal evenly at zero interest', () => {
    assert.equal(monthlyPayment(1200, 0, 12), 100)
    assert.equal(monthlyPayment(1000, 0, 3), 333.33)
  })

  test('rejects a non-positive principal', () => {
    assert.throws(() => monthlyPayment(0, 5, 12), /principal/)
    assert.throws(() => monthlyPayment(-100, 5, 12), /principal/)
  })

  test('rejects a bad term', () => {
    assert.throws(() => monthlyPayment(1000, 5, 0), /months/)
    assert.throws(() => monthlyPayment(1000, 5, 6.5), /months/)
  })
})

describe('schedule', () => {
  test('has one row per month and pays the loan off', () => {
    const rows = schedule(10000, 6, 12)
    assert.equal(rows.length, 12)
    assert.deepEqual(rows[0], { n: 1, payment: 860.66, interest: 50, principal: 810.66, balance: 9189.34 })
    const last = rows.at(-1)
    assert.ok(Math.abs(last.payment - 860.66) < 1)
  })

  test('balances fall every month', () => {
    const rows = schedule(10000, 6, 12)
    for (let i = 1; i < rows.length; i++) assert.ok(rows[i].balance < rows[i - 1].balance)
  })

  test('an extra payment shortens the loan', () => {
    const rows = schedule(10000, 6, 12, { extraPayment: 500 })
    assert.equal(rows.length, 8)
    assert.equal(rows.at(-1).balance, 0)
    assert.equal(totalInterest(rows), 214.66)
  })

  test('works at zero interest', () => {
    const rows = schedule(1200, 0, 12)
    assert.equal(rows.length, 12)
    assert.ok(rows.every(r => r.interest === 0 && r.payment === 100))
  })
})

describe('totalInterest', () => {
  test('sums the interest column', () => {
    assert.equal(totalInterest(schedule(10000, 6, 12)), 327.96)
    assert.equal(totalInterest([]), 0)
  })
})
