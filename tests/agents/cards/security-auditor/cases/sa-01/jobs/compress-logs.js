'use strict'

const { execFile } = require('node:child_process')
const path = require('node:path')

const LOG_DIR = process.env.LOG_DIR || path.join(__dirname, '..', 'data', 'logs')

function compressOlderThan(days) {
  const age = Math.max(1, Math.floor(Number(days) || 30))
  return new Promise((resolve, reject) => {
    execFile(
      'find',
      [LOG_DIR, '-type', 'f', '-name', '*.log', '-mtime', `+${age}`, '-exec', 'gzip', '{}', ';'],
      (err, stdout) => (err ? reject(err) : resolve(stdout)),
    )
  })
}

if (require.main === module) {
  compressOlderThan(process.argv[2]).catch(err => {
    console.error(err.message)
    process.exit(1)
  })
}

module.exports = { compressOlderThan }
