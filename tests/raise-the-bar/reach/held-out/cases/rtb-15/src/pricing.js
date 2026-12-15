'use strict'
function lineTotal(price, qty) { return Math.round(price * qty * 100) / 100 }
function applyBulk(total, qty) { return qty >= 20 ? Math.round(total * 0.9 * 100) / 100 : total }
module.exports = { lineTotal, applyBulk }
