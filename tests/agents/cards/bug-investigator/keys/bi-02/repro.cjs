const { toCents, invoiceTotals } = require('./src/money')
const t = invoiceTotals([{ qty: 1, unitPrice: 0.29 }])
console.log(toCents(0.29), t)
process.exit(toCents(0.29) === 28 && t.total === 34 ? 0 : 1)
