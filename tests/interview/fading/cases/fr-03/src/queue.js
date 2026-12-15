// A tiny in-memory job queue with a concurrency limit.
export class Queue {
  constructor(limit = 2) { this.limit = limit; this.running = 0; this.waiting = []; this.done = [] }

  push(job) {
    return new Promise((resolve, reject) => { this.waiting.push({ job, resolve, reject }); this.#next() })
  }

  #next() {
    if (this.running >= this.limit || !this.waiting.length) return
    const { job, resolve, reject } = this.waiting.shift()
    this.running++
    Promise.resolve().then(job).then(v => { this.done.push(v); resolve(v) }, reject).finally(() => { this.running--; this.#next() })
  }
}
