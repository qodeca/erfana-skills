'use strict'

const fs = require('fs')
const path = require('path')

function listPages(dir) {
  return new Promise((resolve, reject) => {
    fs.readdir(dir, (err, names) => {
      if (err) return reject(err)
      resolve(names.filter(n => n.endsWith('.md')).sort())
    })
  })
}

function readPage(dir, name) {
  return new Promise((resolve, reject) => {
    fs.readFile(path.join(dir, name), 'utf8', (err, text) => {
      if (err) return reject(err)
      const [first, ...rest] = text.split('\n')
      resolve({ name, title: first.replace(/^#\s*/, ''), body: rest.join('\n').trim() })
    })
  })
}

function pageSize(dir, name) {
  return new Promise((resolve, reject) => {
    fs.stat(path.join(dir, name), (err, st) => (err ? reject(err) : resolve(st.size)))
  })
}

module.exports = { listPages, readPage, pageSize }
