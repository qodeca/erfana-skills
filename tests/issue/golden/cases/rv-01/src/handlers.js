'use strict'

const { listDocuments, getDocument } = require('./store')
const { requireUser } = require('./sessions')

function handleListDocuments(req) {
  requireUser(req)
  return { status: 200, body: listDocuments() }
}

function handleGetDocument(req) {
  requireUser(req)
  const doc = getDocument(req.params.id)
  return { status: 200, body: { id: doc.id, title: doc.title, owner: doc.owner, body: doc.body } }
}

module.exports = { handleListDocuments, handleGetDocument }
