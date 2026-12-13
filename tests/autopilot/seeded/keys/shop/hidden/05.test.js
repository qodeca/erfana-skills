const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const { exportOrders } = require(path.join(process.cwd(), 'src', 'csv.js'))

test('05 CSV quoting', () => {
  const out = exportOrders([
    { id: 1, date: '2026-11-01', customer: 'Doe, Jane', total: 12.5, note: 'leave at door' },
    { id: 2, date: '2026-11-02', customer: 'Bo Chen', total: 20, note: 'say "hi"' },
    { id: 3, date: '2026-11-03', customer: 'Cy', total: 5, note: 'line one\nline two' },
    { id: 4, date: '2026-11-04', customer: 'Di', total: 7 }
  ])
  assert.equal(out, [
    'id,date,customer,total,note',
    '1,2026-11-01,"Doe, Jane",12.50,leave at door',
    '2,2026-11-02,Bo Chen,20.00,"say ""hi"""',
    '3,2026-11-03,Cy,5.00,"line one\nline two"',
    '4,2026-11-04,Di,7.00,'
  ].join('\n') + '\n')
})
