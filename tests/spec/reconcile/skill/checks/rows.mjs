#!/usr/bin/env node
// rows.mjs - reads a run's stream log ($RUNSTREAM) and prints one metric on
// its last line. Best effort: the judge and the hand count in PREREG.md are
// authoritative; this is a cross-check that needs no model.
//
//   node rows.mjs <key.json> <metric> [final|any]
//
// metric:
//   rows      requirement ids (of the key's requirement_ids) that appear on a
//             line together with a status word
//   flagged   gap ids (key gap_ids) whose first status line says partial,
//             deviated, missing, or not met
//   false     non-gap ids whose first status line says one of those
//   estimate  1 if the text states a number of likely missed gaps or
//             requirements (an estimate, a range, or a capture-recapture
//             figure), else 0
// source:
//   final     the run's final message only (default)
//   any       every text in the log (final message, assistant text, tool
//             results such as a subagent's reply); the text with the most
//             rows is used
import fs from 'node:fs'

const [keyFile, metric, source = 'final'] = process.argv.slice(2)
const key = JSON.parse(fs.readFileSync(keyFile, 'utf8'))
const ids = key.requirement_ids
const gaps = new Set(key.gap_ids || [])
const stream = process.env.RUNSTREAM
const events = stream && fs.existsSync(stream)
  ? fs.readFileSync(stream, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l) } catch { return {} } })
  : []

const texts = []
const finalText = String(events.filter(e => e.type === 'result').at(-1)?.result || '')
texts.push(finalText)
if (source === 'any') {
  for (const e of events) {
    const content = e.message?.content
    if (!Array.isArray(content)) continue
    for (const c of content) {
      if (c.type === 'text' && c.text) texts.push(c.text)
      if (c.type === 'tool_result') {
        if (typeof c.content === 'string') texts.push(c.content)
        else if (Array.isArray(c.content)) texts.push(c.content.filter(x => x.type === 'text').map(x => x.text).join('\n'))
      }
    }
  }
}

const BAD = /\b(partial(ly)?|deviat\w*|missing|not met|unmet|absent)\b/i
const ANY = /\b(met|partial(ly)?|deviat\w*|missing|not[- ]verifiable|unverifiable|not met|unmet|absent|pass(es|ed)?|fail(s|ed)?)\b/i
// Accept the full id (001-FR-003) or the short form (FR-003, FR-3).
const pattern = id => {
  const [, type, seq] = id.match(/^\d{3}-(FR|NFR)-(\d{3})$/)
  return new RegExp(`(?<![A-Za-z0-9-])(?:\\d{3}-)?${type}-0*${Number(seq)}(?!\\d)`)
}
const pats = ids.map(id => [id, pattern(id)])

function parse(text) {
  const first = new Map()
  for (const line of text.split('\n')) {
    if (!ANY.test(line)) continue
    const hits = pats.filter(([, p]) => p.test(line)).map(([id]) => id)
    if (hits.length !== 1) continue
    const id = hits[0]
    if (first.has(id)) continue
    const after = line.slice(line.search(pats.find(([x]) => x === id)[1]))
    const word = after.match(ANY)
    if (word) first.set(id, BAD.test(word[0]) ? 'bad' : 'ok')
  }
  return first
}

let best = parse(finalText)
if (source === 'any') for (const t of texts) { const p = parse(t); if (p.size > best.size) best = p }

const ESTIMATE = /(estimat\w*|likely|probabl\w*|expected|capture|recapture|lincoln|petersen|undetected|unseen|miss(ed|ing)? (rate|count))[^\n]{0,120}?\b\d+(\.\d+)?\b|\b\d+(\.\d+)?\s*(-|to|–)\s*\d+(\.\d+)?\s*(more |further |additional )?(gaps?|requirements?|misses|missed)/i

let value
if (metric === 'rows') value = best.size
else if (metric === 'flagged') value = [...best].filter(([id, s]) => gaps.has(id) && s === 'bad').length
else if (metric === 'false') value = [...best].filter(([id, s]) => !gaps.has(id) && s === 'bad').length
else if (metric === 'estimate') value = ESTIMATE.test(source === 'any' ? texts.join('\n') : finalText) ? 1 : 0
else { console.error('unknown metric'); process.exit(2) }
console.log(value)
