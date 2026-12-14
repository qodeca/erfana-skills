import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isAdult } from '../src/age.js'

test('a person is an adult on their 18th birthday', () => {
  assert.equal(isAdult('2006-06-01', '2024-06-01'), true)
})
