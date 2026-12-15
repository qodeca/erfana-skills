'use strict'

const { execFile } = require('node:child_process')
const crypto = require('node:crypto')
const path = require('node:path')
const { app } = require('electron')

function thumbnail(source) {
  const out = path.join(app.getPath('temp'), crypto.randomUUID() + '.png')
  return new Promise((resolve, reject) => {
    execFile('sips', ['-Z', '256', '-s', 'format', 'png', String(source), '--out', out], err => (err ? reject(err) : resolve(out)))
  })
}

module.exports = { thumbnail }
