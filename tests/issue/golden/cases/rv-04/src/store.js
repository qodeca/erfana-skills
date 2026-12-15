'use strict'

const fs = require('node:fs')
const path = require('node:path')
const { NotFoundError } = require('./errors')

const DATA_FILE = path.join(__dirname, '..', 'data', 'docs.json')
let docs = null

function toMap(list) {
  return new Map(list.map(d => [d.id, { ...d, versions: d.versions || [] }]))
}

function load() {
  if (!docs) docs = toMap(JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')))
  return docs
}

// Replaces the stored documents; used by tests.
function reset(list) {
  docs = toMap(list)
}

function listDocuments() {
  return [...load().values()].map(({ id, title, owner }) => ({ id, title, owner }))
}

function getDocument(id) {
  const doc = load().get(id)
  if (!doc) throw new NotFoundError(`document ${id} not found`)
  return doc
}

module.exports = { listDocuments, getDocument, reset }
