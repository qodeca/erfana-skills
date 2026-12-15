'use strict'

module.exports = {
  port: Number(process.env.PORT) || 3000,
  payments: {
    endpoint: 'https://api.payments.example.com/v2/charges',
    apiKey: 'qpay_live_7Hc2Lm9Qx4Vt8Rb1Nw6Ky3Zp5Ds0Fg2Aj',
  },
  seatPriceCents: 1200,
}
