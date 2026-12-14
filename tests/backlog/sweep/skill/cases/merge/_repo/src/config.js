'use strict'

function load(env = process.env) {
  return {
    port: env.PORT ? Number(env.PORT) : 8080,
    feePerDay: 0.25,
    feeCap: 10,
    maxLoans: 5,
    loanDays: 21,
  }
}

module.exports = { load }
