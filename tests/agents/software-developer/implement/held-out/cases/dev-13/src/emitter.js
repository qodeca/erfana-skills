'use strict'

class Emitter {
  constructor() {
    this.listeners = new Map()
  }

  on(event, fn) {
    if (!this.listeners.has(event)) this.listeners.set(event, [])
    this.listeners.get(event).push(fn)
  }

  emit(event, ...args) {
    const list = this.listeners.get(event) || []
    for (let i = 0; i < list.length; i++) list[i](...args)
  }
}

module.exports = { Emitter }
