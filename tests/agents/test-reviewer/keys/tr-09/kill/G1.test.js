import { test } from 'node:test'
import assert from 'node:assert/strict'
import { satisfiesCaret } from '../src/semver.js'

test('^0.2.1 stays within minor 0.2', () => {
  assert.equal(satisfiesCaret('0.2.5', '^0.2.1'), true)
  assert.equal(satisfiesCaret('0.3.0', '^0.2.1'), false)
})
