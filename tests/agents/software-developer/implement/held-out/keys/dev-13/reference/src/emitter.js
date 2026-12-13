'use strict'

class Emitter {
  constructor() {
    this.listeners = new Map()
  }

  #add(event, fn, once) {
    if (!this.listeners.has(event)) this.listeners.set(event, [])
    const entry = { fn, once, removed: false }
    this.listeners.get(event).push(entry)
    return entry
  }

  #remove(event, entry) {
    const list = this.listeners.get(event)
    if (!list) return
    const i = list.indexOf(entry)
    if (i !== -1) { list.splice(i, 1); entry.removed = true }
  }

  on(event, fn) {
    const entry = this.#add(event, fn, false)
    return () => this.#remove(event, entry)
  }

  once(event, fn) {
    const entry = this.#add(event, fn, true)
    return () => this.#remove(event, entry)
  }

  off(event, fn) {
    const list = this.listeners.get(event) || []
    const entry = list.find(e => e.fn === fn)
    if (entry) this.#remove(event, entry)
  }

  emit(event, ...args) {
    const snapshot = (this.listeners.get(event) || []).slice()
    for (const entry of snapshot) {
      if (entry.removed) continue
      if (entry.once) this.#remove(event, entry)
      entry.fn(...args)
    }
    return snapshot.length > 0
  }
}

module.exports = { Emitter }
