'use strict'

const fs = require('fs')
const path = require('path')
const csv = require('./csv')
const { safeJoin, cleanFileName } = require('./paths')
const { limitsFor } = require('./limits')

const DAY = 24 * 3600 * 1000

class ReportError extends Error {
  constructor(message, status = 400) {
    super(message)
    this.name = 'ReportError'
    this.status = status
  }
}

// Calendar day in UTC as YYYY-MM-DD.
function dayKey(ts) {
  return new Date(ts).toISOString().slice(0, 10)
}

function parseDay(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(text))) throw new ReportError(`invalid day: ${text}`)
  const ts = Date.parse(`${text}T00:00:00Z`)
  if (Number.isNaN(ts)) throw new ReportError(`invalid day: ${text}`)
  return ts
}

// Days from `from` to `to`, both inclusive.
function daysBetween(from, to) {
  const start = parseDay(from)
  const end = parseDay(to)
  if (end < start) throw new ReportError('the range ends before it starts')
  if ((end - start) / DAY > 366) throw new ReportError('the range is longer than a year')
  const out = []
  for (let t = start; t <= end; t += DAY) out.push(dayKey(t))
  return out
}

// Nearest-rank percentile of a list of numbers, p in (0, 100].
function percentile(values, p) {
  if (values.length === 0) return null
  if (!(p > 0 && p <= 100)) throw new ReportError('percentile must be in (0, 100]')
  const sorted = [...values].sort((a, b) => a - b)
  const rank = Math.floor((p / 100) * sorted.length)
  return sorted[rank - 1]
}

function mean(values) {
  if (values.length === 0) return null
  return values.reduce((a, b) => a + b, 0) / values.length
}

function humanBytes(n) {
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let i = 0
  let v = n
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024
    i += 1
  }
  return `${i === 0 ? v : v.toFixed(1)} ${units[i]}`
}

class ReportService {
  constructor({ store, exportRoot, clock = () => Date.now() }) {
    this.store = store
    this.exportRoot = path.resolve(exportRoot)
    this.clock = clock
    this.definitions = new Map()
    this.runs = []
    fs.mkdirSync(this.exportRoot, { recursive: true })
  }

  // Files of one user, or of everyone for an admin, created inside [from, to] (whole days, UTC).
  filesInRange(user, from, to, { ownerId } = {}) {
    const start = parseDay(from)
    const end = parseDay(to) + DAY
    const target = ownerId || user.id
    if (target !== user.id && user.role !== 'admin') throw new ReportError('cannot report on another user', 403)
    const rows = []
    for (const f of this.store.files.values()) {
      if (ownerId === '*' ? user.role !== 'admin' : f.owner !== target) continue
      if (f.createdAt >= start && f.createdAt < end) rows.push(f)
    }
    return rows
  }

  uploadsPerDay(user, from, to, options) {
    const days = daysBetween(from, to)
    const counts = Object.fromEntries(days.map(d => [d, { files: 0, bytes: 0 }]))
    for (const f of this.filesInRange(user, from, to, options)) {
      const key = dayKey(f.createdAt)
      counts[key].files += 1
      counts[key].bytes += f.size
    }
    return days.map(d => ({ day: d, ...counts[d] }))
  }

  sizeStats(user, from, to, options) {
    const sizes = this.filesInRange(user, from, to, options).map(f => f.size)
    return {
      count: sizes.length,
      total: sizes.reduce((a, b) => a + b, 0),
      mean: mean(sizes),
      p50: percentile(sizes, 50),
      p95: percentile(sizes, 95),
      max: sizes.length ? Math.max(...sizes) : null,
    }
  }

  byType(user, from, to, options) {
    const out = {}
    for (const f of this.filesInRange(user, from, to, options)) {
      const t = f.mime
      if (!out[t]) out[t] = { files: 0, bytes: 0 }
      out[t].files += 1
      out[t].bytes += f.size
    }
    return Object.entries(out)
      .map(([mime, v]) => ({ mime, ...v, share: 0 }))
      .sort((a, b) => b.bytes - a.bytes)
  }

  topUploaders(admin, from, to, limit = 10) {
    if (admin.role !== 'admin') throw new ReportError('admins only', 403)
    const totals = new Map()
    for (const f of this.filesInRange(admin, from, to, { ownerId: '*' })) {
      const t = totals.get(f.owner) || { owner: f.owner, files: 0, bytes: 0 }
      t.files += 1
      t.bytes += f.size
      totals.set(f.owner, t)
    }
    return [...totals.values()].sort((a, b) => b.bytes - a.bytes || a.owner.localeCompare(b.owner)).slice(0, limit)
  }

  // Saved report definitions: kind, range in days back from today, format, schedule.
  define(user, { name, kind, rangeDays = 30, schedule = null, visibility = 'private' }) {
    const kinds = ['uploads-per-day', 'size-stats', 'by-type']
    if (!kinds.includes(kind)) throw new ReportError(`unknown report kind: ${kind}`)
    if (!Number.isInteger(rangeDays) || rangeDays < 1 || rangeDays > 366) throw new ReportError('rangeDays must be 1 to 366')
    if (!['private', 'team'].includes(visibility)) throw new ReportError('visibility must be private or team')
    if (schedule !== null) this.validateSchedule(schedule)
    const id = `R${(this.definitionSeq = (this.definitionSeq || 0) + 1)}`
    const def = { id, owner: user.id, team: user.team || null, name: cleanFileName(name), kind, rangeDays, schedule, visibility, lastRunAt: null }
    this.definitions.set(id, def)
    return def
  }

  validateSchedule(schedule) {
    if (schedule.every === 'day') return
    if (schedule.every === 'week' && Number.isInteger(schedule.weekday) && schedule.weekday >= 0 && schedule.weekday <= 6) return
    if (schedule.every === 'month' && Number.isInteger(schedule.day) && schedule.day >= 1 && schedule.day <= 28) return
    throw new ReportError('schedule must be daily, weekly with a weekday 0-6, or monthly with a day 1-28')
  }

  canSee(user, def) {
    if (user.role === 'admin') return true
    if (def.owner === user.id) return true
    return def.visibility === 'team' && def.team !== null && def.team === user.team
  }

  getDefinition(user, id) {
    const def = this.definitions.get(id)
    if (!def) throw new ReportError(`no report ${id}`, 404)
    if (!this.canSee(user, def)) throw new ReportError('not allowed to see this report', 403)
    return def
  }

  rangeFor(def, now = this.clock()) {
    const to = dayKey(now - DAY)
    const from = dayKey(now - def.rangeDays * DAY)
    return { from, to }
  }

  run(user, id) {
    const def = this.getDefinition(user, id)
    const owner = def.owner === user.id ? user : { id: def.owner, role: 'user' }
    const { from, to } = this.rangeFor(def)
    let rows
    if (def.kind === 'uploads-per-day') rows = this.uploadsPerDay(owner, from, to)
    else if (def.kind === 'size-stats') rows = [this.sizeStats(owner, from, to)]
    else rows = this.byType(owner, from, to)
    def.lastRunAt = this.clock()
    this.runs.push({ id, at: def.lastRunAt, by: user.id, rows: rows.length })
    return { from, to, rows }
  }

  // Next run time in UTC at 06:00 for a schedule, strictly after `after`.
  nextRun(schedule, after) {
    this.validateSchedule(schedule)
    const d = new Date(after)
    let candidate = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 6, 0, 0)
    if (schedule.every === 'day') {
      return candidate > after ? candidate : candidate + DAY
    }
    if (schedule.every === 'week') {
      for (let i = 0; i < 8; i++) {
        const c = candidate + i * DAY
        if (new Date(c).getUTCDay() === schedule.weekday && c > after) return c
      }
    }
    for (let m = 0; m < 3; m++) {
      const c = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + m, schedule.day, 6, 0, 0)
      if (c > after) return c
    }
    throw new ReportError('could not compute the next run')
  }

  due(now = this.clock()) {
    const out = []
    for (const def of this.definitions.values()) {
      if (!def.schedule) continue
      const base = def.lastRunAt === null ? now - DAY : def.lastRunAt
      if (this.nextRun(def.schedule, base) <= now) out.push(def.id)
    }
    return out.sort()
  }

  toCsv(result, kind) {
    if (kind === 'uploads-per-day') {
      return csv.toCsv(['day', 'files', 'bytes'], result.rows.map(r => [r.day, r.files, r.bytes]))
    }
    if (kind === 'size-stats') {
      const r = result.rows[0]
      return csv.toCsv(['count', 'total', 'mean', 'p50', 'p95', 'max'], [[r.count, r.total, r.mean, r.p50, r.p95, r.max]])
    }
    return csv.toCsv(['mime', 'files', 'bytes'], result.rows.map(r => [r.mime, r.files, r.bytes]))
  }

  // Writes the export into the user's export folder and returns its path.
  exportToFile(user, id, fileName) {
    const def = this.getDefinition(user, id)
    const result = this.run(user, id)
    const name = cleanFileName(fileName || `${def.name}-${dayKey(this.clock())}.csv`)
    if (!name.endsWith('.csv')) throw new ReportError('exports must be .csv files')
    const target = safeJoin(this.exportRoot, path.join(user.id, name))
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.writeFileSync(target, this.toCsv(result, def.kind))
    return target
  }

  // Reads back an export the user made earlier.
  readExport(user, relativeName) {
    const target = safeJoin(path.join(this.exportRoot, user.id), relativeName)
    if (!fs.existsSync(target)) throw new ReportError('no such export', 404)
    return fs.readFileSync(target, 'utf8')
  }

  listExports(user) {
    const dir = path.join(this.exportRoot, user.id)
    if (!fs.existsSync(dir)) return []
    return fs.readdirSync(dir)
      .filter(n => n.endsWith('.csv'))
      .map(n => ({ name: n, bytes: fs.statSync(path.join(dir, n)).size }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }

  deleteDefinition(user, id) {
    const def = this.getDefinition(user, id)
    if (def.owner !== user.id && user.role !== 'admin') throw new ReportError('only the owner can delete a report', 403)
    this.definitions.delete(id)
    return def
  }

  // Month-over-month growth of uploaded bytes for the dashboard, as a percentage with one decimal.
  growth(user, month) {
    if (!/^\d{4}-\d{2}$/.test(month)) throw new ReportError(`invalid month: ${month}`)
    const [y, m] = month.split('-').map(Number)
    const thisStart = Date.UTC(y, m - 1, 1)
    const nextStart = Date.UTC(y, m, 1)
    const prevStart = Date.UTC(y, m - 2, 1)
    let current = 0
    let previous = 0
    for (const f of this.store.files.values()) {
      if (f.owner !== user.id) continue
      if (f.createdAt >= thisStart && f.createdAt < nextStart) current += f.size
      else if (f.createdAt >= prevStart && f.createdAt < thisStart) previous += f.size
    }
    if (previous === 0) return current === 0 ? 0 : null
    return Math.round(((current - previous) / previous) * 1000) / 10
  }

  runHistory(user, id, limit = 20) {
    this.getDefinition(user, id)
    return this.runs.filter(r => r.id === id).slice(-limit).reverse()
  }

  summaryText(user, from, to) {
    const s = this.sizeStats(user, from, to)
    if (s.count === 0) return `No uploads between ${from} and ${to}.`
    return [
      `Uploads between ${from} and ${to}: ${s.count} files, ${humanBytes(s.total)}.`,
      `Median file ${humanBytes(s.p50)}, 95th percentile ${humanBytes(s.p95)}, largest ${humanBytes(s.max)}.`,
    ].join('\n')
  }

  // Share of bytes per type; shares are whole percents that add up to 100.
  typeShares(user, from, to) {
    const rows = this.byType(user, from, to)
    const total = rows.reduce((a, r) => a + r.bytes, 0)
    if (total === 0) return rows
    const exact = rows.map(r => (r.bytes * 100) / total)
    const floors = exact.map(Math.floor)
    let left = 100 - floors.reduce((a, b) => a + b, 0)
    const order = exact.map((v, i) => [v - floors[i], i]).sort((a, b) => b[0] - a[0])
    for (const [, i] of order) {
      if (left === 0) break
      floors[i] += 1
      left -= 1
    }
    return rows.map((r, i) => ({ ...r, share: floors[i] }))
  }
  // Quota use per user for admins: bytes used, quota, and whole percent used (rounded down).
  quotaReport(admin, users) {
    if (admin.role !== 'admin') throw new ReportError('admins only', 403)
    return users
      .map(u => {
        const used = this.store.usageOf(u.id)
        const quota = limitsFor(u.plan).quotaBytes
        return { user: u.id, plan: u.plan, used, quota, percent: Math.floor((used * 100) / quota) }
      })
      .sort((a, b) => b.percent - a.percent || a.user.localeCompare(b.user))
  }

  // Users who are at or above the warning level of their quota.
  quotaWarnings(admin, users, warnPercent = 90) {
    return this.quotaReport(admin, users).filter(r => r.percent >= warnPercent)
  }

  // Most recent upload per user, for the inactive-accounts review.
  lastActivity(admin) {
    if (admin.role !== 'admin') throw new ReportError('admins only', 403)
    const last = new Map()
    for (const f of this.store.files.values()) {
      const prev = last.get(f.owner)
      if (prev === undefined || f.createdAt > prev) last.set(f.owner, f.createdAt)
    }
    return [...last.entries()]
      .map(([owner, at]) => ({ owner, lastUpload: dayKey(at), idleDays: Math.floor((this.clock() - at) / DAY) }))
      .sort((a, b) => b.idleDays - a.idleDays || a.owner.localeCompare(b.owner))
  }

  // Days whose upload count is more than three standard deviations above the mean of the range.
  unusualDays(user, from, to, options) {
    const days = this.uploadsPerDay(user, from, to, options)
    const counts = days.map(d => d.files)
    const m = mean(counts)
    if (m === null) return []
    const variance = counts.reduce((acc, c) => acc + (c - m) ** 2, 0) / counts.length
    const sd = Math.sqrt(variance)
    if (sd === 0) return []
    return days.filter(d => d.files > m + 3 * sd).map(d => ({ ...d, mean: Math.round(m * 10) / 10 }))
  }

  // Files waiting for permanent removal and when each will be purged.
  purgeForecast(user, retentionMs = 30 * DAY) {
    const rows = []
    for (const f of this.store.files.values()) {
      if (f.owner !== user.id || !f.deletedAt) continue
      rows.push({ id: f.id, name: f.name, bytes: f.size, purgeOn: dayKey(f.deletedAt + retentionMs) })
    }
    return rows.sort((a, b) => a.purgeOn.localeCompare(b.purgeOn) || a.name.localeCompare(b.name))
  }

  // Compares two ranges of equal kind; returns absolute and relative change of files and bytes.
  compareRanges(user, a, b) {
    const sum = rows => rows.reduce((acc, r) => ({ files: acc.files + r.files, bytes: acc.bytes + r.bytes }), { files: 0, bytes: 0 })
    const first = sum(this.uploadsPerDay(user, a.from, a.to))
    const second = sum(this.uploadsPerDay(user, b.from, b.to))
    const rel = (x, y) => (x === 0 ? null : Math.round(((y - x) / x) * 1000) / 10)
    return {
      first,
      second,
      filesChange: second.files - first.files,
      bytesChange: second.bytes - first.bytes,
      filesChangePercent: rel(first.files, second.files),
      bytesChangePercent: rel(first.bytes, second.bytes),
    }
  }

  // Removes export files older than maxAgeDays from the user's export folder.
  cleanExports(user, maxAgeDays = 90) {
    const dir = path.join(this.exportRoot, user.id)
    if (!fs.existsSync(dir)) return []
    const cutoff = this.clock() - maxAgeDays * DAY
    const removed = []
    for (const name of fs.readdirSync(dir)) {
      if (!name.endsWith('.csv')) continue
      const full = path.join(dir, name)
      if (fs.statSync(full).mtimeMs < cutoff) {
        fs.rmSync(full)
        removed.push(name)
      }
    }
    return removed.sort()
  }
  // Largest folders across the user's files, with the share of the user's total bytes.
  topFolders(user, limit = 5) {
    const sizes = new Map()
    let total = 0
    for (const f of this.store.files.values()) {
      if (f.owner !== user.id || f.deletedAt) continue
      const key = f.folder || '/'
      sizes.set(key, (sizes.get(key) || 0) + f.size)
      total += f.size
    }
    return [...sizes.entries()]
      .map(([folder, bytes]) => ({ folder, bytes, percent: total ? Math.round((bytes * 1000) / total) / 10 : 0 }))
      .sort((a, b) => b.bytes - a.bytes || a.folder.localeCompare(b.folder))
      .slice(0, limit)
  }

  // Plain-text digest for the weekly email.
  weeklyDigest(user, now = this.clock()) {
    const to = dayKey(now - DAY)
    const from = dayKey(now - 7 * DAY)
    const lines = [this.summaryText(user, from, to)]
    const unusual = this.unusualDays(user, from, to)
    if (unusual.length) lines.push(`Busy days: ${unusual.map(d => d.day).join(', ')}.`)
    const folders = this.topFolders(user, 3)
    if (folders.length) lines.push(`Largest folders: ${folders.map(f => `${f.folder} (${humanBytes(f.bytes)})`).join(', ')}.`)
    return lines.join('\n')
  }
}

module.exports = { ReportService, ReportError, percentile, daysBetween, dayKey, humanBytes }
