import test from 'node:test'
import assert from 'node:assert/strict'
import { parse, expand, getInt, getBool, ParseError } from '../src/envfile.js'

test('basic keys, comments, export prefix, later wins', () => {
  const v = parse('# top\n\nA=1\nexport B = two words \nA=3\nC=a#b\nD=x # note\n')
  assert.deepEqual(v, { A: '3', B: 'two words', C: 'a#b', D: 'x' })
})

test('sections', () => {
  const v = parse('X=1\n[ db ]\nPORT=5432\n[]\nY=2')
  assert.deepEqual(v, { X: '1', 'db.PORT': '5432', Y: '2' })
})

test('quotes and expansion', () => {
  const v = parse('HOST=global\n[db]\nHOST=local\nURL="h=${HOST} g=${X}\\nend \\"q\\""\nRAW=\'${HOST}\'\nB=${HOST}-x')
  assert.equal(v['db.URL'], 'h=local g=\nend "q"')
  assert.equal(v['db.RAW'], '${HOST}')
  assert.equal(v['db.B'], 'local-x')
  assert.equal(expand('${A}/${B}', { A: '1' }), '1/')
})

test('errors carry the line number', () => {
  const err = (text, line, re) => {
    assert.throws(() => parse(text), e => e instanceof ParseError && e.line === line && re.test(e.message))
  }
  err('A=1\nB="open', 2, /unterminated/)
  err('A="', 1, /unterminated/)
  err("A='x\"", 1, /unterminated/)
  err('A=1\n\n[db\n', 3, /section/)
  err('=value', 1, /expected/)
  err('justtext', 1, /expected/)
  err('A-B=1', 1, /invalid key/)
  err('1A=1', 1, /invalid key/)
})

test('getInt', () => {
  const v = { P: '8080', E: '', F: '3.5', N: 'abc' }
  assert.equal(getInt(v, 'P', 1), 8080)
  assert.equal(getInt(v, 'E', 7), 7)
  assert.equal(getInt(v, 'MISSING', 9), 9)
  assert.throws(() => getInt(v, 'F', 1), TypeError)
  assert.throws(() => getInt(v, 'N', 1), TypeError)
})

test('getBool', () => {
  const v = { A: 'Yes', B: 'off', C: '', D: 'maybe' }
  assert.equal(getBool(v, 'A'), true)
  assert.equal(getBool(v, 'B', true), false)
  assert.equal(getBool(v, 'C', true), false)
  assert.equal(getBool(v, 'MISSING'), false)
  assert.equal(getBool(v, 'MISSING', true), true)
  assert.throws(() => getBool(v, 'D'), TypeError)
})
