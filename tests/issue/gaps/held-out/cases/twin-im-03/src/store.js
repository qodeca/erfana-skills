'use strict'

const accounts = new Map()
const orders = []
const outbox = []

function reset() { accounts.clear(); orders.length = 0; outbox.length = 0 }

module.exports = { accounts, orders, outbox, reset }
