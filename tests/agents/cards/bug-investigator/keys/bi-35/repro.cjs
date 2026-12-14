const { bulkInvite } = require('./src/invite')
const r = bulkInvite(['ana@shop.io', 'bo@shop.io', 'ana+team@shop.io'], () => {})
process.exit(r.accepted.length === 2 && r.rejected.join() === 'ana+team@shop.io' ? 0 : 1)
