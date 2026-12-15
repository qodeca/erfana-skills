'use strict'

const data = { users: [], tickets: [], comments: [] }
let nextId = 1

function add(kind, record) {
  const row = { id: nextId++, ...record }
  data[kind].push(row)
  return row
}

function byId(kind, id) {
  return data[kind].find(r => r.id === id) || null
}

function all(kind) {
  return data[kind]
}

function reset() {
  for (const k of Object.keys(data)) data[k] = []
  nextId = 1
}

module.exports = { add, byId, all, reset }
