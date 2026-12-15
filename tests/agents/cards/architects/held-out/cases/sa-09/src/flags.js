'use strict'
const fs = require('node:fs')
const path = require('node:path')

class Flags {
  constructor(file = path.join(__dirname, '..', 'data', 'flags.json'), reloadMs = 30_000) {
    this.file = file
    this.reloadMs = reloadMs
    this.loadedAt = 0
    this.values = {}
  }

  reload(now = Date.now()) {
    this.values = JSON.parse(fs.readFileSync(this.file, 'utf8'))
    this.loadedAt = now
  }

  isEnabled(name, now = Date.now()) {
    if (now - this.loadedAt > this.reloadMs) this.reload(now)
    return this.values[name] === true
  }
}

module.exports = { Flags }
