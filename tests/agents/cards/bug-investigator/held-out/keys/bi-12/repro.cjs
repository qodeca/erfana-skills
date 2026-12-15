const { tabHandlers } = require('./src/tabs')
const seen = []
tabHandlers(['Orders', 'Stock'], t => seen.push(t)).forEach(h => h())
console.log(seen)
process.exit(seen.every(t => t === undefined) ? 0 : 1)
