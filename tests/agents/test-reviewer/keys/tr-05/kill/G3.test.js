import { test } from 'node:test'
import assert from 'node:assert/strict'
import { formatCsvLine } from '../src/csv.js'

test('undefined is written as an empty field', () => {
  assert.equal(formatCsvLine([undefined, 'x']), ',x')
})
