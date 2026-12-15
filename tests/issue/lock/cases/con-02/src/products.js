'use strict'

const CATEGORIES = ['tools', 'garden', 'kitchen']

const products = Array.from({ length: 30 }, (_, i) => ({
  id: i + 1,
  name: `Product ${i + 1}`,
  category: CATEGORIES[i % CATEGORIES.length],
  priceCents: 500 + i * 125
}))

module.exports = { products }
