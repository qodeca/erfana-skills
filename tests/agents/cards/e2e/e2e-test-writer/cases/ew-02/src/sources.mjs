// Two product sources. In production they are remote; here they answer from memory
// after a network-like latency.
const CATALOGUE = [
  { id: 'c-101', name: 'Desk lamp' },
  { id: 'c-102', name: 'Floor lamp' },
  { id: 'c-103', name: 'Lamp shade, linen' },
  { id: 'c-104', name: 'Oak desk' },
  { id: 'c-105', name: 'Wall lamp' },
  { id: 'c-106', name: 'Reading lamp' }
]
const MARKETPLACE = [
  { id: 'm-201', name: 'Clip-on lamp' },
  { id: 'm-202', name: 'Lava lamp' },
  { id: 'c-103', name: 'Lamp shade, linen' },
  { id: 'm-204', name: 'Desk organiser' }
]

const wait = ms => new Promise(resolve => setTimeout(resolve, ms))

export async function searchCatalogue(term) {
  await wait(8)
  return CATALOGUE.filter(p => p.name.toLowerCase().includes(term))
}

export async function searchMarketplace(term) {
  await wait(Math.random() < 0.15 ? 25 : 1)
  return MARKETPLACE.filter(p => p.name.toLowerCase().includes(term))
}
