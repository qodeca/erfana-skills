'use strict'

function pdfName(inv) {
  return 'invoice-' + inv.number.replace('/', '-') + '.pdf'
}

module.exports = { pdfName }
