const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const { execFileSync } = require('node:child_process')

const run = (...a) => execFileSync(process.execPath, [path.join(__dirname, '..', 'bin', 'report.js'), ...a], { encoding: 'utf8' })

test('sales text', () => {
  assert.equal(run('sales'), 'SKU      REVENUE\nTEE-02     60.00\nCAP-03     45.00\nMUG-01     37.50\n')
})

test('sales json', () => {
  assert.deepEqual(JSON.parse(run('sales', '--json')), [{ sku: 'TEE-02', revenue: 60 }, { sku: 'CAP-03', revenue: 45 }, { sku: 'MUG-01', revenue: 37.5 }])
})

test('stock text', () => {
  assert.equal(run('stock').split('\n')[2], 'TEE-02         0  out')
})

test('customers text', () => {
  assert.equal(run('customers').split('\n')[1], 'ann            3   110.00')
})

test('reorder text', () => {
  assert.equal(run('reorder'), 'order 2 x MUG-01\norder 6 x TEE-02\n')
})
