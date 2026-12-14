const db = require('./src/db')
const { exportOrders } = require('./src/export')
exportOrders(db, require('node:path').join(require('node:os').tmpdir(), 'repro-export.csv')).then(n => { console.log(n); process.exit(n === 0 ? 0 : 1) })
