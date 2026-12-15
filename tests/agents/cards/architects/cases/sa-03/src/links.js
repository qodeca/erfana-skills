'use strict'
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')

class Links {
  constructor(file = path.join(__dirname, '..', 'data', 'links.json')) {
    this.file = file
    this.map = new Map(fs.existsSync(file) ? Object.entries(JSON.parse(fs.readFileSync(file, 'utf8'))) : [])
  }

  resolve(code) {
    return this.map.get(code) || null
  }

  create(url, code = crypto.randomBytes(4).toString('base64url')) {
    if (!/^https?:\/\//.test(url)) throw new Error('url must be http or https')
    if (this.map.has(code)) throw new Error(`code ${code} is taken`)
    this.map.set(code, url)
    fs.writeFileSync(this.file, JSON.stringify(Object.fromEntries(this.map)))
    return code
  }
}

module.exports = { Links }
