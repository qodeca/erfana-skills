'use strict'
const fs = require('fs')
const { notePath } = require('./paths')

function readNote(root, id, cb) {
  fs.readFile(notePath(root, id), 'utf8', (err, text) => {
    if (err) return cb(err.code === 'ENOENT' ? new Error(`no note ${id}`) : err)
    const [first, ...rest] = text.split('\n')
    cb(null, { id, title: first.replace(/^#\s*/, ''), body: rest.join('\n').trim() })
  })
}
module.exports = { readNote }
