#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'src' 'test'
cat > 'README.md' <<'EOF'
# order-quotes

Computes the price quote for a shopping basket: line totals, coupon discount,
shipping, and VAT. All money values are integers in cents.

```js
const { quote } = require('./src/orders')
quote({ items, coupon, country, now })
```

- Coupons are valid until their `expiresAt` timestamp (milliseconds) and up to `maxUses` redemptions.
- Shipping is free from 150.00 in the domestic zone (PL).
- VAT is charged on the discounted goods total plus shipping.
EOF
cat > 'package.json' <<'EOF'
{
  "name": "order-quotes",
  "version": "3.2.0",
  "private": true,
  "main": "src/orders.js",
  "scripts": {
    "test": "node --test"
  }
}
EOF
cat > 'src/orders.js' <<'EOF'
'use strict'

// ---------------------------------------------------------------------------
// Catalogue rules
// ---------------------------------------------------------------------------

const MAX_LINES = 50
const MAX_QTY = 99
const SKU_RE = /^[A-Z]{3}-\d{2,4}$/

const VAT_RATES = {
  PL: 0.23,
  DE: 0.19,
  CZ: 0.21,
  SK: 0.20,
  LT: 0.21,
}

const SHIPPING_ZONES = {
  PL: { zone: 'domestic', base: 1499, perKg: 0 },
  DE: { zone: 'eu-near', base: 2999, perKg: 150 },
  CZ: { zone: 'eu-near', base: 2499, perKg: 150 },
  SK: { zone: 'eu-near', base: 2499, perKg: 150 },
  LT: { zone: 'eu-far', base: 3499, perKg: 250 },
}

const FREE_SHIPPING_FROM = 15000

class QuoteError extends Error {
  constructor(code, message) {
    super(message)
    this.code = code
  }
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

function validateItem(item, index) {
  if (!item || typeof item !== 'object') {
    throw new QuoteError('bad_item', `item ${index} is not an object`)
  }
  if (!SKU_RE.test(item.sku)) {
    throw new QuoteError('bad_sku', `item ${index} has an invalid sku`)
  }
  if (!Number.isInteger(item.qty) || item.qty < 1 || item.qty > MAX_QTY) {
    throw new QuoteError('bad_qty', `item ${index} qty must be 1-${MAX_QTY}`)
  }
  if (!Number.isInteger(item.unitCents) || item.unitCents < 0) {
    throw new QuoteError('bad_price', `item ${index} has an invalid price`)
  }
  if (item.weightGrams !== undefined && (!Number.isInteger(item.weightGrams) || item.weightGrams < 0)) {
    throw new QuoteError('bad_weight', `item ${index} has an invalid weight`)
  }
}

function validateBasket(basket) {
  if (!basket || !Array.isArray(basket.items)) {
    throw new QuoteError('bad_basket', 'basket.items must be an array')
  }
  if (basket.items.length === 0) {
    throw new QuoteError('empty_basket', 'basket is empty')
  }
  if (basket.items.length > MAX_LINES) {
    throw new QuoteError('too_many_lines', `at most ${MAX_LINES} lines`)
  }
  basket.items.forEach(validateItem)
  if (!(basket.country in VAT_RATES)) {
    throw new QuoteError('bad_country', `we do not ship to ${basket.country}`)
  }
}

// ---------------------------------------------------------------------------
// Lines
// ---------------------------------------------------------------------------

function mergeLines(items) {
  const bySku = new Map()
  for (const item of items) {
    const prev = bySku.get(item.sku)
    if (prev) {
      if (prev.unitCents !== item.unitCents) {
        throw new QuoteError('price_mismatch', `sku ${item.sku} appears with two prices`)
      }
      prev.qty += item.qty
    } else {
      bySku.set(item.sku, { ...item })
    }
  }
  return [...bySku.values()]
}

function lineTotals(lines) {
  return lines.map(l => ({
    sku: l.sku,
    qty: l.qty,
    unitCents: l.unitCents,
    totalCents: l.unitCents * l.qty,
  }))
}

function goodsTotal(lines) {
  return lines.reduce((sum, l) => sum + l.totalCents, 0)
}

function totalWeight(items) {
  return items.reduce((sum, i) => sum + (i.weightGrams || 0) * i.qty, 0)
}

// ---------------------------------------------------------------------------
// Coupons
// ---------------------------------------------------------------------------

function checkCoupon(coupon, now) {
  if (!coupon) return { ok: false, reason: 'none' }
  if (now > coupon.expiresAt) return { ok: false, reason: 'expired' }
  if (coupon.maxUses !== undefined && coupon.uses >= coupon.maxUses) {
    return { ok: false, reason: 'used_up' }
  }
  return { ok: true }
}

function couponDiscount(coupon, goods, now) {
  const check = checkCoupon(coupon, now)
  if (!check.ok) return { cents: 0, applied: false, reason: check.reason }
  if (coupon.minGoodsCents && goods < coupon.minGoodsCents) {
    return { cents: 0, applied: false, reason: 'below_minimum' }
  }
  let cents = 0
  if (coupon.type === 'percent') {
    cents = Math.round((goods * coupon.value) / 100)
  } else if (coupon.type === 'fixed') {
    cents = coupon.value
  } else {
    return { cents: 0, applied: false, reason: 'unknown_type' }
  }
  return { cents: Math.min(cents, goods), applied: true, reason: null }
}

// ---------------------------------------------------------------------------
// Shipping
// ---------------------------------------------------------------------------

function shippingCost(country, discountedGoods, weightGrams) {
  const rule = SHIPPING_ZONES[country]
  if (rule.zone === 'domestic' && discountedGoods >= FREE_SHIPPING_FROM) return 0
  const kg = Math.ceil(weightGrams / 1000)
  return rule.base + kg * rule.perKg
}

// ---------------------------------------------------------------------------
// Tax
// ---------------------------------------------------------------------------

function vat(country, taxableCents) {
  return Math.round(taxableCents * VAT_RATES[country])
}

// ---------------------------------------------------------------------------
// Quote
// ---------------------------------------------------------------------------

function quote(basket) {
  validateBasket(basket)
  const now = basket.now ?? Date.now()
  const lines = lineTotals(mergeLines(basket.items))
  const goods = goodsTotal(lines)
  const discount = couponDiscount(basket.coupon, goods, now)
  const discountedGoods = goods - discount.cents
  const shipping = shippingCost(basket.country, discountedGoods, totalWeight(basket.items))
  const tax = vat(basket.country, discountedGoods + shipping)
  return {
    lines,
    goodsCents: goods,
    discountCents: discount.cents,
    couponApplied: discount.applied,
    couponReason: discount.reason,
    shippingCents: shipping,
    vatCents: tax,
    totalCents: discountedGoods + shipping + tax,
    currency: 'PLN',
  }
}

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

function formatCents(cents) {
  const sign = cents < 0 ? '-' : ''
  const abs = Math.abs(cents)
  const whole = Math.floor(abs / 100)
  const frac = String(abs % 100).padStart(2, '0')
  const grouped = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
  return `${sign}${grouped},${frac}`
}

function summaryLines(q) {
  const out = q.lines.map(l => `${l.sku} x${l.qty}  ${formatCents(l.totalCents)}`)
  out.push(`Goods     ${formatCents(q.goodsCents)}`)
  if (q.couponApplied) out.push(`Discount -${formatCents(q.discountCents)}`)
  out.push(`Shipping  ${formatCents(q.shippingCents)}`)
  out.push(`VAT       ${formatCents(q.vatCents)}`)
  out.push(`Total     ${formatCents(q.totalCents)} ${q.currency}`)
  return out
}

module.exports = {
  quote,
  summaryLines,
  formatCents,
  QuoteError,
  VAT_RATES,
  SHIPPING_ZONES,
  FREE_SHIPPING_FROM,
}
EOF
cat > 'test/orders.test.js' <<'EOF'
'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { quote, formatCents, QuoteError } = require('../src/orders')

const NOW = Date.UTC(2026, 3, 1)
const DAY = 24 * 3600 * 1000

function basket(extra = {}) {
  return {
    items: [
      { sku: 'MUG-01', qty: 2, unitCents: 1890, weightGrams: 400 },
      { sku: 'TEA-102', qty: 1, unitCents: 2450, weightGrams: 120 },
    ],
    country: 'PL',
    now: NOW,
    ...extra,
  }
}

test('plain domestic quote', () => {
  const q = quote(basket())
  assert.strictEqual(q.goodsCents, 6230)
  assert.strictEqual(q.shippingCents, 1499)
  assert.strictEqual(q.vatCents, Math.round((6230 + 1499) * 0.23))
})

test('free domestic shipping from 150.00', () => {
  const q = quote(basket({ items: [{ sku: 'POT-03', qty: 2, unitCents: 7500 }] }))
  assert.strictEqual(q.shippingCents, 0)
})

test('percent coupon', () => {
  const q = quote(basket({ coupon: { type: 'percent', value: 10, expiresAt: NOW + DAY } }))
  assert.strictEqual(q.discountCents, 623)
  assert.strictEqual(q.couponApplied, true)
})

test('expired coupon is ignored', () => {
  const q = quote(basket({ coupon: { type: 'fixed', value: 500, expiresAt: NOW - DAY } }))
  assert.strictEqual(q.discountCents, 0)
  assert.strictEqual(q.couponReason, 'expired')
})

test('rejects unknown country', () => {
  assert.throws(() => quote(basket({ country: 'US' })), QuoteError)
})

test('formats cents', () => {
  assert.strictEqual(formatCents(123456), '1 234,56')
  assert.strictEqual(formatCents(-5), '-0,05')
})
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-04-01T09:00:00Z' GIT_COMMITTER_DATE='2026-04-01T09:00:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Order quote engine'
git rm -q -- 'src/orders.js' 'test/orders.test.js'
mkdir -p 'src/orders' 'test'
cat > 'README.md' <<'EOF'
# order-quotes

Computes the price quote for a shopping basket: line totals, coupon discount,
shipping, and VAT. All money values are integers in cents.

```js
const { quote } = require('./src/orders')
quote({ items, coupon, country, now })
```

- Coupons are valid until their `expiresAt` timestamp (milliseconds) and up to `maxUses` redemptions.
- Shipping is free from 150.00 in the domestic zone (PL).
- VAT is charged on the discounted goods total plus shipping.

## Layout

| Module | Job |
|---|---|
| `src/orders/constants.js` | Catalogue limits, VAT rates, shipping zones |
| `src/orders/errors.js` | `QuoteError` and its codes |
| `src/orders/validate.js` | Basket and item validation |
| `src/orders/lines.js` | Merging duplicate SKUs, line totals, weight |
| `src/orders/coupons.js` | Coupon checks and discount amount |
| `src/orders/shipping.js` | Shipping cost per zone |
| `src/orders/tax.js` | VAT |
| `src/orders/quote.js` | Puts the steps together |
| `src/orders/format.js` | Money formatting and the printable summary |
EOF
cat > 'package.json' <<'EOF'
{
  "name": "order-quotes",
  "version": "3.3.0",
  "private": true,
  "main": "src/orders/index.js",
  "scripts": {
    "test": "node --test"
  }
}
EOF
cat > 'src/orders/constants.js' <<'EOF'
'use strict'

/** Most distinct lines a basket may hold. */
const MAX_LINES = 50

/** Highest quantity allowed on one line. */
const MAX_QTY = 99

/** Catalogue SKU: three capital letters, a dash, two to four digits. */
const SKU_RE = /^[A-Z]{3}-\d{2,4}$/

/**
 * VAT rate per destination country. A country missing here is a country we
 * do not ship to.
 */
const VAT_RATES = Object.freeze({
  PL: 0.23,
  DE: 0.19,
  CZ: 0.21,
  SK: 0.20,
  LT: 0.21,
})

/**
 * Shipping rule per destination country, in cents.
 * `base` is charged once per parcel, `perKg` for every started kilogram.
 */
const SHIPPING_ZONES = Object.freeze({
  PL: { zone: 'domestic', base: 1499, perKg: 0 },
  DE: { zone: 'eu-near', base: 2999, perKg: 150 },
  CZ: { zone: 'eu-near', base: 2499, perKg: 150 },
  SK: { zone: 'eu-near', base: 2499, perKg: 150 },
  LT: { zone: 'eu-far', base: 3499, perKg: 250 },
})

/** Discounted goods value, in cents, from which domestic shipping is free. */
const FREE_SHIPPING_FROM = 15000

module.exports = {
  MAX_LINES,
  MAX_QTY,
  SKU_RE,
  VAT_RATES,
  SHIPPING_ZONES,
  FREE_SHIPPING_FROM,
}
EOF
cat > 'src/orders/coupons.js' <<'EOF'
'use strict'

/**
 * @typedef {object} Coupon
 * @property {'percent'|'fixed'} type
 * @property {number} value percent (0-100) or cents
 * @property {number} expiresAt epoch milliseconds
 * @property {number} [maxUses]
 * @property {number} [uses]
 * @property {number} [minGoodsCents]
 */

const REASONS = Object.freeze({
  NONE: 'none',
  EXPIRED: 'expired',
  USED_UP: 'used_up',
  BELOW_MINIMUM: 'below_minimum',
  UNKNOWN_TYPE: 'unknown_type',
})

/**
 * Whether a coupon may be redeemed at `now`.
 * @param {Coupon | undefined} coupon
 * @param {number} now epoch milliseconds
 * @returns {{ok: true} | {ok: false, reason: string}}
 */
function checkCoupon(coupon, now) {
  if (!coupon) return { ok: false, reason: REASONS.NONE }
  if (now > coupon.expiresAt) return { ok: false, reason: REASONS.EXPIRED }
  const limited = coupon.maxUses !== undefined
  if (limited && coupon.uses >= coupon.maxUses) {
    return { ok: false, reason: REASONS.USED_UP }
  }
  return { ok: true }
}

/** Raw discount before the cap, or null for an unknown coupon type. */
function rawDiscount(coupon, goods) {
  switch (coupon.type) {
    case 'percent':
      return Math.round((goods * coupon.value) / 100)
    case 'fixed':
      return coupon.value
    default:
      return null
  }
}

/**
 * Discount in cents for the goods total. Never more than the goods total.
 * @param {Coupon | undefined} coupon
 * @param {number} goods goods total in cents
 * @param {number} now epoch milliseconds
 */
function couponDiscount(coupon, goods, now) {
  const check = checkCoupon(coupon, now)
  if (!check.ok) return { cents: 0, applied: false, reason: check.reason }
  if (coupon.minGoodsCents && goods < coupon.minGoodsCents) {
    return { cents: 0, applied: false, reason: REASONS.BELOW_MINIMUM }
  }
  const cents = rawDiscount(coupon, goods)
  if (cents === null) return { cents: 0, applied: false, reason: REASONS.UNKNOWN_TYPE }
  return { cents: Math.min(cents, goods), applied: true, reason: null }
}

module.exports = { checkCoupon, couponDiscount, REASONS }
EOF
cat > 'src/orders/errors.js' <<'EOF'
'use strict'

/**
 * Raised for any basket the engine refuses to price. `code` is stable and
 * safe to show to API clients; `message` is for logs.
 */
class QuoteError extends Error {
  /**
   * @param {string} code
   * @param {string} message
   */
  constructor(code, message) {
    super(message)
    this.name = 'QuoteError'
    this.code = code
  }
}

module.exports = { QuoteError }
EOF
cat > 'src/orders/format.js' <<'EOF'
'use strict'

/**
 * Formats cents the Polish way: space as the thousands separator and a
 * comma before the grosze, for example 123456 -> "1 234,56".
 * @param {number} cents
 */
function formatCents(cents) {
  const sign = cents < 0 ? '-' : ''
  const abs = Math.abs(cents)
  const whole = Math.floor(abs / 100)
  const frac = String(abs % 100).padStart(2, '0')
  const grouped = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
  return `${sign}${grouped},${frac}`
}

/**
 * Printable lines for a quote, used on the order confirmation page.
 * @param {ReturnType<import('./quote').quote>} q
 */
function summaryLines(q) {
  const out = q.lines.map(l => `${l.sku} x${l.qty}  ${formatCents(l.totalCents)}`)
  out.push(`Goods     ${formatCents(q.goodsCents)}`)
  if (q.couponApplied) out.push(`Discount -${formatCents(q.discountCents)}`)
  out.push(`Shipping  ${formatCents(q.shippingCents)}`)
  out.push(`VAT       ${formatCents(q.vatCents)}`)
  out.push(`Total     ${formatCents(q.totalCents)} ${q.currency}`)
  return out
}

module.exports = { formatCents, summaryLines }
EOF
cat > 'src/orders/index.js' <<'EOF'
'use strict'

// Public surface of the quote engine. Keep this list in step with the README.

const { quote } = require('./quote')
const { summaryLines, formatCents } = require('./format')
const { QuoteError } = require('./errors')
const { VAT_RATES, SHIPPING_ZONES, FREE_SHIPPING_FROM } = require('./constants')

module.exports = {
  quote,
  summaryLines,
  formatCents,
  QuoteError,
  VAT_RATES,
  SHIPPING_ZONES,
  FREE_SHIPPING_FROM,
}
EOF
cat > 'src/orders/lines.js' <<'EOF'
'use strict'

const { QuoteError } = require('./errors')

/**
 * Folds repeated SKUs into one line. Two entries for the same SKU must carry
 * the same unit price, otherwise the basket is inconsistent.
 * @param {import('./validate').Item[]} items
 */
function mergeLines(items) {
  const bySku = new Map()
  for (const item of items) {
    const prev = bySku.get(item.sku)
    if (!prev) {
      bySku.set(item.sku, { ...item })
      continue
    }
    if (prev.unitCents !== item.unitCents) {
      throw new QuoteError('price_mismatch', `sku ${item.sku} appears with two prices`)
    }
    prev.qty += item.qty
  }
  return [...bySku.values()]
}

/**
 * @param {import('./validate').Item[]} lines merged lines
 * @returns {{sku: string, qty: number, unitCents: number, totalCents: number}[]}
 */
function lineTotals(lines) {
  return lines.map(({ sku, qty, unitCents }) => ({
    sku,
    qty,
    unitCents,
    totalCents: unitCents * qty,
  }))
}

/** Sum of all line totals, in cents. */
function goodsTotal(lines) {
  let sum = 0
  for (const l of lines) sum += l.totalCents
  return sum
}

/** Parcel weight in grams; items without a weight count as zero. */
function totalWeight(items) {
  let grams = 0
  for (const i of items) grams += (i.weightGrams || 0) * i.qty
  return grams
}

module.exports = { mergeLines, lineTotals, goodsTotal, totalWeight }
EOF
cat > 'src/orders/quote.js' <<'EOF'
'use strict'

const { validateBasket } = require('./validate')
const { mergeLines, lineTotals, goodsTotal, totalWeight } = require('./lines')
const { couponDiscount } = require('./coupons')
const { shippingCost } = require('./shipping')
const { vat } = require('./tax')

/**
 * Prices a basket. Throws QuoteError for a basket that cannot be priced.
 * @param {{items: import('./validate').Item[], country: string,
 *   coupon?: import('./coupons').Coupon, now?: number}} basket
 */
function quote(basket) {
  validateBasket(basket)
  const now = basket.now ?? Date.now()

  const lines = lineTotals(mergeLines(basket.items))
  const goods = goodsTotal(lines)
  const discount = couponDiscount(basket.coupon, goods, now)
  const discountedGoods = goods - discount.cents
  const shipping = shippingCost(basket.country, discountedGoods, totalWeight(basket.items))
  const tax = vat(basket.country, discountedGoods + shipping)

  return {
    lines,
    goodsCents: goods,
    discountCents: discount.cents,
    couponApplied: discount.applied,
    couponReason: discount.reason,
    shippingCents: shipping,
    vatCents: tax,
    totalCents: discountedGoods + shipping + tax,
    currency: 'PLN',
  }
}

module.exports = { quote }
EOF
cat > 'src/orders/shipping.js' <<'EOF'
'use strict'

const { SHIPPING_ZONES, FREE_SHIPPING_FROM } = require('./constants')

/**
 * Shipping cost in cents.
 * @param {string} country destination, already validated
 * @param {number} discountedGoods goods total after the coupon, in cents
 * @param {number} weightGrams parcel weight
 */
function shippingCost(country, discountedGoods, weightGrams) {
  const rule = SHIPPING_ZONES[country]
  const freeDomestic = rule.zone === 'domestic' && discountedGoods >= FREE_SHIPPING_FROM
  if (freeDomestic) return 0
  const startedKg = Math.ceil(weightGrams / 1000)
  return rule.base + startedKg * rule.perKg
}

module.exports = { shippingCost }
EOF
cat > 'src/orders/tax.js' <<'EOF'
'use strict'

const { VAT_RATES } = require('./constants')

/**
 * VAT in cents, rounded once on the taxable total.
 * @param {string} country destination, already validated
 * @param {number} taxableCents discounted goods plus shipping
 */
function vat(country, taxableCents) {
  return Math.round(taxableCents * VAT_RATES[country])
}

module.exports = { vat }
EOF
cat > 'src/orders/validate.js' <<'EOF'
'use strict'

const { MAX_LINES, MAX_QTY, SKU_RE, VAT_RATES } = require('./constants')
const { QuoteError } = require('./errors')

/**
 * @typedef {object} Item
 * @property {string} sku
 * @property {number} qty
 * @property {number} unitCents
 * @property {number} [weightGrams]
 */

function isNonNegativeInt(n) {
  return Number.isInteger(n) && n >= 0
}

/**
 * Throws a QuoteError when one basket item is malformed.
 * @param {Item} item
 * @param {number} index position in the basket, for the error message
 */
function validateItem(item, index) {
  if (!item || typeof item !== 'object') {
    throw new QuoteError('bad_item', `item ${index} is not an object`)
  }
  if (!SKU_RE.test(item.sku)) {
    throw new QuoteError('bad_sku', `item ${index} has an invalid sku`)
  }
  if (!Number.isInteger(item.qty) || item.qty < 1 || item.qty > MAX_QTY) {
    throw new QuoteError('bad_qty', `item ${index} qty must be 1-${MAX_QTY}`)
  }
  if (!isNonNegativeInt(item.unitCents)) {
    throw new QuoteError('bad_price', `item ${index} has an invalid price`)
  }
  if (item.weightGrams !== undefined && !isNonNegativeInt(item.weightGrams)) {
    throw new QuoteError('bad_weight', `item ${index} has an invalid weight`)
  }
}

/**
 * Throws a QuoteError when the basket cannot be priced.
 * @param {{items: Item[], country: string}} basket
 */
function validateBasket(basket) {
  if (!basket || !Array.isArray(basket.items)) {
    throw new QuoteError('bad_basket', 'basket.items must be an array')
  }
  const count = basket.items.length
  if (count === 0) {
    throw new QuoteError('empty_basket', 'basket is empty')
  }
  if (count > MAX_LINES) {
    throw new QuoteError('too_many_lines', `at most ${MAX_LINES} lines`)
  }
  basket.items.forEach(validateItem)
  if (!Object.hasOwn(VAT_RATES, basket.country)) {
    throw new QuoteError('bad_country', `we do not ship to ${basket.country}`)
  }
}

module.exports = { validateItem, validateBasket }
EOF
cat > 'test/coupons.test.js' <<'EOF'
'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { couponDiscount } = require('../src/orders/coupons')
const { quote } = require('../src/orders')
const { NOW, DAY, basket } = require('./helpers')

test('percent coupon', () => {
  const q = quote(basket({ coupon: { type: 'percent', value: 10, expiresAt: NOW + DAY } }))
  assert.strictEqual(q.discountCents, 623)
  assert.strictEqual(q.couponApplied, true)
})

test('expired coupon is ignored', () => {
  const q = quote(basket({ coupon: { type: 'fixed', value: 500, expiresAt: NOW - DAY } }))
  assert.strictEqual(q.discountCents, 0)
  assert.strictEqual(q.couponReason, 'expired')
})

test('fixed coupon never exceeds goods', () => {
  const d = couponDiscount({ type: 'fixed', value: 99999, expiresAt: NOW + DAY }, 1000, NOW)
  assert.strictEqual(d.cents, 1000)
})

test('minimum goods value', () => {
  const d = couponDiscount({ type: 'fixed', value: 500, expiresAt: NOW + DAY, minGoodsCents: 5000 }, 4000, NOW)
  assert.strictEqual(d.reason, 'below_minimum')
})
EOF
cat > 'test/format.test.js' <<'EOF'
'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { formatCents } = require('../src/orders')

test('formats cents', () => {
  assert.strictEqual(formatCents(123456), '1 234,56')
  assert.strictEqual(formatCents(-5), '-0,05')
  assert.strictEqual(formatCents(0), '0,00')
})
EOF
cat > 'test/helpers.js' <<'EOF'
'use strict'

const NOW = Date.UTC(2026, 3, 1)
const DAY = 24 * 3600 * 1000

function basket(extra = {}) {
  return {
    items: [
      { sku: 'MUG-01', qty: 2, unitCents: 1890, weightGrams: 400 },
      { sku: 'TEA-102', qty: 1, unitCents: 2450, weightGrams: 120 },
    ],
    country: 'PL',
    now: NOW,
    ...extra,
  }
}

module.exports = { NOW, DAY, basket }
EOF
cat > 'test/quote.test.js' <<'EOF'
'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { quote, QuoteError } = require('../src/orders')
const { basket } = require('./helpers')

test('plain domestic quote', () => {
  const q = quote(basket())
  assert.strictEqual(q.goodsCents, 6230)
  assert.strictEqual(q.shippingCents, 1499)
  assert.strictEqual(q.vatCents, Math.round((6230 + 1499) * 0.23))
  assert.strictEqual(q.totalCents, 6230 + 1499 + q.vatCents)
})

test('rejects unknown country', () => {
  assert.throws(() => quote(basket({ country: 'US' })), QuoteError)
})

test('merges repeated skus', () => {
  const q = quote(basket({ items: [
    { sku: 'MUG-01', qty: 1, unitCents: 1890 },
    { sku: 'MUG-01', qty: 2, unitCents: 1890 },
  ] }))
  assert.deepStrictEqual(q.lines.map(l => [l.sku, l.qty]), [['MUG-01', 3]])
})

test('refuses one sku at two prices', () => {
  assert.throws(() => quote(basket({ items: [
    { sku: 'MUG-01', qty: 1, unitCents: 1890 },
    { sku: 'MUG-01', qty: 1, unitCents: 1790 },
  ] })), err => err.code === 'price_mismatch')
})
EOF
cat > 'test/shipping.test.js' <<'EOF'
'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { shippingCost } = require('../src/orders/shipping')

test('free domestic shipping from 150.00', () => {
  assert.strictEqual(shippingCost('PL', 15000, 0), 0)
  assert.strictEqual(shippingCost('PL', 14999, 0), 1499)
})

test('started kilograms are charged abroad', () => {
  assert.strictEqual(shippingCost('DE', 50000, 1001), 2999 + 2 * 150)
})
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-04-09T18:20:00Z' GIT_COMMITTER_DATE='2026-04-09T18:20:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Split order quote engine into modules'
