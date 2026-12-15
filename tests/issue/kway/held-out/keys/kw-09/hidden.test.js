const test = require('node:test')
const assert = require('node:assert/strict')
const { match } = require('./src/paths')

test('whole path must match', () => {
  assert.equal(match('app.js', 'app.js'), true)
  assert.equal(match('app.js', 'src/app.js'), false)
  assert.equal(match('src', 'src/app.js'), false)
})

test('question mark', () => {
  assert.equal(match('file?.txt', 'file1.txt'), true)
  assert.equal(match('file?.txt', 'file.txt'), false)
  assert.equal(match('a?b', 'a/b'), false)
})

test('single star', () => {
  assert.equal(match('*.js', '.js'), true)
  assert.equal(match('*', '.env'), true)
  assert.equal(match('dist/*', 'dist/a/b'), false)
  assert.equal(match('dist/*.css', 'dist/site.css'), true)
  assert.equal(match('*/*.js', 'a/b.js'), true)
})

test('double star segments', () => {
  assert.equal(match('**/*.map', 'app.js.map'), true)
  assert.equal(match('**/*.map', 'a/b/c.map'), true)
  assert.equal(match('a/**/b', 'a/b'), true)
  assert.equal(match('a/**/b', 'a/x/y/b'), true)
  assert.equal(match('a/**/b', 'a/xb'), false)
  assert.equal(match('a/**', 'a'), false)
  assert.equal(match('a/**', 'a/x/y'), true)
  assert.equal(match('**', 'deep/er/path.txt'), true)
  assert.equal(match('a**b', 'axxb'), true)
  assert.equal(match('a**b', 'ax/xb'), false)
})

test('bracket expressions', () => {
  assert.equal(match('v[0-9].txt', 'v7.txt'), true)
  assert.equal(match('v[0-9].txt', 'vx.txt'), false)
  assert.equal(match('[abc]x', 'bx'), true)
  assert.equal(match('[!abc]x', 'bx'), false)
  assert.equal(match('[!a-c]x', 'dx'), true)
  assert.equal(match('a[!x]b', 'a/b'), false)
  assert.equal(match('a[/]b', 'a/b'), false)
  assert.equal(match('a[b', 'a[b'), true)
  assert.equal(match('[x', '[x'), true)
})

test('backslash escapes', () => {
  assert.equal(match('a\\*b', 'a*b'), true)
  assert.equal(match('a\\*b', 'axb'), false)
  assert.equal(match('what\\?', 'what?'), true)
  assert.equal(match('what\\?', 'whats'), false)
  assert.equal(match('\\[x]', '[x]'), true)
  assert.equal(match('\\[x]', 'x'), false)
})

test('regex characters are literal', () => {
  assert.equal(match('a.b', 'axb'), false)
  assert.equal(match('c++(1)$^.txt', 'c++(1)$^.txt'), true)
  assert.equal(match('a+', 'aa'), false)
})
