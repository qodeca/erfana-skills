'use strict'
const test = require('node:test')
const assert = require('node:assert')
const fs = require('fs')
const os = require('os')
const path = require('path')
const store = require('..')

function copyFixtures() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'notes-'))
  for (const f of fs.readdirSync(path.join(__dirname, '../fixtures'))) fs.copyFileSync(path.join(__dirname, '../fixtures', f), path.join(dir, f))
  return dir
}

test('reads a note', (t, done) => {
  store.readNote(copyFixtures(), 'groceries', (err, note) => {
    assert.ifError(err)
    assert.strictEqual(note.title, 'Groceries')
    done()
  })
})

test('lists notes in id order', (t, done) => {
  store.listNotes(copyFixtures(), (err, notes) => {
    assert.ifError(err)
    assert.deepStrictEqual(notes.map(n => n.id), ['groceries', 'reading-list', 'trip-gdansk'])
    done()
  })
})

test('writes then searches', (t, done) => {
  const dir = copyFixtures()
  store.writeNote(dir, { id: 'ideas', title: 'Ideas', body: 'a bird feeder' }, err => {
    assert.ifError(err)
    store.searchNotes(dir, 'bird', (e, ids) => {
      assert.ifError(e)
      assert.deepStrictEqual(ids, ['ideas'])
      done()
    })
  })
})
