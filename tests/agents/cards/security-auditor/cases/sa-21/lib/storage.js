'use strict'

const fs = require('node:fs')
const path = require('node:path')

const ROOT = process.env.FILES_ROOT || path.join(__dirname, '..', 'data', 'files')

function userDir(userId) {
  return path.join(ROOT, String(userId))
}

function attachmentPath(userId, name) {
  const dir = path.resolve(userDir(userId))
  const target = path.resolve(dir, name)
  if (!target.startsWith(dir + path.sep)) {
    throw Object.assign(new Error('invalid file name'), { status: 400 })
  }
  return target
}

function openAttachment(userId, name) {
  return fs.createReadStream(attachmentPath(userId, name))
}

module.exports = { ROOT, userDir, attachmentPath, openAttachment }
