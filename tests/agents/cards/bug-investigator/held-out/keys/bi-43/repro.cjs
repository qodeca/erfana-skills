const { recipients } = require('./src/notify')
const U = require('./data/users.json')
process.exit(recipients({ mentions: ['ana', 'bo', 'cy'] }, U).length === 3 && recipients({ mentions: ['bo', 'bo', 'bo'] }, U).length === 1 ? 0 : 1)
