'use strict'
const fs = require('fs')
const path = require('path')
const { listNotes } = require('./list')

function backupNotes(root, dest, cb) {
  listNotes(root, (err, notes) => {
    if (err) return cb(err)
    const file = path.join(dest, `backup-${notes.length}.json`)
    fs.writeFile(file, JSON.stringify(notes, null, 2), e => (e ? cb(e) : cb(null, file)))
  })
}
module.exports = { backupNotes }
