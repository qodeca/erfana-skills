'use strict'
const fs = require('fs')
const { readNote } = require('./read')

function listNotes(root, cb) {
  fs.readdir(root, (err, names) => {
    if (err) return cb(err)
    const ids = names.filter(n => n.endsWith('.md')).map(n => n.slice(0, -3)).sort()
    const notes = []
    let pending = ids.length
    if (pending === 0) return cb(null, [])
    let failed = false
    ids.forEach((id, i) => {
      readNote(root, id, (e, note) => {
        if (failed) return
        if (e) { failed = true; return cb(e) }
        notes[i] = note
        if (--pending === 0) cb(null, notes)
      })
    })
  })
}
module.exports = { listNotes }
