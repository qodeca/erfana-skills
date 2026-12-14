import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isLeapYear } from '../src/age.js'

test('century years not divisible by 400 are common years', () => {
  assert.equal(isLeapYear(1900), false)
})
