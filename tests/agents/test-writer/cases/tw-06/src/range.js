'use strict'

// Parses an HTTP Range request header ("bytes=0-499, 1000-") against a file
// size and builds the matching response headers.

const MAX_RANGES = 10

function parseRange(header, size) {
  if (typeof header !== 'string') return { status: 200 }
  const eq = header.indexOf('=')
  if (eq === -1 || header.slice(0, eq).trim().toLowerCase() !== 'bytes') {
    return { status: 200 }
  }
  const parts = header.slice(eq + 1).split(',')
  if (parts.length > MAX_RANGES) return { status: 416 }

  const ranges = []
  for (const part of parts) {
    const m = /^\s*(\d*)\s*-\s*(\d*)\s*$/.exec(part)
    if (!m || (m[1] === '' && m[2] === '')) return { status: 200 }
    let start
    let end
    if (m[1] === '') {
      const suffix = Number(m[2])
      if (suffix === 0) continue
      start = Math.max(size - suffix, 0)
      end = size - 1
    } else {
      start = Number(m[1])
      end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1)
      if (m[2] !== '' && Number(m[2]) < start) return { status: 200 }
    }
    if (start < size) ranges.push({ start, end })
  }
  if (ranges.length === 0) return { status: 416 }
  return { status: 206, ranges: coalesce(ranges) }
}

function coalesce(ranges) {
  const sorted = [...ranges].sort((a, b) => a.start - b.start)
  const out = [{ ...sorted[0] }]
  for (const r of sorted.slice(1)) {
    const last = out[out.length - 1]
    if (r.start <= last.end + 1) {
      last.end = Math.max(last.end, r.end)
    } else {
      out.push({ ...r })
    }
  }
  return out
}

function responseHeaders(result, size, contentType = 'application/octet-stream') {
  if (result.status === 416) {
    return { 'Content-Range': `bytes */${size}` }
  }
  if (result.status === 200) {
    return { 'Content-Length': String(size), 'Content-Type': contentType, 'Accept-Ranges': 'bytes' }
  }
  if (result.ranges.length === 1) {
    const { start, end } = result.ranges[0]
    return {
      'Content-Length': String(end - start + 1),
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Type': contentType,
    }
  }
  return { 'Content-Type': 'multipart/byteranges; boundary=RANGE_SEPARATOR' }
}

module.exports = { parseRange, coalesce, responseHeaders, MAX_RANGES }
