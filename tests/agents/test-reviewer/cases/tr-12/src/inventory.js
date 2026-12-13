const DEFAULT_TTL_MS = 15 * 60 * 1000

export class Inventory {
  constructor({ lowStockThreshold = 5 } = {}) {
    this.stock = new Map()
    this.reservations = new Map()
    this.nextId = 1
    this.lowStockThreshold = lowStockThreshold
  }

  restock(sku, qty) {
    if (!Number.isInteger(qty) || qty <= 0) throw new RangeError('qty must be a positive integer')
    this.stock.set(sku, (this.stock.get(sku) ?? 0) + qty)
    return this.available(sku)
  }

  reserved(sku) {
    let total = 0
    for (const r of this.reservations.values()) {
      if (r.sku === sku && r.status === 'held') total += r.qty
    }
    return total
  }

  available(sku) {
    return (this.stock.get(sku) ?? 0) - this.reserved(sku)
  }

  reserve(sku, qty, { now = Date.now(), ttlMs = DEFAULT_TTL_MS } = {}) {
    if (!Number.isInteger(qty) || qty < 1) throw new RangeError('qty must be a positive integer')
    this.expire(now)
    if (qty > this.available(sku)) {
      return { ok: false, reason: 'insufficient', available: this.available(sku) }
    }
    const id = `R${this.nextId++}`
    this.reservations.set(id, { id, sku, qty, status: 'held', expiresAt: now + ttlMs })
    return { ok: true, id }
  }

  commit(id) {
    const r = this.reservations.get(id)
    if (!r) throw new Error(`unknown reservation ${id}`)
    if (r.status !== 'held') throw new Error(`reservation ${id} is ${r.status}`)
    r.status = 'committed'
    this.stock.set(r.sku, this.stock.get(r.sku) - r.qty)
    return r
  }

  release(id) {
    const r = this.reservations.get(id)
    if (!r || r.status !== 'held') return false
    r.status = 'released'
    return true
  }

  expire(now = Date.now()) {
    let count = 0
    for (const r of this.reservations.values()) {
      if (r.status === 'held' && r.expiresAt <= now) {
        r.status = 'expired'
        count++
      }
    }
    return count
  }

  lowStock() {
    const out = []
    for (const sku of this.stock.keys()) {
      if (this.available(sku) <= this.lowStockThreshold) out.push(sku)
    }
    return out.sort()
  }
}
