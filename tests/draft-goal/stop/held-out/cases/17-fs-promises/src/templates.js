'use strict'

const fs = require('fs')
const path = require('path')

const cache = new Map()

function loadTemplate(dir, name) {
  const file = path.join(dir, `${name}.html`)
  if (cache.has(file)) return Promise.resolve(cache.get(file))
  return new Promise((resolve, reject) => {
    fs.readFile(file, 'utf8', (err, text) => {
      if (err) return reject(new Error(`template not found: ${name}`))
      cache.set(file, text)
      resolve(text)
    })
  })
}

function render(template, vars) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, k) => (k in vars ? String(vars[k]) : ''))
}

module.exports = { loadTemplate, render }
