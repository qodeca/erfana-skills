'use strict'

const { ordinal, padNumber, toRoman } = require('./numbers')

const STYLES = {
  plain: n => String(n),
  padded: n => padNumber(n, 2),
  ordinal: n => `${ordinal(n)} part`,
  roman: n => toRoman(n)
}

function chapterHeading(n, title, style = 'plain') {
  const format = STYLES[style]
  if (!format) throw new Error(`unknown heading style: ${style}`)
  return `${format(n)}. ${title}`
}

module.exports = { chapterHeading, STYLES }
