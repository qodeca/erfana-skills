'use strict'

// One reference token -> its escaped form ('~' -> '~0', '/' -> '~1').
function escapeToken(token) {
  return String(token).replace(/~/g, '~0').replace(/\//g, '~1')
}

// ['a', 'b/c'] -> '/a/b~1c'
function compile(tokens) {
  return tokens.map(t => '/' + escapeToken(t)).join('')
}

module.exports = { escapeToken, compile }
