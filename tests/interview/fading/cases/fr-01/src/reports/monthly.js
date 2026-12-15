import { db } from '../db.js'

// The monthly report page: one row per cost centre for the chosen month.
export async function monthlyReport(month) {
  const rows = await db.query(
    'SELECT cost_centre, revenue, costs, margin FROM report_summary WHERE month = $1 ORDER BY cost_centre',
    [month],
  )
  return rows.map(r => ({ ...r, marginPct: r.revenue ? Math.round((r.margin / r.revenue) * 1000) / 10 : null }))
}

export function renderMonthly(month, rows) {
  const body = rows.map(r => `<tr><td>${r.cost_centre}</td><td>${r.revenue}</td><td>${r.costs}</td><td>${r.margin}</td><td>${r.marginPct ?? '-'}</td></tr>`).join('')
  return `<h1>Monthly report ${month}</h1><table><tr><th>Cost centre</th><th>Revenue</th><th>Costs</th><th>Margin</th><th>Margin %</th></tr>${body}</table>`
}
