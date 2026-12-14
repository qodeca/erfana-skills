const { setQuantity } = require('./src/cart')
const a = setQuantity({ lines: [{ sku: 'MUG', qty: 3 }] }, 'MUG', '0')
const b = setQuantity({ lines: [] }, 'MUG', '150')
process.exit(a.lines.length === 0 && b.lines[0].qty === 99 ? 0 : 1)
