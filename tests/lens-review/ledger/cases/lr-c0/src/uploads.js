'use strict'

const crypto = require('crypto')
const fs = require('fs')
const path = require('path')
const { PathError, safeJoin, cleanFileName, extensionOf } = require('./paths')
const { ALLOWED_TYPES, SIGNATURES, limitsFor } = require('./limits')

class UploadError extends Error {
  constructor(message, status = 400) {
    super(message)
    this.name = 'UploadError'
    this.status = status
  }
}

class ForbiddenError extends UploadError {
  constructor(message) {
    super(message, 403)
    this.name = 'ForbiddenError'
  }
}

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex')
}

function matchesSignature(ext, buffer) {
  const sig = SIGNATURES[ext]
  if (!sig) return true
  if (buffer.length < sig.length) return false
  return sig.every((byte, i) => buffer[i] === byte)
}

function newId() {
  return crypto.randomBytes(9).toString('base64url')
}

class UploadStore {
  constructor({ root, clock = () => Date.now() }) {
    this.root = path.resolve(root)
    this.clock = clock
    this.files = new Map()
    this.sessions = new Map()
    this.shares = new Map()
    fs.mkdirSync(this.root, { recursive: true })
  }

  usageOf(userId) {
    let total = 0
    for (const f of this.files.values()) {
      if (f.owner === userId && !f.deletedAt) total += f.size
    }
    return total
  }

  checkType(name, buffer) {
    const ext = extensionOf(name)
    if (!Object.prototype.hasOwnProperty.call(ALLOWED_TYPES, ext)) {
      throw new UploadError(`file type .${ext} is not allowed`, 415)
    }
    if (!matchesSignature(ext, buffer)) throw new UploadError(`content does not look like a .${ext} file`, 415)
    return { ext, mime: ALLOWED_TYPES[ext] }
  }

  checkLimits(user, size, added = size) {
    const limits = limitsFor(user.plan)
    if (size > limits.maxFileBytes) throw new UploadError(`file is larger than ${limits.maxFileBytes} bytes`, 413)
    if (this.usageOf(user.id) + added > limits.quotaBytes) throw new UploadError('storage quota exceeded', 413)
  }

  // Stores a whole file in one request.
  put(user, folder, name, buffer) {
    const fileName = cleanFileName(name)
    const { mime } = this.checkType(fileName, buffer)
    this.checkLimits(user, buffer.length)
    const dir = safeJoin(path.join(this.root, user.id), folder || '.')
    fs.mkdirSync(dir, { recursive: true })
    const id = newId()
    const diskName = `${id}-${fileName}`
    fs.writeFileSync(path.join(dir, diskName), buffer)
    const record = {
      id,
      owner: user.id,
      folder: folder || '',
      name: fileName,
      diskPath: path.join(dir, diskName),
      size: buffer.length,
      mime,
      sha256: sha256(buffer),
      createdAt: this.clock(),
      deletedAt: null,
      versions: [],
    }
    this.files.set(id, record)
    return record
  }

  get(id) {
    const record = this.files.get(id)
    if (!record || record.deletedAt) throw new UploadError(`no such file: ${id}`, 404)
    return record
  }

  canRead(user, record) {
    if (!user) return false
    if (user.role === 'admin') return true
    return record.owner === user.id
  }

  read(user, id) {
    const record = this.get(id)
    if (!this.canRead(user, record)) throw new ForbiddenError('not your file')
    return fs.readFileSync(record.diskPath)
  }

  list(user, { folder, page = 1, pageSize = 50 } = {}) {
    const size = Math.min(Math.max(1, pageSize | 0), 200)
    const p = Math.max(1, page | 0)
    const rows = [...this.files.values()]
      .filter(f => f.owner === user.id && !f.deletedAt)
      .filter(f => folder === undefined || f.folder === folder)
      .sort((a, b) => b.createdAt - a.createdAt || a.name.localeCompare(b.name))
    return { total: rows.length, page: p, files: rows.slice((p - 1) * size, p * size) }
  }

  // Chunked upload: start, send chunks in any order, then finish.
  startSession(user, folder, name, totalSize, chunkSize) {
    const fileName = cleanFileName(name)
    if (!Number.isInteger(totalSize) || totalSize <= 0) throw new UploadError('totalSize must be a positive integer')
    if (!Number.isInteger(chunkSize) || chunkSize < 1024) throw new UploadError('chunkSize must be at least 1024 bytes')
    this.checkLimits(user, totalSize)
    const id = newId()
    const session = {
      id,
      owner: user.id,
      folder: folder || '',
      name: fileName,
      totalSize,
      chunkSize,
      chunkCount: Math.ceil(totalSize / chunkSize),
      chunks: new Map(),
      createdAt: this.clock(),
    }
    this.sessions.set(id, session)
    return { sessionId: id, chunkCount: session.chunkCount }
  }

  putChunk(user, sessionId, index, buffer) {
    const session = this.sessions.get(sessionId)
    if (!session) throw new UploadError(`no such upload session: ${sessionId}`, 404)
    if (session.owner !== user.id) throw new ForbiddenError('not your upload session')
    if (!Number.isInteger(index) || index < 0 || index >= session.chunkCount) {
      throw new UploadError(`chunk index out of range: ${index}`)
    }
    const isLast = index === session.chunkCount - 1
    const expected = isLast ? session.totalSize - session.chunkSize * (session.chunkCount - 1) : session.chunkSize
    if (buffer.length !== expected) throw new UploadError(`chunk ${index} must be ${expected} bytes`)
    session.chunks.set(index, buffer)
    return { received: session.chunks.size, of: session.chunkCount }
  }

  finishSession(user, sessionId) {
    const session = this.sessions.get(sessionId)
    if (!session) throw new UploadError(`no such upload session: ${sessionId}`, 404)
    if (session.owner !== user.id) throw new ForbiddenError('not your upload session')
    if (session.chunks.size !== session.chunkCount) {
      throw new UploadError(`missing chunks: ${session.chunkCount - session.chunks.size}`)
    }
    const ordered = [...session.chunks.keys()].sort((a, b) => a - b).map(i => session.chunks.get(i))
    const buffer = Buffer.concat(ordered)
    this.sessions.delete(sessionId)
    return this.put(user, session.folder, session.name, buffer)
  }

  expireSessions(maxAgeMs = 24 * 3600 * 1000) {
    const now = this.clock()
    const expired = []
    for (const [id, s] of this.sessions) {
      if (now - s.createdAt > maxAgeMs) {
        this.sessions.delete(id)
        expired.push(id)
      }
    }
    return expired
  }

  // Replaces the content of a file and keeps the previous version.
  replace(user, id, buffer) {
    const record = this.get(id)
    if (record.owner !== user.id) throw new ForbiddenError('not your file')
    this.checkType(record.name, buffer)
    this.checkLimits(user, buffer.length, buffer.length - record.size)
    const versionPath = `${record.diskPath}.v${record.versions.length + 1}`
    fs.renameSync(record.diskPath, versionPath)
    record.versions.push({ path: versionPath, size: record.size, sha256: record.sha256, at: this.clock() })
    fs.writeFileSync(record.diskPath, buffer)
    record.size = buffer.length
    record.sha256 = sha256(buffer)
    return record
  }

  rename(user, id, newName) {
    const record = this.get(id)
    if (record.owner !== user.id) throw new ForbiddenError('not your file')
    const fileName = cleanFileName(newName)
    if (extensionOf(fileName) !== extensionOf(record.name)) throw new UploadError('the file type cannot change on rename')
    record.name = fileName
    return record
  }

  move(user, id, folder) {
    const record = this.get(id)
    if (record.owner !== user.id) throw new ForbiddenError('not your file')
    const dir = safeJoin(path.join(this.root, user.id), folder || '.')
    fs.mkdirSync(dir, { recursive: true })
    const target = path.join(dir, path.basename(record.diskPath))
    fs.renameSync(record.diskPath, target)
    record.diskPath = target
    record.folder = folder || ''
    return record
  }

  remove(user, id) {
    const record = this.get(id)
    if (record.owner !== user.id && user.role !== 'admin') throw new ForbiddenError('not your file')
    record.deletedAt = this.clock()
    for (const [token, share] of this.shares) {
      if (share.fileId === id) this.shares.delete(token)
    }
    return record
  }

  // Permanently removes files deleted more than retentionMs ago.
  purge(retentionMs = 30 * 24 * 3600 * 1000) {
    const now = this.clock()
    const purged = []
    for (const [id, f] of this.files) {
      if (f.deletedAt && now - f.deletedAt >= retentionMs) {
        for (const v of f.versions) fs.rmSync(v.path, { force: true })
        fs.rmSync(f.diskPath, { force: true })
        this.files.delete(id)
        purged.push(id)
      }
    }
    return purged
  }

  restore(user, id) {
    const record = this.files.get(id)
    if (!record || !record.deletedAt) throw new UploadError(`nothing to restore: ${id}`, 404)
    if (record.owner !== user.id) throw new ForbiddenError('not your file')
    this.checkLimits(user, record.size)
    record.deletedAt = null
    return record
  }

  // Share links: an unguessable token, an expiry, and an optional download limit.
  share(user, id, { days = 7, maxDownloads = null } = {}) {
    const record = this.get(id)
    if (record.owner !== user.id) throw new ForbiddenError('not your file')
    const limits = limitsFor(user.plan)
    if (!Number.isInteger(days) || days < 1 || days > limits.maxShareDays) {
      throw new UploadError(`share links last 1 to ${limits.maxShareDays} days on this plan`)
    }
    if (maxDownloads !== null && (!Number.isInteger(maxDownloads) || maxDownloads < 1)) {
      throw new UploadError('maxDownloads must be a positive integer')
    }
    const token = crypto.randomBytes(24).toString('base64url')
    this.shares.set(token, {
      fileId: id,
      expiresAt: this.clock() + days * 24 * 3600 * 1000,
      maxDownloads,
      downloads: 0,
      createdBy: user.id,
    })
    return token
  }

  openShare(token) {
    const share = this.shares.get(token)
    if (!share) throw new UploadError('link not found', 404)
    if (this.clock() >= share.expiresAt) {
      this.shares.delete(token)
      throw new UploadError('link has expired', 410)
    }
    if (share.maxDownloads !== null && share.downloads >= share.maxDownloads) {
      throw new UploadError('download limit reached', 410)
    }
    const record = this.get(share.fileId)
    share.downloads += 1
    return { name: record.name, mime: record.mime, content: fs.readFileSync(record.diskPath) }
  }

  revokeShares(user, id) {
    const record = this.get(id)
    if (record.owner !== user.id) throw new ForbiddenError('not your file')
    let n = 0
    for (const [token, share] of this.shares) {
      if (share.fileId === id) {
        this.shares.delete(token)
        n += 1
      }
    }
    return n
  }

  // Serves a file from a user's folder by its relative path, as the WebDAV view does.
  readByPath(user, relativePath) {
    const full = safeJoin(path.join(this.root, user.id), relativePath)
    for (const record of this.files.values()) {
      if (record.diskPath === full && !record.deletedAt) {
        if (!this.canRead(user, record)) throw new ForbiddenError('not your file')
        return fs.readFileSync(full)
      }
    }
    throw new UploadError(`no file at ${relativePath}`, 404)
  }

  duplicates(user) {
    const byHash = new Map()
    for (const f of this.files.values()) {
      if (f.owner !== user.id || f.deletedAt) continue
      if (!byHash.has(f.sha256)) byHash.set(f.sha256, [])
      byHash.get(f.sha256).push(f.id)
    }
    return [...byHash.values()].filter(ids => ids.length > 1)
  }

  // Storage report per folder for the user's dashboard.
  folderSizes(user) {
    const sizes = {}
    for (const f of this.files.values()) {
      if (f.owner !== user.id || f.deletedAt) continue
      const key = f.folder || '/'
      sizes[key] = (sizes[key] || 0) + f.size
    }
    return Object.entries(sizes)
      .map(([folder, bytes]) => ({ folder, bytes }))
      .sort((a, b) => b.bytes - a.bytes || a.folder.localeCompare(b.folder))
  }

  verify(user, id) {
    const record = this.get(id)
    if (!this.canRead(user, record)) throw new ForbiddenError('not your file')
    const actual = sha256(fs.readFileSync(record.diskPath))
    return { ok: actual === record.sha256, expected: record.sha256, actual }
  }

  rollback(user, id) {
    const record = this.get(id)
    if (record.owner !== user.id) throw new ForbiddenError('not your file')
    const previous = record.versions.pop()
    if (!previous) throw new UploadError('there is no earlier version', 409)
    fs.renameSync(previous.path, record.diskPath)
    record.size = previous.size
    record.sha256 = previous.sha256
    return record
  }

  transferOwnership(admin, id, newOwnerId) {
    if (!admin || admin.role !== 'admin') throw new ForbiddenError('only admins can transfer files')
    const record = this.get(id)
    const dir = safeJoin(path.join(this.root, newOwnerId), record.folder || '.')
    fs.mkdirSync(dir, { recursive: true })
    const target = path.join(dir, path.basename(record.diskPath))
    fs.renameSync(record.diskPath, target)
    record.diskPath = target
    record.owner = newOwnerId
    for (const [token, share] of this.shares) {
      if (share.fileId === id) this.shares.delete(token)
    }
    return record
  }
  copy(user, id, folder) {
    const record = this.get(id)
    if (!this.canRead(user, record)) throw new ForbiddenError('not your file')
    const buffer = fs.readFileSync(record.diskPath)
    return this.put(user, folder, record.name, buffer)
  }

  // Case-insensitive search over the user's own file names.
  search(user, text, limit = 20) {
    const needle = String(text || '').trim().toLowerCase()
    if (needle.length < 2) throw new UploadError('search needs at least two characters')
    const hits = []
    for (const f of this.files.values()) {
      if (f.owner !== user.id || f.deletedAt) continue
      if (f.name.toLowerCase().includes(needle)) hits.push(f)
    }
    return hits.sort((a, b) => a.name.localeCompare(b.name)).slice(0, limit)
  }

  bulkRemove(user, ids) {
    if (!Array.isArray(ids) || ids.length === 0) throw new UploadError('no files given')
    if (ids.length > 100) throw new UploadError('at most 100 files at a time')
    const done = []
    const failed = []
    for (const id of ids) {
      try {
        this.remove(user, id)
        done.push(id)
      } catch (err) {
        failed.push({ id, error: err.message })
      }
    }
    return { done, failed }
  }

  stats() {
    let live = 0
    let deleted = 0
    let bytes = 0
    for (const f of this.files.values()) {
      if (f.deletedAt) deleted += 1
      else {
        live += 1
        bytes += f.size
      }
    }
    return { live, deleted, bytes, sessions: this.sessions.size, shares: this.shares.size }
  }
}

module.exports = { UploadStore, UploadError, ForbiddenError, PathError, matchesSignature }
