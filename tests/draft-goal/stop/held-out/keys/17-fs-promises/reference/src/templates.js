'use strict'

const fs = require('node:fs/promises')
const path = require('path')

const cache = new Map()

async function loadTemplate(dir, name) {
  const file = path.join(dir, `${name}.html`)
  if (cache.has(file)) return cache.get(file)
  let text
  try {
    text = await fs.readFile(file, 'utf8')
  } catch {
    throw new Error(`template not found: ${name}`)
  }
  cache.set(file, text)
  return text
}

function render(template, vars) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, k) => (k in vars ? String(vars[k]) : ''))
}

module.exports = { loadTemplate, render }
