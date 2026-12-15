const { createNote } = require('./src/notes')
createNote('!Pay rent')
const t = createNote('Call the plumber').tags
process.exit(t.length === 1 && t[0] === 'inbox' ? 0 : 1)
