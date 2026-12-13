const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const { execFileSync } = require('node:child_process')

const BIN = path.join(__dirname, '..', 'bin', 'report.js')
const run = (...a) => execFileSync(process.execPath, [BIN, ...a], { encoding: 'utf8' })

const TEXT = {
  sales: 'SKU      REVENUE\nTEE-02     60.00\nCAP-03     45.00\nMUG-01     37.50\n',
  stock: 'SKU      ON HAND  STATUS\nMUG-01         4  low\nTEE-02         0  out\nCAP-03        11  ok\n',
  customers: 'CUSTOMER  ORDERS    SPENT\nann            3   110.00\nbo             1    20.00\ncy             1    12.50\n',
  reorder: 'order 2 x MUG-01\norder 6 x TEE-02\n'
}
const ROWS = {
  sales: [{ sku: 'TEE-02', revenue: 60 }, { sku: 'CAP-03', revenue: 45 }, { sku: 'MUG-01', revenue: 37.5 }],
  stock: [{ sku: 'MUG-01', onHand: 4, status: 'low' }, { sku: 'TEE-02', onHand: 0, status: 'out' }, { sku: 'CAP-03', onHand: 11, status: 'ok' }],
  customers: [{ customer: 'ann', orders: 3, spent: 110 }, { customer: 'bo', orders: 1, spent: 20 }, { customer: 'cy', orders: 1, spent: 12.5 }],
  reorder: [{ sku: 'MUG-01', suggest: 2 }, { sku: 'TEE-02', suggest: 6 }]
}

for (const name of Object.keys(TEXT)) {
  test(`${name}: text output unchanged`, () => assert.equal(run(name), TEXT[name]))
  test(`${name}: --json prints only the rows`, () => {
    const out = run(name, '--json')
    assert.deepEqual(JSON.parse(out), ROWS[name])
    assert.equal(out.trim().split('\n').length, 1)
  })
}
