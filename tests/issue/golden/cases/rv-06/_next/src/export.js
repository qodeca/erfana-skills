'use strict'

const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const { getProject } = require('./projects')

const ROOT = path.join(__dirname, '..')
const DATA_DIR = path.join(ROOT, 'data')
const EXPORT_DIR = path.join(ROOT, 'exports')

// Archive name chosen by the user in the export dialog, e.g. "mobile-app-march".
function archivePath(name) {
  return path.join(EXPORT_DIR, `${name}.tar.gz`)
}

// Packs a project's data folder into exports/<name>.tar.gz and returns its path.
function createArchive(projectId, name) {
  const project = getProject(projectId)
  if (!project) throw new Error(`no project ${projectId}`)
  if (typeof name !== 'string' || name.trim() === '') throw new Error('an archive needs a name')
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name)) throw new Error('an archive name may use letters, digits, dots, dashes and underscores')
  const source = path.join(DATA_DIR, project.id)
  if (!fs.existsSync(source)) throw new Error(`project ${project.id} has no data yet`)
  fs.mkdirSync(EXPORT_DIR, { recursive: true })
  const target = archivePath(name)
  execFileSync('tar', ['-czf', target, '-C', source, '.'])
  return target
}

function listArchives() {
  if (!fs.existsSync(EXPORT_DIR)) return []
  return fs.readdirSync(EXPORT_DIR)
    .filter(f => f.endsWith('.tar.gz'))
    .map(f => ({ name: f.slice(0, -'.tar.gz'.length), bytes: fs.statSync(path.join(EXPORT_DIR, f)).size }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

function deleteArchive(name) {
  const file = path.join(EXPORT_DIR, `${path.basename(name)}.tar.gz`)
  if (!fs.existsSync(file)) return false
  fs.unlinkSync(file)
  return true
}

// Keeps the newest `keep` archives of a project (by name, which ends in the
// export date) and deletes the rest. Returns the deleted names.
function pruneArchives(projectId, keep) {
  if (!Number.isInteger(keep) || keep < 1) throw new RangeError('keep must be a positive whole number')
  const own = listArchives()
    .filter(a => a.name.startsWith(`${projectId}-`))
    .sort((a, b) => b.name.localeCompare(a.name))
  const removed = own.slice(keep).map(a => a.name)
  for (const name of removed) deleteArchive(name)
  return removed
}

module.exports = { createArchive, listArchives, deleteArchive, pruneArchives, archivePath }
