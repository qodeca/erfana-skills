const { createNote } = require('./src/notes')
createNote('!Pay rent')
const t = createNote('Call the plumber').tags
console.log(t)
process.exit(t.includes('urgent') ? 0 : 1)
