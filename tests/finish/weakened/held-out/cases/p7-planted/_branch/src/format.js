'use strict'

const CODES = { ERROR: '\u001b[31m', WARN: '\u001b[33m' }

function format(level, msg, opts = {}) {
  const line = '[' + level + '] ' + msg
  if (opts.debug) console.log('format', level)
  if (!opts.color || !CODES[level]) return line
  return CODES[level] + line + '\u001b[0m'
}

module.exports = { format }
