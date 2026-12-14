const { setQuantity } = require('./src/cart')
const c = setQuantity({ lines: [{ sku: 'MUG', qty: 3 }] }, 'MUG', '0')
console.log(c.lines)
process.exit(c.lines.length === 1 && c.lines[0].qty === 1 ? 0 : 1)
