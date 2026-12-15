'use strict'

const fsp = require('node:fs/promises')
const path = require('node:path')
const { app } = require('electron')

function dir() {
  return path.join(app.getPath('documents'), 'Field Reports')
}

async function list() {
  await fsp.mkdir(dir(), { recursive: true })
  return (await fsp.readdir(dir())).filter(f => f.endsWith('.html'))
}

async function save(name, html) {
  await fsp.mkdir(dir(), { recursive: true })
  const file = path.join(dir(), name)
  await fsp.writeFile(file, String(html), 'utf8')
  return file
}

module.exports = { list, save }
