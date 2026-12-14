'use strict'

const { getDocument } = require('../store')
const { requireUser } = require('../sessions')
const { BadRequestError, NotFoundError } = require('../errors')

const DEFAULT_SIZE = 10
const MAX_SIZE = 50

function parsePositiveInt(value, name, fallback) {
  if (value === undefined || value === '') return fallback
  if (!/^[0-9]+$/.test(String(value))) throw new BadRequestError(`${name} must be a positive whole number`)
  const n = Number(value)
  if (n < 1) throw new BadRequestError(`${name} must be at least 1`)
  return n
}

// One page of a document's saved versions, newest first.
// `page` is 1-based: page 1 holds the newest `size` versions.
function listVersionsPage(docId, page, size) {
  const p = parsePositiveInt(page, 'page', 1)
  const s = Math.min(parsePositiveInt(size, 'size', DEFAULT_SIZE), MAX_SIZE)
  const doc = getDocument(docId)
  if (!doc) throw new NotFoundError(`document ${docId} not found`)
  const versions = doc.versions.slice().reverse()
  const start = (p - 1) * s
  const items = versions.slice(start, start + s).map(v => ({ n: v.n, author: v.author, savedAt: v.savedAt }))
  return { page: p, size: s, total: versions.length, pages: Math.ceil(versions.length / s), items }
}

function handleListVersions(req) {
  requireUser(req)
  const query = req.query || {}
  return { status: 200, body: listVersionsPage(req.params.id, query.page, query.size) }
}

// The full text of one saved version.
function handleGetVersion(req) {
  requireUser(req)
  const n = parsePositiveInt(req.params.n, 'version', undefined)
  const doc = getDocument(req.params.id)
  const version = doc && doc.versions.find(v => v.n === n)
  if (!version) return { status: 404, body: { error: `version ${n} not found` } }
  return { status: 200, body: version }
}

module.exports = { listVersionsPage, handleListVersions, handleGetVersion, parsePositiveInt }
