'use strict'

const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const { requireUser } = require('./sessions')
const { findDocument } = require('./handlers')
const { BadRequestError, NotFoundError } = require('./errors')

const ATTACHMENT_ROOT = path.join(__dirname, '..', 'data', 'attachments')
const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024

const TYPES = {
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.pdf': 'application/pdf',
  '.png': 'image/png'
}

function contentType(name) {
  return TYPES[path.extname(name).toLowerCase()] || 'application/octet-stream'
}

function attachmentPath(docId, name) {
  if (typeof name !== 'string' || name === '') throw new BadRequestError('name is required')
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name)) throw new BadRequestError('invalid attachment name')
  const dir = path.join(ATTACHMENT_ROOT, docId)
  const file = path.resolve(dir, name)
  if (path.dirname(file) !== dir) throw new BadRequestError('invalid attachment name')
  return file
}

// Cache validator for the browser; not used for anything security related.
function etagFor(buffer) {
  return '"' + crypto.createHash('md5').update(buffer).digest('hex') + '"'
}

function listAttachments(docId) {
  const dir = path.join(ATTACHMENT_ROOT, docId)
  if (!fs.existsSync(dir)) return []
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter(e => e.isFile())
    .map(e => ({ name: e.name, bytes: fs.statSync(path.join(dir, e.name)).size }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

function handleListAttachments(req) {
  requireUser(req)
  const doc = findDocument(req.params.id)
  return { status: 200, body: listAttachments(doc.id) }
}

function handleGetAttachment(req) {
  requireUser(req)
  const doc = findDocument(req.params.id)
  const file = attachmentPath(doc.id, (req.query || {}).name)
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) throw new NotFoundError('no such attachment')
  if (fs.statSync(file).size > MAX_ATTACHMENT_BYTES) throw new BadRequestError('attachment is too large to download here')
  const data = fs.readFileSync(file)
  const etag = etagFor(data)
  if ((req.headers || {})['if-none-match'] === etag) return { status: 304, raw: true, headers: { etag } }
  return { status: 200, raw: true, body: data, headers: { 'content-type': contentType(file), etag } }
}

module.exports = { attachmentPath, contentType, etagFor, listAttachments, handleListAttachments, handleGetAttachment }
