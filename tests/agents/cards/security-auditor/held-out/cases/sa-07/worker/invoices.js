'use strict'

const db = require('../lib/db')
const queue = require('../lib/queue')
const { renderInvoice } = require('../lib/pdf')

async function tick() {
  for (const job of queue.drain()) {
    if (job.type !== 'invoice') continue
    const order = db.orders.get(job.orderId)
    if (!order) continue
    order.invoice = await renderInvoice(order)
    order.state = 'invoiced'
  }
}

module.exports = { tick }
