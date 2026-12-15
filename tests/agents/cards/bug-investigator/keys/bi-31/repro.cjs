const { paginate } = require('./src/paginate')
const items = Array.from({ length: 25 }, (_, i) => ({ id: i + 1 }))
let threw = false
try { paginate(items, 0, 10) } catch (e) { threw = e instanceof RangeError }
const p1 = paginate(items, 1, 10).map(i => i.id)
process.exit(threw && p1.length === 10 && p1[9] === 10 ? 0 : 1)
