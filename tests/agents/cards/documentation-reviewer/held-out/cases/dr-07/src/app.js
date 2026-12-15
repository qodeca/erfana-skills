'use strict'

const fs = require('node:fs')
const http = require('node:http')
const path = require('node:path')
const { DatabaseSync } = require('node:sqlite')
const { pageParams } = require('./paging')

const dbFile = process.env.TODO_DB || path.join(__dirname, '..', 'todo.sqlite')
const db = new DatabaseSync(dbFile)
db.exec(fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8'))

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost')
  if (req.method === 'GET' && url.pathname === '/todos') {
    const { limit, offset } = pageParams(url.searchParams)
    const rows = db.prepare('SELECT id, title, done FROM todos ORDER BY id LIMIT ? OFFSET ?').all(limit, offset)
    res.writeHead(200, { 'content-type': 'application/json' })
    return res.end(JSON.stringify(rows))
  }
  res.writeHead(404).end()
}).listen(Number(process.env.PORT || 4000))
