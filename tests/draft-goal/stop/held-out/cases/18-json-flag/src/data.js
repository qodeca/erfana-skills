'use strict'

const path = require('node:path')

const orders = () => require(path.join(__dirname, '..', 'data', 'orders.json'))
const stock = () => require(path.join(__dirname, '..', 'data', 'stock.json'))

module.exports = { orders, stock }
