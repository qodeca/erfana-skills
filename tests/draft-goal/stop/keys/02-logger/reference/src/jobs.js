'use strict'

const log = require('./log')

const db = require('./db')

function runJob(job) {
  log.info('job started', job.name)
  const results = job.items.map(item => db.insert({ id: item.id, name: item.name, job: job.name }))
  log.info('job finished', job.name, results.length)
  return results.length
}

module.exports = { runJob }
