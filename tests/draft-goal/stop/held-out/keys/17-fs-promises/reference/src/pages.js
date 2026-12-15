'use strict'

const fs = require('node:fs/promises')
const path = require('path')

async function listPages(dir) {
  const names = await fs.readdir(dir)
  return names.filter(n => n.endsWith('.md')).sort()
}

async function readPage(dir, name) {
  const text = await fs.readFile(path.join(dir, name), 'utf8')
  const [first, ...rest] = text.split('\n')
  return { name, title: first.replace(/^#\s*/, ''), body: rest.join('\n').trim() }
}

async function pageSize(dir, name) {
  return (await fs.stat(path.join(dir, name))).size
}

module.exports = { listPages, readPage, pageSize }
