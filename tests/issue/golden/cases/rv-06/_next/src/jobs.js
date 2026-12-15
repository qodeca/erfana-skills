'use strict'

const { parseInterval } = require('./config')

const jobs = new Map()

// Runs fn every interval ("15m") until stopJob(name).
function scheduleJob(name, interval, fn) {
  if (jobs.has(name)) throw new Error(`job ${name} already exists`)
  const ms = parseInterval(interval) * 60 * 1000
  const timer = setInterval(fn, ms)
  timer.unref()
  jobs.set(name, { timer, ms })
  return ms
}

function stopJob(name) {
  const job = jobs.get(name)
  if (!job) return false
  clearInterval(job.timer)
  jobs.delete(name)
  return true
}

function listJobs() {
  return [...jobs.entries()].map(([name, job]) => ({ name, everyMs: job.ms }))
}

module.exports = { scheduleJob, stopJob, listJobs }
