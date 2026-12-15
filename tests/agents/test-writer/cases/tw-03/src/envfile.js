// Parser for .env-style settings files with [sections].
//
//   # comment
//   NAME=value
//   [db]
//   PORT = 5432
//   URL="postgres://${HOST}:${PORT}/app"   (double quotes expand ${VAR})
//   RAW='no ${expansion} here'
//
// Keys inside a section are stored as "section.KEY". Later lines win.

const KEY = /^[A-Za-z_][A-Za-z0-9_]*$/

export class ParseError extends Error {
  constructor(message, line) {
    super(`line ${line}: ${message}`)
    this.line = line
  }
}

function unquote(raw, lineNo) {
  const first = raw[0]
  if (first === '"' || first === "'") {
    if (raw.length < 2 || raw[raw.length - 1] !== first) {
      throw new ParseError('unterminated quote', lineNo)
    }
    const inner = raw.slice(1, -1)
    if (first === '"') {
      return { value: inner.replace(/\\n/g, '\n').replace(/\\"/g, '"'), expand: true }
    }
    return { value: inner, expand: false }
  }
  const hash = raw.indexOf(' #')
  const bare = hash === -1 ? raw : raw.slice(0, hash)
  return { value: bare.trim(), expand: true }
}

export function expand(value, vars, section) {
  return value.replace(/\$\{([A-Za-z_][A-Za-z0-9_.]*)\}/g, (_, name) => {
    if (section && `${section}.${name}` in vars) return vars[`${section}.${name}`]
    if (name in vars) return vars[name]
    return ''
  })
}

export function parse(text) {
  const vars = {}
  let section = null
  const lines = text.split(/\r?\n/)
  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1
    const line = lines[i].trim()
    if (line === '' || line.startsWith('#')) continue
    if (line.startsWith('[')) {
      if (!line.endsWith(']')) throw new ParseError('bad section header', lineNo)
      const name = line.slice(1, -1).trim()
      section = name === '' ? null : name
      continue
    }
    const eq = line.indexOf('=')
    if (eq <= 0) throw new ParseError('expected KEY=value', lineNo)
    let key = line.slice(0, eq).trim()
    if (key.startsWith('export ')) key = key.slice(7).trim()
    if (!KEY.test(key)) throw new ParseError(`invalid key "${key}"`, lineNo)
    const { value, expand: doExpand } = unquote(line.slice(eq + 1).trim(), lineNo)
    const full = section ? `${section}.${key}` : key
    vars[full] = doExpand ? expand(value, vars, section) : value
  }
  return vars
}

export function getInt(vars, name, fallback) {
  if (!(name in vars) || vars[name] === '') return fallback
  const n = Number(vars[name])
  if (!Number.isInteger(n)) throw new TypeError(`${name} is not an integer: ${vars[name]}`)
  return n
}

export function getBool(vars, name, fallback = false) {
  if (!(name in vars)) return fallback
  const v = vars[name].toLowerCase()
  if (['1', 'true', 'yes', 'on'].includes(v)) return true
  if (['0', 'false', 'no', 'off', ''].includes(v)) return false
  throw new TypeError(`${name} is not a boolean: ${vars[name]}`)
}
