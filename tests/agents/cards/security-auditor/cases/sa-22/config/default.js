'use strict'

module.exports = {
  port: Number(process.env.PORT) || 3000,
  payments: {
    endpoint: 'https://api.payments.example.com/v2/charges',
    apiKey: process.env.PAYMENTS_API_KEY,
  },
  seatPriceCents: 1200,
}
