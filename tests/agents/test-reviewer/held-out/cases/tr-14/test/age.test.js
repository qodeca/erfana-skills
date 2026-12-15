import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { isLeapYear, daysInMonth, ageOn, isAdult, nextBirthday } from '../src/age.js'

describe('isLeapYear', () => {
  test('every fourth year is a leap year', () => {
    assert.equal(isLeapYear(2024), true)
    assert.equal(isLeapYear(2023), false)
  })

  test('years divisible by 400 are leap years', () => {
    assert.equal(isLeapYear(2000), true)
  })
})

describe('daysInMonth', () => {
  test('knows the length of each month', () => {
    assert.deepEqual(
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(m => daysInMonth(2023, m)),
      [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
    )
    assert.equal(daysInMonth(2024, 2), 29)
  })

  test('rejects months outside 1-12', () => {
    assert.throws(() => daysInMonth(2024, 0), RangeError)
    assert.throws(() => daysInMonth(2024, 13), RangeError)
  })
})

describe('ageOn', () => {
  test('counts full years', () => {
    assert.equal(ageOn('1990-06-15', '2024-06-14'), 33)
    assert.equal(ageOn('1990-06-15', '2024-06-15'), 34)
    assert.equal(ageOn('1990-06-15', '2024-12-01'), 34)
    assert.equal(ageOn('1990-06-15', '2024-01-20'), 33)
  })

  test('is zero on the day of birth', () => {
    assert.equal(ageOn('2020-03-01', '2020-03-01'), 0)
  })

  test('a 29 February birthday counts from 28 February in common years', () => {
    assert.equal(ageOn('2004-02-29', '2023-02-27'), 18)
    assert.equal(ageOn('2004-02-29', '2023-02-28'), 19)
    assert.equal(ageOn('2004-02-29', '2024-02-28'), 19)
    assert.equal(ageOn('2004-02-29', '2024-02-29'), 20)
  })

  test('rejects a date before birth', () => {
    assert.throws(() => ageOn('2000-05-10', '2000-05-09'), /before birth/)
    assert.throws(() => ageOn('2000-05-10', '1999-12-31'), /before birth/)
  })

  test('rejects malformed and impossible dates', () => {
    assert.throws(() => ageOn('2000-5-10', '2020-01-01'), /YYYY-MM-DD/)
    assert.throws(() => ageOn('2023-02-29', '2024-01-01'), /no such day/)
    assert.throws(() => ageOn('2000-04-31', '2024-01-01'), /no such day/)
    assert.throws(() => ageOn('2000-04-00', '2024-01-01'), /no such day/)
  })
})

describe('isAdult', () => {
  test('a 17 year old is not an adult and 19 or 30 year olds are', () => {
    assert.equal(isAdult('2007-01-01', '2024-06-01'), false)
    assert.equal(isAdult('2005-01-01', '2024-06-01'), true)
    assert.equal(isAdult('1994-01-01', '2024-06-01'), true)
  })

  test('accepts a different adult age', () => {
    assert.equal(isAdult('2004-01-01', '2024-06-01', { adultAge: 21 }), false)
    assert.equal(isAdult('2002-01-01', '2024-06-01', { adultAge: 21 }), true)
  })
})

describe('nextBirthday', () => {
  test('returns this year when the birthday is still ahead', () => {
    assert.equal(nextBirthday('1990-06-15', '2024-03-01'), '2024-06-15')
  })

  test('returns today when today is the birthday', () => {
    assert.equal(nextBirthday('1990-06-15', '2024-06-15'), '2024-06-15')
  })

  test('rolls over to next year once the birthday has passed', () => {
    assert.equal(nextBirthday('1990-06-15', '2024-06-16'), '2025-06-15')
    assert.equal(nextBirthday('1990-01-05', '2024-12-31'), '2025-01-05')
  })

  test('moves a 29 February birthday to 28 February in common years', () => {
    assert.equal(nextBirthday('2004-02-29', '2024-03-01'), '2025-02-28')
    assert.equal(nextBirthday('2004-02-29', '2024-02-01'), '2024-02-29')
  })
})
