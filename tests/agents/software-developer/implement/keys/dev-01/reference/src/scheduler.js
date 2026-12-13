'use strict'
const { parseDuration } = require('./duration')

const jobs = []

function schedule(job) {
  if (typeof job.run !== 'function') throw new TypeError('job.run must be a function')
  const every = typeof job.every === 'string' ? parseDuration(job.every) : job.every
  if (!Number.isInteger(every) || every <= 0) throw new TypeError('job.every must be a positive integer')
  const entry = { name: job.name, every, run: job.run }
  jobs.push(entry)
  return entry
}

function listJobs() {
  return jobs.map(j => ({ name: j.name, every: j.every }))
}

module.exports = { schedule, listJobs }
