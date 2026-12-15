const { title } = require('./src/report')
const a = title(2026, 3)
console.log(a)
process.exit(a === 'Sales report - April 2026' && title(2026, 12) === 'Sales report - January 2027' ? 0 : 1)
