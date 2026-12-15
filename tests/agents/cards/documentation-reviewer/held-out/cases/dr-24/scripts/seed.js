'use strict'

const fs = require('node:fs')
const path = require('node:path')
const { DatabaseSync } = require('node:sqlite')

const db = new DatabaseSync(process.env.TODO_DB || path.join(__dirname, '..', 'todo.sqlite'))
db.exec(fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8'))
const insert = db.prepare('INSERT INTO todos (title) VALUES (?)')
for (const t of ['Buy milk', 'Write report', 'Call plumber']) insert.run(t)
console.log('seeded 3 todos')
