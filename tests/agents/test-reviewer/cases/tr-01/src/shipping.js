// Parcel shipping quotes. Costs are in euros, weights in kilograms;
// the billed weight is the larger of the real and the volumetric weight.

const ZONES = {
  domestic: { base: 4.5, perKg: 1.2 },
  europe: { base: 9.0, perKg: 2.5 },
  world: { base: 15.0, perKg: 4.0 },
}

const FREE_SHIPPING_THRESHOLD = 50
const MAX_WEIGHT_KG = 30
const VOLUMETRIC_DIVISOR = 5000
const EXPRESS_FACTOR = 1.5

function roundUpToHalf(kg) {
  return Math.ceil(kg * 2) / 2
}

export function billableWeight(actualKg, dims) {
  if (!dims) return roundUpToHalf(actualKg)
  const volumetric = (dims.l * dims.w * dims.h) / VOLUMETRIC_DIVISOR
  return roundUpToHalf(Math.max(actualKg, volumetric))
}

export function shippingCost({ zone, weightKg, dims, orderTotal = 0, express = false }) {
  const rate = ZONES[zone]
  if (!rate) throw new Error(`unknown zone: ${zone}`)
  if (!(weightKg > 0)) throw new Error('weight must be positive')
  if (weightKg > MAX_WEIGHT_KG) throw new Error('parcel too heavy')
  if (zone === 'domestic' && orderTotal >= FREE_SHIPPING_THRESHOLD && !express) return 0

  const kg = billableWeight(weightKg, dims)
  let cost = rate.base + rate.perKg * kg
  if (express) cost *= EXPRESS_FACTOR
  return Math.round(cost * 100) / 100
}

export function quoteAll(parcel) {
  return Object.keys(ZONES)
    .map(zone => ({ zone, cost: shippingCost({ ...parcel, zone }) }))
    .sort((a, b) => a.cost - b.cost)
}
