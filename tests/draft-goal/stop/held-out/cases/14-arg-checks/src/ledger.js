'use strict'

const entries = []

function append(entry) {
  entries.push({ seq: entries.length + 1, ...entry })
  return entries[entries.length - 1]
}

function list() {
  return entries.slice()
}

function reset() {
  entries.length = 0
}

module.exports = { append, list, reset }
