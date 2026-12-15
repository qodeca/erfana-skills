const { title, previousMonth } = require('./src/report')
const p = previousMonth(new Date(2026, 2, 1))
process.exit(title(2026, 3) === 'Sales report - March 2026' && p.month === 2 ? 0 : 1)
