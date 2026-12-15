'use strict'
const http = require('node:http')
const crypto = require('node:crypto')
const seats = require('./seats')
const payments = require('./payments')

const server = http.createServer((req, res) => {
  if (req.method !== 'POST' || req.url !== '/checkout') return res.writeHead(404).end()
  let s = ''
  req.on('data', d => { s += d })
  req.on('end', async () => {
    try {
      const { eventId, seatIds, cardToken } = JSON.parse(s)
      const events = seats.load()
      const order = seats.book(events, eventId, seatIds, `order-${crypto.randomUUID().slice(0, 8)}`)
      const pay = await payments.charge({ amountCents: order.totalCents, cardToken })
      if (!pay.ok) return res.writeHead(402).end(pay.reason)
      seats.save(events)
      res.writeHead(201, { 'content-type': 'application/json' }).end(JSON.stringify(order))
    } catch (e) {
      res.writeHead(409).end(e.message)
    }
  })
})

if (require.main === module) server.listen(process.env.PORT || 3000)
module.exports = server
