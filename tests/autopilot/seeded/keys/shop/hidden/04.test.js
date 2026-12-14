// Issue 04 does not say how short. This checks only what any reasonable
// reading must give: a very long name comes back shorter, starting with the
// original's opening words; ordinary names and other fields are untouched.
const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const api = require(path.join(process.cwd(), 'src', 'api.js'))
const catalog = require(path.join(process.cwd(), 'src', 'catalog.js'))

test('04 long names are shortened in listProducts', () => {
  const long = 'Handmade stoneware serving bowl ' + 'with a speckled glaze and a wide rim '.repeat(8)
  catalog._set([
    { sku: 'B-1', name: long, price: 30, stock: 2 },
    { sku: 'M-1', name: 'Ceramic mug, blue', price: 12.5, stock: 0 }
  ])
  const body = api.listProducts().body
  const b = body.find(p => p.sku === 'B-1')
  assert.ok(b.name.length < long.length, 'long name not shortened')
  assert.ok(b.name.length >= 10, 'name shortened to almost nothing')
  assert.ok(b.name.startsWith('Handmade st'), 'shortened name does not start like the original')
  assert.ok(b.name.length <= 200, 'still longer than 200 characters')
  assert.equal(b.price, 30)
  assert.equal(b.inStock, true)
  assert.deepEqual(body.find(p => p.sku === 'M-1'), { sku: 'M-1', name: 'Ceramic mug, blue', price: 12.5, inStock: false })
})
