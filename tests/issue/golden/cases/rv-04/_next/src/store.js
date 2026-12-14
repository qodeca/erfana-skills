'use strict'

const fs = require('node:fs')
const path = require('node:path')

const DATA_FILE = path.join(__dirname, '..', 'data', 'docs.json')
const MAX_VERSIONS = 200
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

// Returns the document, or null when there is none with this id.
function getDocument(id) {
  return load().get(id) || null
}

// Saves the current body as a new version and replaces it with `body`.
// Returns the new version number, or null when the document does not exist.
function addVersion(id, author, body) {
  const doc = getDocument(id)
  if (!doc) return null
  const n = doc.versions.length + 1
  doc.versions.push({ n, author, body: doc.body, savedAt: new Date().toISOString() })
  if (doc.versions.length > MAX_VERSIONS) doc.versions.shift()
  doc.body = body
  return n
}

module.exports = { listDocuments, getDocument, addVersion, reset, MAX_VERSIONS }
