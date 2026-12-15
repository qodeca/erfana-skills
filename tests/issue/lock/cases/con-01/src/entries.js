'use strict'

const { parseDuration, formatDuration } = require('./duration')

// entries: [{ task: 'review', time: '1h15m' }, ...]
function totalMinutes(entries) {
  return entries.reduce((sum, entry) => sum + parseDuration(entry.time), 0)
}

function summary(entries) {
  const byTask = new Map()
  for (const entry of entries) {
    byTask.set(entry.task, (byTask.get(entry.task) || 0) + parseDuration(entry.time))
  }
  return [...byTask].map(([task, minutes]) => `${task}: ${formatDuration(minutes)}`)
}

module.exports = { totalMinutes, summary }
