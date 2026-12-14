const { invoiceTotals, toCents } = require('./src/money')
const t = invoiceTotals([{ qty: 3, unitPrice: 0.33 }])
console.log(t)
process.exit(t.net === 99 && t.vat === 23 && toCents(0.29) === 29 ? 0 : 1)
