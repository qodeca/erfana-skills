'use strict'

const fs = require('node:fs')
const path = require('node:path')

const FILE = process.env.QUEUE_FILE || path.join(__dirname, '..', 'data', 'queue.jsonl')

function push(job) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true })
  fs.appendFileSync(FILE, JSON.stringify(job) + '\n')
}

function drain() {
  if (!fs.existsSync(FILE)) return []
  const jobs = fs.readFileSync(FILE, 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line))
  fs.writeFileSync(FILE, '')
  return jobs
}

module.exports = { push, drain }
