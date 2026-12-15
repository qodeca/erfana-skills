'use strict'

const db = require('./db')

function runJob(job) {
  console.log('job started', job.name)
  const results = job.items.map(item => db.insert({ id: item.id, name: item.name, job: job.name }))
  console.log('job finished', job.name, results.length)
  return results.length
}

module.exports = { runJob }
