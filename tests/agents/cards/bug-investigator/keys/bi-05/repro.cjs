const { bulkInvite } = require('./src/invite')
const r = bulkInvite(['ana@shop.io', 'bo@shop.io', 'cy@shop.io', 'dev@shop.io'], () => {})
console.log(r)
process.exit(r.rejected.join() === 'bo@shop.io,dev@shop.io' ? 0 : 1)
