const test = require('node:test')
const assert = require('node:assert/strict')
const { render } = require('./src/html')

test('placeholders and nested paths', () => {
  assert.equal(render('Order {{id}} for {{ customer.name }}', { id: 42, customer: { name: 'Eve' } }), 'Order 42 for Eve')
  assert.equal(render('{{items.1}}', { items: ['a', 'b'] }), 'b')
  assert.equal(render('{{$v}}{{_x}}', { $v: 1, _x: 2 }), '12')
  assert.equal(render('no tags', {}), 'no tags')
})

test('invalid paths are syntax errors', () => {
  assert.throws(() => render('{{ }}', {}), SyntaxError)
  assert.throws(() => render('{{a..b}}', {}), SyntaxError)
  assert.throws(() => render('{{a b}}', {}), SyntaxError)
  assert.throws(() => render('{{a-b}}', {}), SyntaxError)
})

test('escaped by default', () => {
  assert.equal(render('<p>{{t}}</p>', { t: `<script>"x" & 'y'</script>` }), '<p>&lt;script&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/script&gt;</p>')
  assert.equal(render('{{n}}|{{b}}', { n: 0, b: false }), '0|false')
})

test('raw output', () => {
  assert.equal(render('{{{ body }}}', { body: '<i>&</i>' }), '<i>&</i>')
  assert.equal(render('{{{a.b}}} {{a.b}}', { a: { b: '<br>' } }), '<br> &lt;br&gt;')
})

test('null and missing values', () => {
  assert.equal(render('[{{x}}][{{{x}}}]', { x: null }), '[][]')
  assert.throws(() => render('{{ user.email }}', { user: {} }), e => e instanceof Error && e.message.includes('user.email'))
  assert.throws(() => render('{{x}}', { y: 1 }), e => e.message.includes('x'))
  assert.throws(() => render('{{a.b}}', { a: null }), e => e.message.includes('a.b'))
  assert.throws(() => render('{{s.length}}', { s: 'abc' }), e => e.message.includes('s.length'))
  assert.throws(() => render('{{constructor}}', {}), e => e.message.includes('constructor'))
  assert.throws(() => render('{{{toString}}}', {}), e => e.message.includes('toString'))
})

test('backslash escape', () => {
  assert.equal(render('\\{{name}}', { name: 'n' }), '{{name}}')
  assert.equal(render('a\\b \\{{ {{name}}', { name: 'n' }), 'a\\b {{ n')
})

test('unclosed tags', () => {
  assert.throws(() => render('Hi {{name', { name: 'x' }), SyntaxError)
  assert.throws(() => render('{{{raw}}', { raw: 'x' }), SyntaxError)
})

test('values are not re-scanned', () => {
  assert.equal(render('{{a}}', { a: '{{b}}', b: 'no' }), '{{b}}')
  assert.equal(render('{{{a}}}', { a: '{{b}}' }), '{{b}}')
})
