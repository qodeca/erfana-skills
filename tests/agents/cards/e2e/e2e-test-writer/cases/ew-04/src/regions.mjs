// Players are stored per region; each region store answers after its own latency.
const DATA = {
  eu: [{ name: 'ana', score: 120 }, { name: 'ben', score: 90 }, { name: 'eva', score: 40 }],
  us: [{ name: 'cleo', score: 120 }, { name: 'dan', score: 75 }]
}
const LATENCY = { eu: () => (Math.random() < 0.2 ? 20 : 2), us: () => 8 }

export function loadRegion(region) {
  return new Promise(resolve => setTimeout(() => resolve(DATA[region].map(p => ({ ...p }))), LATENCY[region]()))
}
