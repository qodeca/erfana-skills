'use strict'

function chapterLabel(n, style = 'arabic') {
  if (style === 'arabic') return 'Chapter ' + n
  throw new Error('Unknown style: ' + style)
}

module.exports = { chapterLabel }
