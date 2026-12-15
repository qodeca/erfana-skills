#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// text-metrics.mjs - measures a report so that its checkers judge context, not counts.
//
//   node text-metrics.mjs <report.md | folder of .md files> [--json]
//
// It counts the words of every sentence and section, finds the longest
// sentence and every sentence over 40 words, measures the executive summary's
// share of the report, and lists candidates for the checkers to judge: headings
// with capitalised words, number and date formats outside the house rules, and
// passive constructions. Prose only: code blocks, tables, front matter, and
// HTML comments are not counted. Candidates are leads, not findings. It reads
// the files it is given, sends nothing anywhere, and writes no file.
// Exit: 0 measured, 2 bad input.

import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const LONG = 40
const SUMMARY = /^(executive summary|summary|management summary|streszczenie( dla zarządu)?)$/i
const ABBREV = /(?:\b(?:e\.g|i\.e|etc|vs|cf|approx|incl|no|nos|fig|figs|sec|ch|p|pp|vol|ed|est|dept|corp|inc|ltd|co|mr|mrs|ms|dr|prof|st|jr|sr|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)|\b[A-Z]|\b(?:[A-Za-z]\.){1,3}[A-Za-z])\.$/i
const MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December'
const BIG = /\b(ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred)\b/gi
// A digit under 10 is right in these places: a label or a measurement.
const LABEL_BEFORE = /\b(section|sections|figure|fig\.|table|chapter|page|p\.|step|phase|stage|level|tier|version|v|q|h|wave|round|option|appendix|annex|item|rule|check|checks|priority|p|grade|class|gate|no\.|number|#)\s*$/i
const UNIT_AFTER = /^\s?(%|percent|per cent|pp|x|×|[kmgt]?b\b|[kmgt]?bps\b|ms\b|s\b|min\b|h\b|hrs?\b|hours?\b|days?\b|weeks?\b|months?\b|years?\b|km\b|kg\b|m\b|cm\b|mm\b|usd\b|eur\b|gbp\b|million\b|billion\b|bn\b|m\b|k\b|fte\b|points?\b|stars?\b|[:.,]\d)/i
const BE = /\b(am|is|are|was|were|be|been|being|is not|are not|was not|were not|isn't|aren't|wasn't|weren't)\s+(?:\w+ly\s+)?(\w+(?:ed|en)|built|done|made|found|given|kept|known|left|lost|met|paid|put|read|run|said|seen|sent|set|shown|sold|spent|taken|told|thought|understood|won|written|held|led|brought|bought|caught|taught|cut|hit|let|shut|split|spread)\b/i
const NOT_PARTICIPLE = /^(seen|been|open|even|often|given)$/i

const words = s => (s.match(/[\p{L}\p{N}][\p{L}\p{N}'’.,%&/-]*/gu) || []).filter(w => /[\p{L}\p{N}]/u.test(w))
const short = (s, n = 12) => { const w = s.split(/\s+/); return w.length > n ? `${w.slice(0, n).join(' ')} …` : s }

// Split one block of prose into sentences, keeping the line each starts on.
function sentences(text, line) {
  const out = []
  let start = 0
  const re = /[.!?]+["”’)\]]*(?=\s+["“„(\[]?[\p{Lu}\p{N}]|\s*$)/gu
  let m
  while ((m = re.exec(text))) {
    const end = m.index + m[0].length
    const piece = text.slice(start, end)
    if (m[0] === '.' && ABBREV.test(text.slice(Math.max(start, m.index - 12), m.index + 1))) continue
    if (piece.trim()) out.push({ text: piece.trim(), line: line + (text.slice(0, start).match(/\n/g) || []).length + (piece.match(/^\s*\n/g) ? 1 : 0) })
    start = end
  }
  const rest = text.slice(start)
  if (words(rest).length) out.push({ text: rest.trim(), line: line + (text.slice(0, start).match(/\n/g) || []).length })
  return out
}

// Turn markdown into headings and prose blocks; tables, code, front matter, and comments are set aside.
export function parse(md) {
  const lines = md.replace(/\r\n?/g, '\n').split('\n')
  const headings = []; const blocks = []; const tableHeads = []
  let i = 0
  if (lines[0] === '---') { i = lines.indexOf('---', 1) + 1 || lines.length }
  let fence = null; let comment = false; let para = null
  const flush = () => { if (para) { blocks.push(para); para = null } }
  for (; i < lines.length; i++) {
    const raw = lines[i]; const n = i + 1
    if (fence) { if (raw.trim().startsWith(fence)) fence = null; continue }
    if (comment) { if (raw.includes('-->')) comment = false; continue }
    const f = raw.match(/^\s*(```|~~~)/)
    if (f) { flush(); fence = f[1]; continue }
    if (/^\s*<!--/.test(raw) && !raw.includes('-->')) { flush(); comment = true; continue }
    const text = raw.replace(/<!--.*?-->/g, '')
    if (!text.trim()) { flush(); continue }
    const h = text.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/)
    if (h) { flush(); headings.push({ level: h[1].length, text: h[2], line: n }); continue }
    if (/^\s*\|/.test(text)) {
      flush()
      if (/^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i + 1] || '') && /-/.test(lines[i + 1] || '')) tableHeads.push({ line: n, cells: text.split('|').map(c => c.trim()).filter(Boolean) })
      continue
    }
    const item = text.match(/^\s*([-*+]|\d+[.)])\s+(.*)$/)
    if (item) { flush(); para = { line: n, text: item[2], item: true }; continue }
    if (para && para.item && !/^\s{2,}/.test(text)) flush()
    if (para) para.text += `\n${text.trim()}`
    else para = { line: n, text: text.trim(), item: false }
  }
  flush()
  return { headings, blocks, tableHeads }
}

const plain = s => s.replace(/`[^`]*`/g, 'code').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_]{1,3}([^*_]+)[*_]{1,3}/g, '$1')

export function measure(md) {
  const { headings, blocks, tableHeads } = parse(md)
  const all = []
  for (const b of blocks) for (const s of sentences(plain(b.text), b.line)) all.push({ ...s, words: words(s.text).length, item: b.item })
  const total = all.reduce((a, s) => a + s.words, 0)
  const sorted = [...all].sort((a, b) => b.words - a.words || a.line - b.line)
  // Sections run from one heading to the next heading of any level.
  const sections = headings.map((h, k) => {
    const end = headings[k + 1] ? headings[k + 1].line : Infinity
    const own = all.filter(s => s.line > h.line && s.line < end)
    const w = own.reduce((a, s) => a + s.words, 0)
    return { line: h.line, heading: `${'#'.repeat(h.level)} ${h.text}`, words: w, sentences: own.length, average: own.length ? Math.round(w / own.length * 10) / 10 : 0 }
  })
  let summary = null
  const sh = headings.findIndex(h => SUMMARY.test(h.text.replace(/^[\d.]+\s*/, '').trim()))
  if (sh >= 0) {
    const h = headings[sh]
    const next = headings.slice(sh + 1).find(x => x.level <= h.level)
    const end = next ? next.line : Infinity
    const own = all.filter(s => s.line > h.line && s.line < end)
    const paragraphs = blocks.filter(b => b.line > h.line && b.line < end).length
    const w = own.reduce((a, s) => a + s.words, 0)
    summary = { line: h.line, heading: h.text, words: w, share: total ? Math.round(w / total * 1000) / 10 : 0, paragraphs }
  }
  const caseCandidates = []
  const caseOf = (line, text, where) => {
    const ws = text.replace(/[`*_]/g, '').split(/\s+/).filter(Boolean)
    const caps = ws.slice(1).filter((w, k) => /^\p{Lu}\p{Ll}/u.test(w) && !/[:–—-]$/.test(ws[k]))
    if (caps.length) caseCandidates.push({ line, where, text, words: caps.map(w => w.replace(/[^\p{L}\p{N}'’-]/gu, '')) })
  }
  headings.forEach(h => caseOf(h.line, h.text, 'heading'))
  tableHeads.forEach(t => t.cells.forEach(c => caseOf(t.line, c, 'table header')))
  blocks.filter(b => b.item).forEach(b => { const first = b.text.split(/(?<=[.!?:])\s/)[0]; if (words(first).length <= 8) caseOf(b.line, first, 'list item') })
  const numbers = []
  const flag = (line, kind, text) => numbers.push({ line, kind, text })
  for (const b of blocks) {
    const text = plain(b.text)
    const lineAt = k => b.line + (text.slice(0, k).match(/\n/g) || []).length
    for (const m of text.matchAll(/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b|\b\d{4}-\d{2}-\d{2}\b/g)) flag(lineAt(m.index), 'date not in DD Month YYYY form', m[0])
    for (const m of text.matchAll(new RegExp(`\\b(${MONTHS})\\s+\\d{1,2}(st|nd|rd|th)?,\\s*\\d{4}\\b`, 'g'))) flag(lineAt(m.index), 'date not in DD Month YYYY form', m[0])
    for (const m of text.matchAll(/(?<![\w.,/$€£-])([1-9])(?![\w.,/%:-]|\s?(?:%|percent))/g)) {
      const before = text.slice(Math.max(0, m.index - 14), m.index); const after = text.slice(m.index + 1)
      if (LABEL_BEFORE.test(before) || UNIT_AFTER.test(after) || new RegExp(`^\\s(${MONTHS})\\b`).test(after) || /\d\s*(?:to|–|-|and|or|of|out of)\s*$/.test(before) || /^\s*(?:to|–|-|of|out of)\s*\d/.test(after)) continue
      flag(lineAt(m.index), 'number under 10 in digits', text.slice(m.index, m.index + 1 + (after.match(/^\s?\S+/) || [''])[0].length).trim())
    }
    for (const m of text.matchAll(BIG)) flag(lineAt(m.index), 'number 10 or above in words', m[0])
    for (const m of text.matchAll(/\b(percent|per cent)\b/gi)) flag(lineAt(m.index), 'percent in words, not %', m[0])
    for (const m of text.matchAll(/[$€£]\s?\d[\d,.]*/g)) flag(lineAt(m.index), 'currency symbol, not code', m[0])
  }
  for (const s of all) if (/^\d/.test(s.text) && !s.item) flag(s.line, 'sentence starts with a digit', short(s.text, 6))
  const passive = all.filter(s => { const m = s.text.match(BE); return m && !NOT_PARTICIPLE.test(m[2]) }).map(s => ({ line: s.line, text: short(s.text), phrase: s.text.match(BE)[0] }))
  numbers.sort((a, b) => a.line - b.line || a.kind.localeCompare(b.kind) || a.text.localeCompare(b.text))
  return {
    counted: 'prose only: code blocks, tables, front matter, and comments are not counted',
    words: total,
    sentences: all.length,
    longest: sorted[0] ? { words: sorted[0].words, line: sorted[0].line, text: short(sorted[0].text) } : null,
    over40: all.filter(s => s.words > LONG).map(s => ({ line: s.line, words: s.words, text: short(s.text) })),
    sections,
    summary,
    caseCandidates,
    numbers,
    passive: { sentences: passive.length, of: all.length, list: passive }
  }
}

export function render(r, name, at = n => `line ${n}`) {
  const out = [`TEXT METRICS (script) – ${name}`, `counted: ${r.counted}`, `words: ${r.words}; sentences: ${r.sentences}`]
  out.push(r.longest ? `longest sentence: ${r.longest.words} words, ${at(r.longest.line)}: "${r.longest.text}"` : 'longest sentence: none')
  out.push(`sentences over ${LONG} words: ${r.over40.length ? '' : 'none'}`)
  for (const s of r.over40) out.push(`- ${at(s.line)}: ${s.words} words: "${s.text}"`)
  out.push('sections (words, sentences, average words per sentence):')
  for (const s of r.sections) out.push(`- ${at(s.line)} "${s.heading}": ${s.words}, ${s.sentences}, ${s.average}`)
  out.push(r.summary ? `executive summary: ${at(r.summary.line)} "${r.summary.heading}": ${r.summary.words} words, ${r.summary.share}% of report, ${r.summary.paragraphs} paragraphs` : 'executive summary: no heading found')
  out.push(`passive candidates: ${r.passive.sentences} of ${r.passive.of} sentences`)
  for (const p of r.passive.list) out.push(`- ${at(p.line)}: "${p.phrase}"`)
  out.push(`sentence-case candidates: ${r.caseCandidates.length ? '' : 'none'}`)
  for (const c of r.caseCandidates) out.push(`- ${at(c.line)} ${c.where} "${c.text}": ${c.words.join(', ')}`)
  out.push(`number-format candidates: ${r.numbers.length ? '' : 'none'}`)
  for (const n of r.numbers) out.push(`- ${at(n.line)} ${n.kind}: "${n.text}"`)
  return out.join('\n')
}

function main(argv) {
  const json = argv.includes('--json')
  const rest = argv.filter(a => a !== '--json')
  if (rest.length !== 1 || rest[0].startsWith('--')) throw new Error('give one report file or folder, and optionally --json')
  const target = rest[0]
  const stat = fs.statSync(target, { throwIfNoEntry: false })
  if (!stat) throw new Error(`${target} does not exist`)
  const files = stat.isDirectory() ? fs.readdirSync(target).filter(f => f.endsWith('.md')).sort().map(f => path.join(target, f)) : [target]
  if (!files.length) throw new Error(`${target} holds no .md file`)
  const texts = files.map(f => fs.readFileSync(f, 'utf8').replace(/\r\n?/g, '\n').replace(/\n*$/, '\n'))
  const md = texts.join('\n')
  // Line numbers in a folder are given per file.
  const starts = []; let first = 1
  for (let k = 0; k < files.length; k++) { starts.push(first); first += texts[k].split('\n').length }
  const at = n => { let k = starts.length - 1; while (k > 0 && starts[k] > n) k--; return files.length > 1 ? `${path.basename(files[k])} line ${n - starts[k] + 1}` : `line ${n}` }
  if (md.includes('\u0000')) throw new Error(`${target} is not a text file`)
  if (!md.trim()) throw new Error(`${target} is empty`)
  const r = measure(md)
  console.log(json ? JSON.stringify(r, null, 2) : render(r, path.basename(target), at))
  return 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  try { process.exitCode = main(process.argv.slice(2)) } catch (e) { console.error(`text-metrics: ${e.message}`); process.exitCode = 2 }
}
