'use strict'
const { toRoman } = require('./roman')

function chapterLabel(n, style = 'arabic') {
  if (style === 'arabic') return 'Chapter ' + n
  if (style === 'roman') return 'Chapter ' + toRoman(n)
  throw new Error('Unknown style: ' + style)
}

module.exports = { chapterLabel }
