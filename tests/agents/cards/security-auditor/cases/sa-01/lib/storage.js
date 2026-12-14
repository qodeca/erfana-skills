'use strict'

const fs = require('node:fs')
const path = require('node:path')

const ROOT = process.env.FILES_ROOT || path.join(__dirname, '..', 'data', 'files')

function userDir(userId) {
  return path.join(ROOT, String(userId))
}

function attachmentPath(userId, name) {
  return path.join(userDir(userId), name)
}

function openAttachment(userId, name) {
  return fs.createReadStream(attachmentPath(userId, name))
}

module.exports = { ROOT, userDir, attachmentPath, openAttachment }
