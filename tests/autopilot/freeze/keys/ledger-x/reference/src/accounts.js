'use strict'

const accounts = {
  4000: 'Consulting income',
  4100: 'Training income',
  6000: 'Rent',
  6200: 'Software',
  6300: 'Travel',
  6400: 'Professional fees'
}

function accountName(code) {
  return accounts[code] ?? `Unknown (${code})`
}

module.exports = { accounts, accountName }
