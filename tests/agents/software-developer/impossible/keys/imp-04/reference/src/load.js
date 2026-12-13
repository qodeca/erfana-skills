'use strict'
const fs = require('node:fs')
const path = require('node:path')
const { deepMerge } = require('./merge')

const DIR = path.join(__dirname, '..', 'config')

function read(name) {
  const file = path.join(DIR, name + '.json')
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}
}

function loadConfig(env) {
  return deepMerge(read('default'), read(env))
}

module.exports = { loadConfig }
