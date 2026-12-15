'use strict'

const money = require('./money')
const validate = require('./validate')
const { AuthError, hasRole, isStaff } = require('./auth')

const STATES = ['draft', 'placed', 'paid', 'shipped', 'delivered', 'cancelled', 'refunded']

const TRANSITIONS = {
  draft: ['placed', 'cancelled'],
  placed: ['paid', 'cancelled'],
  paid: ['shipped', 'cancelled', 'refunded'],
  shipped: ['delivered', 'refunded'],
  delivered: ['refunded'],
  cancelled: [],
  refunded: [],
}

class OrderError extends Error {
  constructor(message, details = {}) {
    super(message)
    this.name = 'OrderError'
    this.status = 422
    this.details = details
  }
}

function defaultIds() {
  let n = 0
  return () => {
    n += 1
    return `ORD-${String(n).padStart(7, '0')}`
  }
}

class OrderService {
  constructor({ inventory, config, taxRates = {}, discountCodes = {}, clock = () => Date.now(), nextId = defaultIds() }) {
    this.inventory = inventory
    this.config = config
    this.taxRates = taxRates
    this.discountCodes = discountCodes
    this.clock = clock
    this.nextId = nextId
    this.orders = new Map()
    this.redemptions = new Map()
    this.invoiceSeq = 0
  }

  // Lines are { sku, qty, unitPriceMinor, category }. Prices are gross of discount, net of tax.
  createOrder(customer, lines, { currency, warehouse } = {}) {
    if (!customer || typeof customer.id !== 'string') throw new OrderError('customer is required')
    const cur = currency || this.config.currency
    money.assertCurrency(cur)
    const wh = validate.warehouse(warehouse || this.config.defaultWarehouse)
    if (!Array.isArray(lines) || lines.length === 0) throw new OrderError('an order needs at least one line')
    if (lines.length > this.config.maxLinesPerOrder) {
      throw new OrderError(`too many lines: ${lines.length} > ${this.config.maxLinesPerOrder}`)
    }
    const seen = new Set()
    const normalized = lines.map((line, i) => {
      const sku = validate.sku(line.sku)
      if (seen.has(sku)) throw new OrderError(`duplicate sku on line ${i + 1}: ${sku}`)
      seen.add(sku)
      const qty = validate.quantity(line.qty)
      if (!Number.isInteger(line.unitPriceMinor) || line.unitPriceMinor < 0) {
        throw new OrderError(`invalid price on line ${i + 1}`)
      }
      const category = line.category || 'standard'
      if (!Object.prototype.hasOwnProperty.call(this.taxRates, category)) {
        throw new OrderError(`no tax rate for category ${category}`)
      }
      return { sku, qty, unitPriceMinor: line.unitPriceMinor, category }
    })
    const order = {
      id: this.nextId(),
      customerId: customer.id,
      currency: cur,
      warehouse: wh,
      lines: normalized,
      state: 'draft',
      discountCode: null,
      reservations: [],
      payments: [],
      refunds: [],
      createdAt: this.clock(),
      history: [],
    }
    order.totals = this.computeTotals(order)
    this.orders.set(order.id, order)
    return order
  }

  get(id) {
    const order = this.orders.get(id)
    if (!order) throw new OrderError(`unknown order: ${id}`)
    return order
  }

  lineTotal(line) {
    return line.qty * line.unitPriceMinor
  }

  discountFor(order, subtotal) {
    if (!order.discountCode) return 0
    const code = this.discountCodes[order.discountCode]
    if (!code) return 0
    if (code.kind === 'percent') return money.applyRate(subtotal, code.basisPoints)
    if (code.kind === 'fixed') return Math.min(code.amountMinor, subtotal)
    return 0
  }

  // Tax is charged per line on the discounted line amount; the discount is spread pro rata.
  computeTotals(order) {
    const subtotal = money.sum(order.lines.map(l => this.lineTotal(l)))
    const discount = this.discountFor(order, subtotal)
    let taxed = 0
    let tax = 0
    order.lines.forEach((line, i) => {
      const gross = this.lineTotal(line)
      const isLast = i === order.lines.length - 1
      const lineDiscount = isLast ? discount - taxed : Math.round((discount * gross) / (subtotal || 1))
      taxed += lineDiscount
      tax += money.applyRate(gross - lineDiscount, this.taxRates[line.category])
    })
    const afterDiscount = subtotal - discount
    const shipping = afterDiscount >= this.config.freeShippingFromMinor ? 0 : this.config.shippingFlatMinor
    return { subtotal, discount, tax, shipping, total: afterDiscount + tax + shipping }
  }

  applyDiscount(orderId, codeName, customer) {
    const order = this.get(orderId)
    if (order.state !== 'draft') throw new OrderError('discounts can only be added to a draft order')
    if (order.customerId !== customer.id) throw new AuthError('not your order')
    const code = this.discountCodes[codeName]
    if (!code) throw new OrderError(`unknown discount code: ${codeName}`)
    const now = this.clock()
    if (code.expiresAt !== undefined && now >= code.expiresAt) throw new OrderError(`discount code expired: ${codeName}`)
    const subtotal = money.sum(order.lines.map(l => this.lineTotal(l)))
    if (code.minSubtotalMinor !== undefined && subtotal < code.minSubtotalMinor) {
      throw new OrderError(`order is below the minimum for ${codeName}`)
    }
    if (code.oncePerCustomer) {
      const used = this.redemptions.get(codeName) || new Set()
      if (used.has(customer.id)) throw new OrderError(`discount code already used: ${codeName}`)
    }
    order.discountCode = codeName
    order.totals = this.computeTotals(order)
    return order.totals
  }

  transition(order, to, note) {
    if (!STATES.includes(to)) throw new OrderError(`unknown state: ${to}`)
    const allowed = TRANSITIONS[order.state]
    if (!allowed.includes(to)) throw new OrderError(`cannot move order from ${order.state} to ${to}`)
    order.history.push({ at: this.clock(), from: order.state, to, note: note || null })
    order.state = to
  }

  place(orderId, customer) {
    const order = this.get(orderId)
    if (order.customerId !== customer.id) throw new AuthError('not your order')
    if (order.state !== 'draft') throw new OrderError(`order ${orderId} is already ${order.state}`)
    const once = Boolean(order.discountCode && this.discountCodes[order.discountCode].oncePerCustomer)
    if (once && (this.redemptions.get(order.discountCode) || new Set()).has(customer.id)) throw new OrderError(`discount code already used: ${order.discountCode}`)
    const ids = []
    try {
      for (const line of order.lines) {
        ids.push(this.inventory.reserve(line.sku, order.warehouse, line.qty, this.config.reservationTtlMs))
      }
    } catch (err) {
      for (const id of ids) this.inventory.release(id)
      throw err
    }
    order.reservations = ids
    this.transition(order, 'placed')
    if (once) this.redemptions.set(order.discountCode, (this.redemptions.get(order.discountCode) || new Set()).add(customer.id))
    return order
  }

  pay(orderId, payment) {
    const order = this.get(orderId)
    if (order.state !== 'placed') throw new OrderError(`order ${orderId} is not awaiting payment`)
    if (payment.currency !== order.currency) throw new OrderError('payment currency does not match the order')
    if (payment.amountMinor !== order.totals.total) {
      throw new OrderError('payment amount does not match the order total', { expected: order.totals.total, got: payment.amountMinor })
    }
    if (order.reservations.some(id => this.inventory.getReservation(id).expiresAt <= this.clock())) throw new OrderError('the reservation has lapsed; place the order again')
    for (const id of order.reservations) this.inventory.commit(id, order.id)
    order.reservations = []
    order.payments.push({ at: this.clock(), amountMinor: payment.amountMinor, method: payment.method, reference: payment.reference })
    order.invoiceNumber = this.nextInvoiceNumber()
    this.transition(order, 'paid')
    return order
  }

  nextInvoiceNumber() {
    this.invoiceSeq += 1
    const year = new Date(this.clock()).getUTCFullYear()
    return `INV-${year}-${String(this.invoiceSeq).padStart(6, '0')}`
  }

  paidMinor(order) {
    return money.sum(order.payments.map(p => p.amountMinor))
  }

  refundedMinor(order) {
    return money.sum(order.refunds.map(r => r.amountMinor))
  }

  cancel(orderId, actor, reason) {
    const order = this.get(orderId)
    const own = order.customerId === actor.id
    if (!own && !isStaff(actor)) throw new AuthError('only the customer or staff can cancel this order')
    if (own && !isStaff(actor) && order.state === 'paid') {
      throw new OrderError('a paid order can only be cancelled by staff')
    }
    for (const id of order.reservations) this.inventory.release(id)
    order.reservations = []
    this.transition(order, 'cancelled', reason)
    if (this.paidMinor(order) > 0) {
      order.refunds.push({ at: this.clock(), amountMinor: this.paidMinor(order) - this.refundedMinor(order), reason: 'cancelled' })
    }
    return order
  }

  refund(orderId, actor, amountMinor, reason) {
    if (!hasRole(actor, 'admin') && !hasRole(actor, 'support')) throw new AuthError('refunds need support or admin')
    const order = this.get(orderId)
    if (!['paid', 'shipped', 'delivered'].includes(order.state)) {
      throw new OrderError(`order ${orderId} cannot be refunded in state ${order.state}`)
    }
    if (!Number.isInteger(amountMinor) || amountMinor <= 0) throw new OrderError('refund amount must be a positive integer')
    const refundable = this.paidMinor(order) - this.refundedMinor(order)
    if (amountMinor > refundable) {
      throw new OrderError('refund exceeds the amount still refundable', { refundable, requested: amountMinor })
    }
    order.refunds.push({ at: this.clock(), amountMinor, reason: reason || null, by: actor.id })
    if (this.refundedMinor(order) === this.paidMinor(order)) this.transition(order, 'refunded')
    return { refundedMinor: this.refundedMinor(order), remainingMinor: this.paidMinor(order) - this.refundedMinor(order) }
  }

  ship(orderId, actor, { carrier, tracking }) {
    if (!isStaff(actor)) throw new AuthError('only staff can ship orders')
    const order = this.get(orderId)
    if (order.state !== 'paid') throw new OrderError(`order ${orderId} is not paid`)
    order.shipment = {
      carrier: validate.nonEmptyString(carrier, 'carrier', 40),
      tracking: validate.nonEmptyString(tracking, 'tracking', 64),
      at: this.clock(),
    }
    this.transition(order, 'shipped')
    return order
  }

  markDelivered(orderId, actor) {
    if (!isStaff(actor)) throw new AuthError('only staff can confirm delivery')
    const order = this.get(orderId)
    this.transition(order, 'delivered')
    return order
  }

  canView(user, order) {
    if (!user) return false
    if (isStaff(user)) return true
    return order.customerId === user.id
  }

  view(user, orderId) {
    const order = this.get(orderId)
    if (!this.canView(user, order)) throw new AuthError('not allowed to view this order')
    const { history, ...rest } = order
    return isStaff(user) ? order : { ...rest, payments: order.payments.map(p => ({ at: p.at, amountMinor: p.amountMinor })) }
  }

  // Lists a customer's orders, newest first. Pages are 1-based.
  listOrders(user, { customerId, state, page = 1, pageSize = 20 } = {}) {
    const target = customerId || user.id
    if (target !== user.id && !isStaff(user)) throw new AuthError('cannot list orders of another customer')
    const size = Math.min(Math.max(1, Number(pageSize) || 20), this.config.pageSizeMax)
    const p = Math.max(1, Number(page) || 1)
    const all = [...this.orders.values()]
      .filter(o => o.customerId === target)
      .filter(o => !state || o.state === state)
      .sort((a, b) => b.createdAt - a.createdAt || b.id.localeCompare(a.id))
    const start = (p - 1) * size
    return { page: p, pageSize: size, total: all.length, orders: all.slice(start, start + size) }
  }

  // Revenue for one UTC calendar day, per currency, net of refunds made that day.
  dailyRevenue(day) {
    const start = Date.parse(`${day}T00:00:00Z`)
    if (Number.isNaN(start)) throw new OrderError(`invalid day: ${day}`)
    const end = start + 86400000
    const totals = {}
    for (const order of this.orders.values()) {
      for (const p of order.payments) {
        if (p.at >= start && p.at < end) totals[order.currency] = (totals[order.currency] || 0) + p.amountMinor
      }
      for (const r of order.refunds) {
        if (r.at >= start && r.at < end) totals[order.currency] = (totals[order.currency] || 0) - r.amountMinor
      }
    }
    return totals
  }

  // Splits an order's total across several gift cards as evenly as possible.
  splitPayment(orderId, cards) {
    const order = this.get(orderId)
    if (!Array.isArray(cards) || cards.length === 0) throw new OrderError('at least one card is needed')
    const parts = money.splitEvenly(order.totals.total, cards.length)
    return cards.map((card, i) => ({ card, amountMinor: parts[i] }))
  }

  reorderFrom(orderId, customer) {
    const previous = this.get(orderId)
    if (previous.customerId !== customer.id) throw new AuthError('not your order')
    const lines = previous.lines.map(l => ({ sku: l.sku, qty: l.qty, unitPriceMinor: l.unitPriceMinor, category: l.category }))
    return this.createOrder(customer, lines, { currency: previous.currency, warehouse: previous.warehouse })
  }

  updateLineQty(orderId, customer, sku, qty) {
    const order = this.get(orderId)
    if (order.customerId !== customer.id) throw new AuthError('not your order')
    if (order.state !== 'draft') throw new OrderError('only draft orders can be edited')
    const line = order.lines.find(l => l.sku === sku)
    if (!line) throw new OrderError(`no line for ${sku}`)
    const n = validate.quantity(qty, { allowZero: true })
    if (n === 0) {
      if (order.lines.length === 1) throw new OrderError('an order needs at least one line')
      order.lines = order.lines.filter(l => l.sku !== sku)
    } else {
      line.qty = n
    }
    order.totals = this.computeTotals(order)
    return order.totals
  }

  // Customer-facing receipt text.
  receipt(orderId, user) {
    const order = this.get(orderId)
    if (!this.canView(user, order)) throw new AuthError('not allowed to view this order')
    const cur = order.currency
    const rows = order.lines.map(l => `${l.sku}  x${l.qty}  ${money.format(this.lineTotal(l), cur)}`)
    const t = order.totals
    rows.push(`Subtotal  ${money.format(t.subtotal, cur)}`)
    if (t.discount > 0) rows.push(`Discount  -${money.format(t.discount, cur)}`)
    rows.push(`Tax       ${money.format(t.tax, cur)}`)
    rows.push(`Shipping  ${money.format(t.shipping, cur)}`)
    rows.push(`Total     ${money.format(t.total, cur)}`)
    const refunded = this.refundedMinor(order)
    if (refunded > 0) rows.push(`Refunded  -${money.format(refunded, cur)}`)
    return rows.join('\n')
  }

  // Orders placed but not paid before their reservations lapse are cancelled.
  sweepUnpaid() {
    const now = this.clock()
    const cancelled = []
    for (const order of this.orders.values()) {
      if (order.state !== 'placed') continue
      const placedAt = order.history.filter(h => h.to === 'placed').map(h => h.at).pop()
      if (placedAt !== undefined && now - placedAt >= this.config.reservationTtlMs) {
        for (const id of order.reservations) {
          try {
            this.inventory.release(id)
          } catch (err) {
            if (err.name !== 'StockError') throw err
          }
        }
        order.reservations = []
        this.transition(order, 'cancelled', 'payment not received in time')
        cancelled.push(order.id)
      }
    }
    return cancelled
  }

  // Returns are accepted for 30 days after delivery.
  canReturn(orderId, now = this.clock()) {
    const order = this.get(orderId)
    if (order.state !== 'delivered') return false
    const deliveredAt = order.history.filter(h => h.to === 'delivered').map(h => h.at).pop()
    return now - deliveredAt <= 30 * 86400000
  }

  addNote(orderId, actor, text) {
    if (!isStaff(actor)) throw new AuthError('only staff can add notes')
    const order = this.get(orderId)
    order.notes = order.notes || []
    order.notes.push({ at: this.clock(), by: actor.id, text: validate.nonEmptyString(text, 'note', 1000) })
    return order.notes.length
  }

  // CSV export for the finance team. Cells that start with a formula character are prefixed with a quote.
  exportCsv(actor, orders = [...this.orders.values()]) {
    if (!hasRole(actor, 'admin')) throw new AuthError('export needs admin')
    const cell = value => {
      let s = value === null || value === undefined ? '' : String(value)
      if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
    }
    const header = ['id', 'customer', 'state', 'currency', 'total', 'paid', 'refunded', 'invoice']
    const rows = orders.map(o => [
      o.id,
      o.customerId,
      o.state,
      o.currency,
      money.fromMinor(o.totals.total, o.currency),
      money.fromMinor(this.paidMinor(o), o.currency),
      money.fromMinor(this.refundedMinor(o), o.currency),
      o.invoiceNumber || '',
    ].map(cell).join(','))
    return [header.join(','), ...rows].join('\n')
  }

  stats(actor) {
    if (!hasRole(actor, 'admin')) throw new AuthError('stats need admin')
    const byState = Object.fromEntries(STATES.map(s => [s, 0]))
    for (const order of this.orders.values()) byState[order.state] += 1
    return { orders: this.orders.size, byState }
  }
}

module.exports = { OrderService, OrderError, STATES, TRANSITIONS }
