'use strict'

const { Scheduler } = require('./scheduler')

class Queue {
  constructor() {
    this.scheduler = new Scheduler()
    this.done = []
  }

  push(id, payload) {
    this.scheduler.schedule(id, () => this.done.push({ id, payload }))
  }
}

module.exports = { Queue }
