import { startOfDay, addDays, getJson } from './utils.js'
export async function weekly(url) { const from = startOfDay(addDays(new Date(), -7)); return getJson(`${url}?from=${from.toISOString()}`) }
