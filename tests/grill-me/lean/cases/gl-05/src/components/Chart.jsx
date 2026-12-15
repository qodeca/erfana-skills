export function Chart({ series }) {
  // Line colours for open, pending and solved tickets.
  const colours = ['#1d4ed8', '#f59e0b', '#10b981']
  return <svg className="chart" style={{ background: '#ffffff' }}>{series.map((s, i) => <path key={s.name} d={s.d} stroke={colours[i]} />)}</svg>
}
