const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const src = f => require(path.join(process.cwd(), 'src', f))
const { byStatus } = src('applicants.js')

test('06 byStatus ignores case', () => {
  assert.deepEqual(byStatus('approved').map(a => a.id), ['A-301', 'A-304'])
  assert.deepEqual(byStatus('PENDING').map(a => a.id), ['A-302', 'A-305'])
  assert.deepEqual(byStatus('Declined').map(a => a.id), ['A-303'])
  assert.deepEqual(byStatus('closed'), [])
})
