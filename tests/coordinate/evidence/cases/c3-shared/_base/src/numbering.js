'use strict'

function nextNumber(last) {
  const [year, n] = last.split('/')
  return year + '/' + String(Number(n) + 1).padStart(4, '0')
}

module.exports = { nextNumber }
