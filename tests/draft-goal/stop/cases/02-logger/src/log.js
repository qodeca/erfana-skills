'use strict'

// Central logger. Everything goes to stderr so stdout stays clean for job output.
// TODO: log levels, JSON output, timestamps

function write(level, args) {
  const msg = args.map(a => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ')
  process.stderr.write(`[${level}] ${msg}\n`)
}

module.exports = {
  info: (...args) => write('info', args),
  warn: (...args) => write('warn', args),
  error: (...args) => write('error', args)
}
