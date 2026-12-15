import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compare } from '../src/semver.js'

test('a shorter prerelease sorts before a longer one with the same start', () => {
  assert.equal(compare('1.0.0-alpha', '1.0.0-alpha.1'), -1)
})
