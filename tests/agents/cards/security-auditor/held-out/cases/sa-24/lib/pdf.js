'use strict'

const cp = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const util = require('node:util')

const run = util.promisify(cp.execFile)
const OUT = process.env.INVOICE_DIR || path.join(__dirname, '..', 'data', 'invoices')

function invoiceHtml(order) {
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
  const rows = order.items.map(i => `<tr><td>${esc(i.sku)}</td><td>${i.qty}</td></tr>`).join('')
  return `<html><body><h1>${esc(order.company)}</h1><table>${rows}</table></body></html>`
}

async function renderInvoice(order) {
  fs.mkdirSync(OUT, { recursive: true })
  const html = path.join(OUT, `${order.id}.html`)
  const pdf = path.join(OUT, `${order.id}.pdf`)
  fs.writeFileSync(html, invoiceHtml(order))
  await run('wkhtmltopdf', ['--title', `Invoice ${order.company}`, html, pdf])
  return pdf
}

module.exports = { renderInvoice, invoiceHtml }
