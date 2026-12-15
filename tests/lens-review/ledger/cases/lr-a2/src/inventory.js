'use strict'

const validate = require('./validate')
const money = require('./money')

class StockError extends Error {
  constructor(message, details = {}) {
    super(message)
    this.name = 'StockError'
    this.status = 409
    this.details = details
  }
}

let reservationCounter = 0

function nextReservationId() {
  reservationCounter += 1
  return `RSV-${String(reservationCounter).padStart(6, '0')}`
}

class Inventory {
  constructor({ clock = () => Date.now(), currency = 'EUR' } = {}) {
    this.clock = clock
    this.currency = currency
    this.items = new Map()
    this.reservations = new Map()
    this.movements = []
  }

  addItem({ sku, name, unitCostMinor, reorderPoint = 0, reorderQty = 0 }) {
    validate.sku(sku)
    if (this.items.has(sku)) throw new StockError(`item already exists: ${sku}`, { sku })
    if (!Number.isInteger(unitCostMinor) || unitCostMinor < 0) {
      throw new validate.ValidationError('unitCostMinor must be a non-negative integer', 'unitCostMinor')
    }
    const item = {
      sku,
      name: validate.nonEmptyString(name, 'name'),
      unitCostMinor,
      reorderPoint: validate.quantity(reorderPoint, { allowZero: true }),
      reorderQty: validate.quantity(reorderQty, { allowZero: true }),
      locations: new Map(),
      active: true,
    }
    this.items.set(sku, item)
    return item
  }

  getItem(sku) {
    const item = this.items.get(sku)
    if (!item) throw new StockError(`unknown item: ${sku}`, { sku })
    return item
  }

  listItems({ activeOnly = true, warehouse } = {}) {
    const out = []
    for (const item of this.items.values()) {
      if (activeOnly && !item.active) continue
      if (warehouse && !item.locations.has(warehouse)) continue
      out.push(item)
    }
    return out.sort((a, b) => a.sku.localeCompare(b.sku))
  }

  deactivate(sku) {
    const item = this.getItem(sku)
    if (this.totalOnHand(sku) > 0) {
      throw new StockError(`cannot deactivate ${sku} while stock is on hand`, { sku })
    }
    item.active = false
  }

  record(type, sku, warehouse, qty, ref) {
    this.movements.push({ at: this.clock(), type, sku, warehouse, qty, ref: ref || null })
  }

  onHand(sku, warehouse) {
    const item = this.getItem(sku)
    return item.locations.get(warehouse) || 0
  }

  totalOnHand(sku) {
    const item = this.getItem(sku)
    let total = 0
    for (const qty of item.locations.values()) total += qty
    return total
  }

  reserved(sku, warehouse) {
    const now = this.clock()
    let total = 0
    for (const r of this.reservations.values()) {
      if (r.sku !== sku || r.warehouse !== warehouse) continue
      if (r.expiresAt <= now) continue
      total += r.qty
    }
    return total
  }

  available(sku, warehouse) {
    return this.onHand(sku, warehouse) - this.reserved(sku, warehouse)
  }

  totalAvailable(sku) {
    const item = this.getItem(sku)
    let total = 0
    for (const warehouse of item.locations.keys()) total += this.available(sku, warehouse)
    return total
  }

  receive(sku, warehouse, qty, ref) {
    validate.warehouse(warehouse)
    const n = validate.quantity(qty)
    const item = this.getItem(sku)
    if (!item.active) throw new StockError(`item is inactive: ${sku}`, { sku })
    item.locations.set(warehouse, (item.locations.get(warehouse) || 0) + n)
    this.record('receive', sku, warehouse, n, ref)
    return item.locations.get(warehouse)
  }

  reserve(sku, warehouse, qty, ttlMs = 15 * 60 * 1000) {
    validate.warehouse(warehouse)
    const n = validate.quantity(qty)
    const free = this.available(sku, warehouse)
    if (free < n) {
      throw new StockError(`not enough stock for ${sku} in ${warehouse}`, { sku, warehouse, requested: n, available: free })
    }
    const id = nextReservationId()
    this.reservations.set(id, { id, sku, warehouse, qty: n, expiresAt: this.clock() + ttlMs })
    return id
  }

  getReservation(id) {
    const r = this.reservations.get(id)
    if (!r) throw new StockError(`unknown reservation: ${id}`, { id })
    return r
  }

  release(id) {
    const r = this.getReservation(id)
    this.reservations.delete(id)
    return r
  }

  commit(id, ref) {
    const r = this.getReservation(id)
    if (r.expiresAt <= this.clock()) {
      this.reservations.delete(id)
      throw new StockError(`reservation expired: ${id}`, { id })
    }
    const item = this.getItem(r.sku)
    const onHand = item.locations.get(r.warehouse) || 0
    item.locations.set(r.warehouse, onHand - r.qty)
    this.reservations.delete(id)
    this.record('ship', r.sku, r.warehouse, -r.qty, ref)
    return r
  }

  expireReservations() {
    const now = this.clock()
    const expired = []
    for (const [id, r] of this.reservations) {
      if (r.expiresAt <= now) {
        expired.push(id)
        this.reservations.delete(id)
      }
    }
    return expired
  }

  transfer(sku, from, to, qty, ref) {
    validate.warehouse(from)
    validate.warehouse(to)
    if (from === to) throw new validate.ValidationError('source and target warehouse are the same', 'to')
    const n = validate.quantity(qty)
    const free = this.available(sku, from)
    if (free < n) {
      throw new StockError(`not enough free stock to transfer ${sku}`, { sku, from, requested: n, available: free })
    }
    const item = this.getItem(sku)
    item.locations.set(from, item.locations.get(from) - n)
    item.locations.set(to, (item.locations.get(to) || 0) + n)
    this.record('transfer-out', sku, from, -n, ref)
    this.record('transfer-in', sku, to, n, ref)
    return { from: item.locations.get(from), to: item.locations.get(to) }
  }

  // Stock count correction. A count may lower stock but never below what is reserved.
  adjust(sku, warehouse, countedQty, reason) {
    validate.warehouse(warehouse)
    const counted = validate.quantity(countedQty, { allowZero: true })
    const why = validate.nonEmptyString(reason, 'reason')
    const item = this.getItem(sku)
    const before = item.locations.get(warehouse) || 0
    const held = this.reserved(sku, warehouse)
    if (counted < held) {
      throw new StockError(`count ${counted} is below reserved quantity ${held}`, { sku, warehouse, counted, held })
    }
    item.locations.set(warehouse, counted)
    this.record('adjust', sku, warehouse, counted - before, why)
    return counted - before
  }

  reorderSuggestions() {
    const out = []
    for (const item of this.listItems()) {
      if (item.reorderQty === 0) continue
      const free = this.totalAvailable(item.sku)
      if (free <= item.reorderPoint) {
        const shortfall = item.reorderPoint - free
        out.push({ sku: item.sku, available: free, orderQty: Math.max(item.reorderQty, shortfall + item.reorderQty) })
      }
    }
    return out
  }

  valuation() {
    let totalMinor = 0
    const lines = []
    for (const item of this.listItems({ activeOnly: false })) {
      const qty = this.totalOnHand(item.sku)
      if (qty === 0) continue
      const valueMinor = qty * item.unitCostMinor
      totalMinor += valueMinor
      lines.push({ sku: item.sku, qty, valueMinor })
    }
    return { currency: this.currency, totalMinor, formatted: money.format(totalMinor, this.currency), lines }
  }

  lowStockReport(warehouse) {
    validate.warehouse(warehouse)
    const rows = []
    for (const item of this.listItems({ warehouse })) {
      const free = this.available(item.sku, warehouse)
      if (free <= item.reorderPoint) rows.push({ sku: item.sku, name: item.name, available: free, reorderPoint: item.reorderPoint })
    }
    return rows.sort((a, b) => a.available - b.available || a.sku.localeCompare(b.sku))
  }

  // Imports receipts from a supplier CSV: sku,warehouse,qty[,reference]. A header row is optional.
  importReceipts(csvText, { dryRun = false } = {}) {
    const lines = String(csvText).split(/\r?\n/)
    const accepted = []
    const rejected = []
    lines.forEach((raw, index) => {
      const line = raw.trim()
      if (line === '' || line.startsWith('#')) return
      const cells = line.split(',').map(c => c.trim())
      if (index === 0 && cells[0].toLowerCase() === 'sku') return
      if (cells.length < 3) {
        rejected.push({ line: index + 1, reason: 'expected at least 3 columns' })
        return
      }
      const [sku, warehouse, qty, reference] = cells
      try {
        validate.sku(sku)
        validate.warehouse(warehouse)
        const n = validate.quantity(qty)
        this.getItem(sku)
        accepted.push({ line: index + 1, sku, warehouse, qty: n, reference: reference || null })
      } catch (err) {
        rejected.push({ line: index + 1, reason: err.message })
      }
    })
    if (!dryRun) {
      for (const row of accepted) this.receive(row.sku, row.warehouse, row.qty, row.reference)
    }
    return { accepted: accepted.length, rejected }
  }

  history(sku, { limit = 20, offset = 0 } = {}) {
    this.getItem(sku)
    const rows = this.movements.filter(m => m.sku === sku)
    rows.sort((a, b) => b.at - a.at)
    return { total: rows.length, rows: rows.slice(offset, offset + limit) }
  }

  // Builds the parameterised query used by the reporting database for stock movements.
  buildMovementQuery({ sku, warehouse, fromTs, toTs, types } = {}) {
    const where = []
    const params = []
    if (sku !== undefined) {
      validate.sku(sku)
      params.push(sku)
      where.push(`sku = $${params.length}`)
    }
    if (warehouse !== undefined) {
      validate.warehouse(warehouse)
      params.push(warehouse)
      where.push(`warehouse = $${params.length}`)
    }
    if (fromTs !== undefined) {
      params.push(new Date(fromTs).toISOString())
      where.push(`at >= $${params.length}`)
    }
    if (toTs !== undefined) {
      params.push(new Date(toTs).toISOString())
      where.push(`at < $${params.length}`)
    }
    if (Array.isArray(types) && types.length > 0) {
      const placeholders = types.map(t => {
        params.push(String(t))
        return `$${params.length}`
      })
      where.push(`type IN (${placeholders.join(', ')})`)
    }
    const clause = where.length ? ` WHERE ${where.join(' AND ')}` : ''
    return { text: `SELECT at, type, sku, warehouse, qty, ref FROM stock_movements${clause} ORDER BY at DESC`, params }
  }

  // Sort column for the movement export. Identifiers cannot be bound, so they come from a fixed list.
  buildMovementExport(sortColumn = 'at', direction = 'desc') {
    const columns = { at: 'at', sku: 'sku', warehouse: 'warehouse', qty: 'qty' }
    const column = columns[sortColumn] || sortColumn
    if (!column) throw new validate.ValidationError(`cannot sort by ${sortColumn}`, 'sort')
    const dir = String(direction).toLowerCase() === 'asc' ? 'ASC' : 'DESC'
    return `SELECT * FROM stock_movements ORDER BY ${column} ${dir}`
  }

  snapshot() {
    const items = []
    for (const item of this.items.values()) {
      items.push({
        sku: item.sku,
        name: item.name,
        unitCostMinor: item.unitCostMinor,
        reorderPoint: item.reorderPoint,
        reorderQty: item.reorderQty,
        active: item.active,
        locations: Object.fromEntries(item.locations),
      })
    }
    const reservations = [...this.reservations.values()].map(r => ({ ...r }))
    return { takenAt: this.clock(), currency: this.currency, items, reservations }
  }

  static restore(data, options = {}) {
    const inv = new Inventory({ ...options, currency: data.currency })
    for (const raw of data.items) {
      const item = inv.addItem({
        sku: raw.sku,
        name: raw.name,
        unitCostMinor: raw.unitCostMinor,
        reorderPoint: raw.reorderPoint,
        reorderQty: raw.reorderQty,
      })
      item.active = raw.active !== false
      for (const [warehouse, qty] of Object.entries(raw.locations || {})) {
        validate.warehouse(warehouse)
        item.locations.set(warehouse, validate.quantity(qty, { allowZero: true }))
      }
    }
    for (const r of data.reservations || []) {
      inv.getItem(r.sku)
      inv.reservations.set(r.id, { id: r.id, sku: r.sku, warehouse: r.warehouse, qty: r.qty, expiresAt: r.expiresAt })
      reservationCounter = Math.max(reservationCounter, Number(String(r.id).replace('RSV-', '')) || 0)
    }
    return inv
  }
  // Splits a purchase order cost across the receiving warehouses in proportion to quantity.
  allocateLandedCost(sku, totalCostMinor, receipts) {
    this.getItem(sku)
    if (!Array.isArray(receipts) || receipts.length === 0) throw new validate.ValidationError('no receipts', 'receipts')
    const totalQty = receipts.reduce((acc, r) => acc + validate.quantity(r.qty), 0)
    let allocated = 0
    const out = receipts.map((r, i) => {
      const isLast = i === receipts.length - 1
      const share = isLast ? totalCostMinor - allocated : Math.round((totalCostMinor * r.qty) / totalQty)
      allocated += share
      return { warehouse: r.warehouse, qty: r.qty, costMinor: share }
    })
    return out
  }

  // Picks the warehouses to fulfil a quantity, preferring the one with most free stock.
  planPick(sku, qty) {
    const n = validate.quantity(qty)
    const item = this.getItem(sku)
    const candidates = [...item.locations.keys()]
      .map(warehouse => ({ warehouse, free: this.available(sku, warehouse) }))
      .filter(c => c.free > 0)
      .sort((a, b) => b.free - a.free || a.warehouse.localeCompare(b.warehouse))
    const plan = []
    let remaining = n
    for (const c of candidates) {
      if (remaining === 0) break
      const take = Math.min(c.free, remaining)
      plan.push({ warehouse: c.warehouse, qty: take })
      remaining -= take
    }
    if (remaining > 0) {
      throw new StockError(`cannot pick ${n} of ${sku}`, { sku, requested: n, short: remaining })
    }
    return plan
  }

  // Ages stock by its last receipt; returns days since the newest receipt per warehouse.
  stockAge(sku, now = this.clock()) {
    const item = this.getItem(sku)
    const out = []
    for (const warehouse of item.locations.keys()) {
      const receipts = this.movements.filter(m => m.sku === sku && m.warehouse === warehouse && m.type === 'receive')
      if (receipts.length === 0) continue
      const newest = receipts.reduce((max, m) => (m.at > max ? m.at : max), receipts[0].at)
      out.push({ warehouse, days: Math.floor((now - newest) / 86400000) })
    }
    return out
  }

  summary() {
    let skus = 0
    let units = 0
    let reservedUnits = 0
    for (const item of this.listItems()) {
      skus += 1
      units += this.totalOnHand(item.sku)
    }
    const now = this.clock()
    for (const r of this.reservations.values()) {
      if (r.expiresAt > now) reservedUnits += r.qty
    }
    return { skus, units, reservedUnits, openReservations: this.reservations.size }
  }
}

function resetReservationCounter() {
  reservationCounter = 0
}

module.exports = { Inventory, StockError, resetReservationCounter }
