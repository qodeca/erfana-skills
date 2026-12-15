// Dates
export function startOfDay(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x }
export function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x }
// Strings
export function slugify(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') }
export function truncate(s, n) { return s.length > n ? s.slice(0, n - 1) + '.' : s }
// Money
export function formatCents(c, cur = 'EUR') { return `${(c / 100).toFixed(2)} ${cur}` }
// HTTP
export async function getJson(url) { const r = await fetch(url); if (!r.ok) throw new Error(String(r.status)); return r.json() }
// (about 850 more lines in the same four groups)
