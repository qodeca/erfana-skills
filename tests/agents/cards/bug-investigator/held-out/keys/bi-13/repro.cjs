const { recipients } = require('./src/notify')
const r = recipients({ mentions: ['ana', 'bo', 'cy'] }, require('./data/users.json'))
console.log(r.map(u => u.name))
process.exit(r.length === 1 ? 0 : 1)
