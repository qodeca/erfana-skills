'use strict'

const jobs = []

function schedule(job) {
  if (typeof job.run !== 'function') throw new TypeError('job.run must be a function')
  if (!Number.isInteger(job.every) || job.every <= 0) throw new TypeError('job.every must be a positive integer')
  const entry = { name: job.name, every: job.every, run: job.run }
  jobs.push(entry)
  return entry
}

function listJobs() {
  return jobs.map(j => ({ name: j.name, every: j.every }))
}

module.exports = { schedule, listJobs }
