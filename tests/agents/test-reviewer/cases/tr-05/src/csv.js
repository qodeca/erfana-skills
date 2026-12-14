function finish(field, quoted, trim) {
  return trim && !quoted ? field.trim() : field
}

export function parseCsvLine(line, { delimiter = ',', quote = '"', trim = false } = {}) {
  const fields = []
  let field = ''
  let inQuotes = false
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (inQuotes) {
      if (ch !== quote) field += ch
      else if (line[i + 1] === quote) {
        field += quote
        i++
      } else inQuotes = false
    } else if (ch === quote && field.length === 0) {
      inQuotes = true
      quoted = true
    } else if (ch === delimiter) {
      fields.push(finish(field, quoted, trim))
      field = ''
      quoted = false
    } else {
      field += ch
    }
  }
  if (inQuotes) throw new SyntaxError('unterminated quoted field')
  fields.push(finish(field, quoted, trim))
  return fields
}

export function formatCsvLine(values, { delimiter = ',' } = {}) {
  return values
    .map(v => {
      const s = v == null ? '' : String(v)
      const needsQuotes = /["\r\n]/.test(s) || s.includes(delimiter)
      return needsQuotes ? `"${s.replace(/"/g, '""')}"` : s
    })
    .join(delimiter)
}

export function parseCsv(text, options) {
  const lines = text.split(/\r?\n/).filter(l => l.length > 0)
  if (lines.length === 0) return []
  const header = parseCsvLine(lines[0], options)
  return lines.slice(1).map((line, n) => {
    const values = parseCsvLine(line, options)
    if (values.length !== header.length) {
      throw new Error(`row ${n + 2}: expected ${header.length} fields, got ${values.length}`)
    }
    return Object.fromEntries(header.map((name, i) => [name, values[i]]))
  })
}
