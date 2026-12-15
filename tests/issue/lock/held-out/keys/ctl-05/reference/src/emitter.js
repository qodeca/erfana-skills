'use strict'

class Emitter {
  constructor() {
    this.listeners = new Map()
  }

  on(event, fn) {
    if (typeof fn !== 'function') throw new TypeError('listener must be a function')
    if (!this.listeners.has(event)) this.listeners.set(event, [])
    this.listeners.get(event).push(fn)
    return this
  }

  // Runs fn for the next emit of event only.
  once(event, fn) {
    if (typeof fn !== 'function') throw new TypeError('listener must be a function')
    const wrapper = (...args) => {
      this.off(event, wrapper)
      fn(...args)
    }
    wrapper.original = fn
    return this.on(event, wrapper)
  }

  off(event, fn) {
    const list = this.listeners.get(event)
    if (!list) return this
    const i = list.findIndex(l => l === fn || l.original === fn)
    if (i !== -1) list.splice(i, 1)
    return this
  }

  // Calls the listeners in the order they were added; returns how many ran.
  emit(event, ...args) {
    const list = [...(this.listeners.get(event) || [])]
    for (const fn of list) fn(...args)
    return list.length
  }

  listenerCount(event) {
    return (this.listeners.get(event) || []).length
  }
}

module.exports = { Emitter }
