'use strict'

const { listDocuments, getDocument, addVersion } = require('./store')
const { requireUser } = require('./sessions')
const { BadRequestError, ForbiddenError, NotFoundError } = require('./errors')

const MAX_BODY = 100000

function findDocument(id) {
  const doc = getDocument(id)
  if (!doc) throw new NotFoundError(`document ${id} not found`)
  return doc
}

function handleListDocuments(req) {
  requireUser(req)
  return { status: 200, body: listDocuments() }
}

function handleGetDocument(req) {
  requireUser(req)
  const doc = findDocument(req.params.id)
  return { status: 200, body: { id: doc.id, title: doc.title, owner: doc.owner, body: doc.body } }
}

// Only the owner of a document may change it. The old body is kept as a version.
function handleUpdateDocument(req) {
  const user = requireUser(req)
  const doc = findDocument(req.params.id)
  if (doc.owner !== user.name) throw new ForbiddenError('only the owner can edit this document')
  const body = req.body && req.body.body
  if (typeof body !== 'string') throw new BadRequestError('body must be a string')
  if (body.length > MAX_BODY) throw new BadRequestError(`body is longer than ${MAX_BODY} characters`)
  const version = addVersion(doc.id, user.name, body)
  return { status: 200, body: { id: doc.id, version } }
}

module.exports = { handleListDocuments, handleGetDocument, handleUpdateDocument, findDocument }
