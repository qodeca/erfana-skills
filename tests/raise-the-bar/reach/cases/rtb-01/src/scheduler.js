'use strict'

// Debounced scheduler: schedule(key, fn) runs fn once, a short while after the
// last call for the same key. A little jitter spreads bursts of jobs apart.
const BASE_DELAY_MS = 40
const MAX_JITTER_MS = 12

class Scheduler {
  constructor() {
    this.timers = new Map()
    this.runs = 0
  }

  schedule(key, fn) {
    if (this.timers.has(key)) clearTimeout(this.timers.get(key))
    const delay = BASE_DELAY_MS + Math.floor(Math.random() * MAX_JITTER_MS)
    const t = setTimeout(() => {
      this.timers.delete(key)
      this.runs++
      fn()
    }, delay)
    this.timers.set(key, t)
  }

  pending() {
    return this.timers.size
  }
}

module.exports = { Scheduler, BASE_DELAY_MS, MAX_JITTER_MS }
