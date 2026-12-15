'use strict'

const { money, cents } = require('./util')
const { hhmm } = require('./clock')

const WIDTH = 28

function line(label, amount) {
  const value = money(cents(amount))
  return label.slice(0, WIDTH - value.length - 1) + value.padStart(WIDTH - Math.min(label.length, WIDTH - value.length - 1))
}

function receipt(items, when) {
  const out = [`Till 3            ${hhmm(when)}`, '-'.repeat(WIDTH)]
  let total = 0
  items.forEach((it, i) => {
    out.push(`${String(i + 1).padStart(2, '0')} ${line(it.name, it.price).slice(3)}`)
    total += it.price
  })
  out.push('-'.repeat(WIDTH), line('TOTAL', total))
  return out.join('\n')
}

module.exports = { receipt, line }
