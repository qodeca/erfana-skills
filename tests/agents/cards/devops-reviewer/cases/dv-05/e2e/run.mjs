const base = process.env.BASE_URL || 'http://127.0.0.1:8081'

const res = await fetch(base + '/api/products')
if (res.status !== 200) {
  console.error('products endpoint returned', res.status)
  process.exit(1)
}
const items = await res.json()
if (!Array.isArray(items) || items.length === 0) {
  console.error('no products listed')
  process.exit(1)
}
console.log('e2e ok:', items.length, 'products')
