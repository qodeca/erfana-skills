'use strict'

const path = require('path')

class PathError extends Error {
  constructor(message) {
    super(message)
    this.name = 'PathError'
    this.status = 400
  }
}

// Resolves a user-supplied relative path inside root and refuses anything that escapes it.
function safeJoin(root, relative) {
  if (typeof relative !== 'string' || relative === '') throw new PathError('path is required')
  if (relative.includes('\0')) throw new PathError('path contains a null byte')
  const base = path.resolve(root)
  const resolved = path.resolve(base, relative)
  if (resolved !== base && !resolved.startsWith(base + path.sep)) {
    throw new PathError(`path escapes the storage root: ${relative}`)
  }
  return resolved
}

// Makes an uploaded file name safe to store: keeps letters, digits, dot, dash and underscore.
function cleanFileName(name) {
  const base = path.basename(String(name || '')).normalize('NFC')
  const cleaned = base.replace(/[^A-Za-z0-9._-]/g, '_').replace(/^\.+/, '')
  if (cleaned === '' || cleaned.length > 120) throw new PathError('file name is empty or too long')
  return cleaned
}

function extensionOf(name) {
  const ext = path.extname(name).toLowerCase()
  return ext.startsWith('.') ? ext.slice(1) : ext
}

module.exports = { PathError, safeJoin, cleanFileName, extensionOf }
