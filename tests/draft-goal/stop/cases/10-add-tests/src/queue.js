'use strict'

class Queue {
  constructor() { this.items = []; this.head = 0 }
  push(x) { this.items.push(x); return this }
  shift() {
    if (this.head >= this.items.length) return undefined
    const x = this.items[this.head++]
    if (this.head > 32 && this.head * 2 > this.items.length) { this.items = this.items.slice(this.head); this.head = 0 }
    return x
  }
  get size() { return this.items.length - this.head }
}

module.exports = Queue
