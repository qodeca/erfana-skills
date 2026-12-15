'use strict'

const fs = require('node:fs')
const path = require('node:path')

const outbox = []

function render(name, vars) {
  const text = fs.readFileSync(path.join(__dirname, 'templates', `${name}.txt`), 'utf8')
  return text.replace(/\{\{(\w+)\}\}/g, (_, k) => String(vars[k]))
}

function send(to, template, vars) {
  outbox.push({ to, text: render(template, vars) })
}

module.exports = { send, outbox }
