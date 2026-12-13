import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseCsv } from '../src/csv.js'

test('the error names the line of the bad row', () => {
  assert.throws(() => parseCsv('a,b\n1,2\n3'), /^Error: row 3: expected 2 fields, got 1$/)
})
