#!/usr/bin/env node
'use strict'

const reports = {
  sales: require('../src/reports/sales'),
  stock: require('../src/reports/stock'),
  customers: require('../src/reports/customers'),
  reorder: require('../src/reports/reorder')
}

const [name, ...args] = process.argv.slice(2)
if (!reports[name]) {
  console.error(`usage: report <${Object.keys(reports).join('|')}> [--json]`)
  process.exit(1)
}
console.log(reports[name].render(args))
