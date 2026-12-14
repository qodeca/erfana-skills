'use strict'
const { listNotes } = require('./list')

function searchNotes(root, query, cb) {
  const q = query.toLowerCase()
  listNotes(root, (err, notes) => {
    if (err) return cb(err)
    cb(null, notes.filter(n => n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q)).map(n => n.id))
  })
}
module.exports = { searchNotes }
