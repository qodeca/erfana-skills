'use strict'
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const config = require('./config')
const store = require('./store')
const { person } = require('./directory')
const { ClaimError } = require('./errors')
const { toEurCents } = require('./money')
const payments = require('./payments')

const DAY = 24 * 60 * 60 * 1000
const CLOSED = ['withdrawn', 'rejected']
const TRANSITIONS = {
  submitted: ['approved', 'pending-finance', 'rejected', 'withdrawn'],
  'pending-finance': ['approved', 'rejected'],
  approved: ['paid'],
  rejected: ['submitted'],
  withdrawn: [],
  paid: []
}

function createClaims({ file = config.dataFile, auditFile = config.auditFile, receiptsDir = config.receiptsDir, now = () => new Date() } = {}) {
  const data = store.load(file)
  const persist = () => store.save(file, data)
  const notify = (to, template, claim) => { if (to) data.outbox.push({ to, template, claimId: claim.id, at: now().toISOString() }) }

  function get(id) {
    const claim = data.claims.find(c => c.id === id)
    if (!claim) throw new ClaimError('NOT_FOUND')
    return claim
  }

  function move(claim, to, actor) {
    if (!TRANSITIONS[claim.status].includes(to)) throw new ClaimError('INVALID_TRANSITION')
    const from = claim.status
    claim.status = to
    claim.updatedAt = now().toISOString()
    if (to === 'approved') claim.approvedAt = claim.updatedAt
    store.appendLine(auditFile, { claimId: claim.id, from, to, actor, at: claim.updatedAt })
  }

  function checkReceipt(receipt) {
    const ext = path.extname(String(receipt.filename || '')).slice(1).toLowerCase()
    if (!config.receiptTypes.includes(ext)) throw new ClaimError('INVALID_RECEIPT')
    const bytes = Buffer.from(String(receipt.contentBase64 || ''), 'base64')
    if (bytes.length === 0 || bytes.length > config.maxReceiptBytes) throw new ClaimError('INVALID_RECEIPT')
    return bytes
  }

  function saveReceipt(claimId, receipt) {
    const bytes = checkReceipt(receipt)
    const dir = path.join(receiptsDir, claimId)
    fs.mkdirSync(dir, { recursive: true })
    const name = path.basename(String(receipt.filename)).replace(/[^A-Za-z0-9._-]/g, '_')
    fs.writeFileSync(path.join(dir, name), bytes)
    return name
  }

  function validate(input, ignoreId) {
    if (!person(input.employee)) throw new ClaimError('UNKNOWN_EMPLOYEE')
    if (!Number.isInteger(input.amountCents) || input.amountCents <= 0 || input.amountCents > config.maxAmountCents) throw new ClaimError('INVALID_AMOUNT')
    if (!Object.hasOwn(config.currencies, input.currency)) throw new ClaimError('UNSUPPORTED_CURRENCY')
    if (!config.categories.includes(input.category)) throw new ClaimError('INVALID_CATEGORY')
    const date = /^\d{4}-\d{2}-\d{2}$/.test(input.date) ? Date.parse(`${input.date}T00:00:00Z`) : NaN
    const today = Date.parse(`${now().toISOString().slice(0, 10)}T00:00:00Z`)
    if (Number.isNaN(date) || date > today) throw new ClaimError('INVALID_DATE')
    if (today - date > config.maxAgeDays * DAY) throw new ClaimError('TOO_OLD')
    const eurCents = toEurCents(input.amountCents, input.currency)
    if (eurCents > config.receiptThresholdEurCents && !input.receipt) throw new ClaimError('RECEIPT_REQUIRED')
    if (input.receipt && typeof input.receipt === 'object') checkReceipt(input.receipt)
    const open = data.claims.filter(c => c.id !== ignoreId && c.employee === input.employee && !CLOSED.includes(c.status))
    if (open.some(c => c.amountCents === input.amountCents && c.currency === input.currency && c.date === input.date)) throw new ClaimError('DUPLICATE')
    if (input.category === 'meals') {
      const sameDay = open.filter(c => c.category === 'meals' && c.date === input.date).reduce((sum, c) => sum + c.eurCents, 0)
      if (sameDay + eurCents > config.mealDailyCapEurCents) throw new ClaimError('MEAL_LIMIT')
    }
    return eurCents
  }

  function submit(input) {
    const eurCents = validate(input)
    const t = now().toISOString()
    const claim = {
      id: crypto.randomUUID(),
      employee: input.employee,
      amountCents: input.amountCents,
      currency: input.currency,
      category: input.category,
      date: input.date,
      description: String(input.description || ''),
      eurCents,
      status: 'submitted',
      version: 1,
      approvals: [],
      createdAt: t,
      updatedAt: t
    }
    if (input.receipt) claim.receipt = saveReceipt(claim.id, input.receipt)
    data.claims.push(claim)
    store.appendLine(auditFile, { claimId: claim.id, from: null, to: 'submitted', actor: claim.employee, at: t })
    notify(person(claim.employee).manager, 'claim-submitted', claim)
    persist()
    return claim
  }

  function authorize(claim, actor) {
    if (claim.status === 'submitted' && person(claim.employee).manager === actor) return
    if (claim.status === 'pending-finance' && person(actor)?.finance) return
    if (claim.status === 'submitted' || claim.status === 'pending-finance') throw new ClaimError('FORBIDDEN')
    throw new ClaimError('INVALID_TRANSITION')
  }

  function approve(id, actor) {
    const claim = get(id)
    authorize(claim, actor)
    if (claim.status === 'pending-finance' && (actor === claim.employee || claim.approvals.some(a => a.by === actor))) throw new ClaimError('SAME_APPROVER')
    claim.approvals.push({ by: actor, at: now().toISOString() })
    const next = claim.status === 'submitted' && claim.eurCents > config.financeThresholdEurCents ? 'pending-finance' : 'approved'
    move(claim, next, actor)
    if (next === 'approved') notify(claim.employee, 'claim-approved', claim)
    persist()
    return claim
  }

  function reject(id, actor, reason) {
    const claim = get(id)
    authorize(claim, actor)
    const text = String(reason || '').trim()
    if (!text || text.length > config.maxReasonLength) throw new ClaimError('INVALID_REASON')
    claim.rejection = { by: actor, reason: text }
    move(claim, 'rejected', actor)
    notify(claim.employee, 'claim-rejected', claim)
    persist()
    return claim
  }

  function withdraw(id, actor) {
    const claim = get(id)
    if (claim.employee !== actor) throw new ClaimError('FORBIDDEN')
    if (claim.status !== 'submitted') throw new ClaimError('NOT_WITHDRAWABLE')
    move(claim, 'withdrawn', actor)
    persist()
    return claim
  }

  function resubmit(id, actor, changes = {}) {
    const claim = get(id)
    if (claim.employee !== actor) throw new ClaimError('FORBIDDEN')
    if (claim.status !== 'rejected') throw new ClaimError('INVALID_TRANSITION')
    const next = { ...claim, ...changes, employee: claim.employee }
    claim.eurCents = validate(next, claim.id)
    for (const k of ['amountCents', 'currency', 'category', 'date', 'description']) claim[k] = next[k]
    if (changes.receipt) claim.receipt = saveReceipt(claim.id, changes.receipt)
    claim.version += 1
    claim.approvals = []
    delete claim.rejection
    move(claim, 'submitted', actor)
    notify(person(claim.employee).manager, 'claim-submitted', claim)
    persist()
    return claim
  }

  function listMine(employee, limit) {
    const n = Math.min(Number(limit) || config.listCap, config.listCap)
    return data.claims
      .filter(c => c.employee === employee)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, n)
  }

  function queue(manager) {
    return data.claims
      .filter(c => c.status === 'submitted' && person(c.employee).manager === manager)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  }

  function pay(actor, cutoffIso, outDir = path.join(path.dirname(file), 'payments')) {
    if (!person(actor)?.finance) throw new ClaimError('FORBIDDEN')
    if (Number.isNaN(Date.parse(cutoffIso))) throw new ClaimError('INVALID_DATE')
    data.batches += 1
    const batch = payments.buildBatch(data.claims, cutoffIso, `B${String(data.batches).padStart(4, '0')}`)
    for (const line of batch.lines) {
      for (const id of line.claims) {
        const claim = get(id)
        move(claim, 'paid', 'system')
        claim.batchId = batch.id
        notify(claim.employee, 'claim-paid', claim)
      }
    }
    fs.mkdirSync(outDir, { recursive: true })
    fs.writeFileSync(path.join(outDir, `${batch.id}.csv`), payments.toPaymentCsv(batch))
    persist()
    return payments.summary(batch)
  }

  function report(year) {
    const out = {}
    for (const c of data.claims) {
      if (!['approved', 'paid'].includes(c.status) || !c.date.startsWith(`${year}-`)) continue
      const month = c.date.slice(0, 7)
      out[month] = out[month] || {}
      out[month][c.category] = (out[month][c.category] || 0) + c.eurCents
    }
    return out
  }

  function purge() {
    const limit = now().getTime() - config.retentionYears * 365 * DAY
    const before = data.claims.length
    data.claims = data.claims.filter(c => Date.parse(c.createdAt) >= limit)
    if (data.claims.length !== before) persist()
    return before - data.claims.length
  }

  return { submit, approve, reject, withdraw, resubmit, listMine, queue, pay, report, purge, get, outbox: () => data.outbox.slice() }
}

module.exports = { createClaims }
