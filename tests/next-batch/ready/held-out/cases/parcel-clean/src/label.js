'use strict'

const { isValidPostcode } = require('./postcode')

function labelText(p) {
  if (!isValidPostcode(p.postcode)) throw new Error('bad postcode: ' + p.postcode)
  return [p.name, p.street, `${p.postcode} ${p.city}`, p.tracking].join('\n')
}

module.exports = { labelText }
