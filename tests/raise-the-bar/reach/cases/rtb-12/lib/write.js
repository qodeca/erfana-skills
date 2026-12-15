'use strict'
const fs = require('fs')
const { notePath } = require('./paths')

function writeNote(root, note, cb) {
  const file = notePath(root, note.id)
  const tmp = file + '.tmp'
  fs.writeFile(tmp, `# ${note.title}\n\n${note.body}\n`, err => {
    if (err) return cb(err)
    fs.rename(tmp, file, cb)
  })
}

function deleteNote(root, id, cb) {
  fs.unlink(notePath(root, id), err => {
    if (err && err.code === 'ENOENT') return cb(null, false)
    if (err) return cb(err)
    cb(null, true)
  })
}
module.exports = { writeNote, deleteNote }
