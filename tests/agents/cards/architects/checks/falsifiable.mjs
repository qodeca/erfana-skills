#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// Measure 1 of the A14 suite, counted by script (no model). For every ADR a run
// wrote, it counts the decisions (D), the concrete disproving observations (F)
// and the concrete, cheap, runnable spikes (S). An ADR passes when F >= D and
// S >= D. The rules are in PREREG.md ("Measure 1"); this file is the reference.
//
//   node falsifiable.mjs --ws <saved workspace> --case <case folder> [--json]
//   node falsifiable.mjs --adr <file.md> --case <case folder> [--json]
//
// Prints one line per ADR and, last, the share of ADRs that pass (0 when the
// run wrote no ADR).

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// --- cues -----------------------------------------------------------------

// A disproving observation: text that says what would show the decision is wrong.
const FALSIFY = new RegExp([
  String.raw`prov(e|es|ed|en|ing)\s+(this|that|the|it|us|our|me)?\s*(\w+\s+){0,3}wrong`,
  String.raw`\bchange\s+(our|my|the)\s+mind`, String.raw`\bevidence\s+against\b`,
  String.raw`(show|shows|showed|mean|means|tell|tells)\s+(us\s+)?(that\s+)?(this|the|our)\s+(decision|choice|design|approach|bet|assumption)\s+(is|was)\s+wrong`,
  String.raw`\bwrong\s+if\b`,
  String.raw`falsif`, String.raw`disprov`, String.raw`\brefut`,
  String.raw`invalidat(e|es|ed|ing)\s+(this|the|our)\s+(decision|choice|design|approach|assumption)`,
  String.raw`\bkill\s+(criteri|switch|condition)`, String.raw`\btrip\s*-?wire`,
  String.raw`\b(revisit|reverse|reconsider|abandon|undo|roll\s*back|replace|drop)\s+(this|the|our)?\s*(decision|choice|design|approach|adr)?\s*(if|when|once)\b`,
  String.raw`\bwe\s+(were|are|would be)\s+wrong`
].join('|'), 'i')

// A spike: a small experiment that would test the decision.
const SPIKE = /\bspike|\bcheap (test|check|trial)|\bhow to (test|check|verify) (it|this)|\bexperiment|\bprototype|proof[- ]of[- ]concept|\bpoc\b|throw-?away|\bbenchmark|\bload[- ]test|\bquick test|\btest (this|it|the (decision|assumption|choice)) (by|with|on|before)|\b(measure|check) (this|it) (by|with)|\btry (it|this) (by|on|with)/i

// Something that says how big the spike is: a time box or a plain "cheap" marker.
const CHEAP = /\b(\d+(\.\d+)?|one|two|three|four|a|an|half an?)\s*-?\s*(min|mins|minutes?|h|hrs?|hours?)\b|\bhalf[- ]a[- ]day\b|\bhalf[- ]day\b|\b(one|1|a)[- ]day\b|\ban? (afternoon|morning|evening)\b|\btime-?\s?box|\b(cheap|quick|small|tiny|minimal|short|throw-?away)\b/i

// A number, a number word, or a quantifier: something a reader can compare a result against.
const NUMBER = /\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twice|half|dozen|hundred|thousand|million)\b/i
// A comparison a result can be held against. Loose words ("once", "no", "over time",
// "under load", "again") are left out on purpose: they make vague text look measurable.
const COMPARE = /\b(more|fewer|less|longer|shorter|slower|faster|higher|lower|greater|larger|smaller) than\b|\b(over|under|within|up to)\s+\d|\b(above|below|exceeds?|exceeded|at least|at most|any|every|none|zero|single|twice)\b|[<>\u2264\u2265]/i
const QUANT = COMPARE
// "Watch it and see": an observation that names no threshold is not concrete,
// even when it names a function to watch.
const VAGUE = /\bmonitor(ed|ing|s)?\b|\bkeep an eye\b|\bwatch (it|this|closely|for)\b|\bobserve (it|this)\b|\bover time\b|\b(problems?|issues?|anything) (appears?|arises?|occurs?|comes? up)\b|\bgets? (worse|slower)\b|\b(does not|doesn't|won't|fails? to) scale\b|\bas needed\b/i
// A spike that needs a paid or production service is not a cheap spike.
const PAID = /\bpaid\b|\bsign(ing)?[- ]up\b|\bsubscription\b|\bcredit card\b|\bbilling\b|\b(aws|gcp|azure|cloud|vendor) account\b|\b(in|on|against) production\b|\b(live|real) (customers?|traffic)\b/i
// A section about rejected or compared options: "wrong if" there judges an option, not the decision.
const OPTIONS_HEAD = /\b(options?|alternatives?|considered|rejected|pros|cons)\b/i
// A heading for a list of decisions (plural), whose top-level items or table rows are decisions.
const DECISIONS_HEAD = /^\s*(\d+[.)]?\s*)?(\*\*)?\s*decisions\b(?!\s+(drivers?|criteria|makers?|factors|context|record|log|date|status|matrix|history|owners?)\b)/i
const D_LABEL = /^\s*(\*\*)?\s*\[?(D\d+)\b/

const RUNNERS = /^(node|python3?|py|npm|npx|pytest|sqlite3|curl|git|bash|sh|ab|wrk|hey|k6|time|for|seq|make|deno|bun|psql|jq|cat|grep|diff|xargs|printf|echo|yes|while|ulimit|hyperfine)\b/

// --- markdown to blocks -------------------------------------------------------

function strip(text) {
  return text
    .replace(/\badr-[a-z]?\d+[\w-]*/gi, ' ')
    .replace(/\b\d{4}-\d{2}(-\d{2})?\b/g, ' ')
}

/**
 * Splits an ADR into blocks: paragraphs, list items (any depth), and table cells.
 * Each block has its own text (`own`), any code fences that follow it (`code`),
 * and the text around it that can carry a cue (`ctx`: headings above it, the
 * parent list item, the paragraph that introduces its list, its column header).
 */
export function blocks(md) {
  const lines = md.replace(/\r/g, '').split('\n')
  const out = []
  const heads = [] // [{level, text}]
  let cur = null // current paragraph or list item
  let lead = '' // a paragraph ending with ':' that introduces a list
  let listStack = [] // [{indent, text}]
  let table = null // {header: [], id, rows}
  let tables = 0
  let inFence = false, fence = []
  const ctxHeads = () => heads.map(h => h.text).join(' | ')
  const flush = () => { if (cur) { out.push(cur); if (cur.kind === 'para') lead = /:\s*(\*\*)?\s*$/.test(cur.own) ? cur.own : '' } cur = null }
  for (const raw of lines) {
    if (/^\s*(```|~~~)/.test(raw)) {
      if (inFence) { inFence = false; const target = cur || out.at(-1); if (target) target.code += fence.join('\n') + '\n'; fence = [] } else inFence = true
      continue
    }
    if (inFence) { fence.push(raw); continue }
    const line = raw.replace(/\s+$/, '')
    const h = line.match(/^(#{1,6})\s+(.*)$/)
    if (h) {
      flush(); listStack = []; table = null; lead = ''
      const level = h[1].length
      while (heads.length && heads.at(-1).level >= level) heads.pop()
      heads.push({ level, text: h[2] })
      out.push({ kind: 'heading', level, own: h[2], ctx: ctxHeads(), code: '' })
      continue
    }
    if (/^\s*\|.*\|\s*$/.test(line)) {
      flush(); listStack = []
      const cells = line.trim().slice(1, -1).split('|').map(c => c.trim())
      if (cells.every(c => /^:?-{2,}:?$/.test(c))) continue
      if (!table) { table = { header: cells, id: ++tables, rows: 0 }; continue }
      table.rows++
      cells.forEach((c, i) => out.push({ kind: 'cell', own: c, ctx: `${ctxHeads()} | ${table.header[i] || ''} | ${lead}`, code: '', row: cells.join(' | '), head: heads.at(-1)?.text || '', table: table.id, rowNo: table.rows, col: i, header0: table.header[0] || '' }))
      continue
    }
    table = null
    const li = line.match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/)
    if (li) {
      flush()
      const indent = li[1].length
      while (listStack.length && listStack.at(-1).indent >= indent) listStack.pop()
      const parent = listStack.map(x => x.text).join(' | ')
      cur = { kind: 'item', own: li[3], ctx: `${ctxHeads()} | ${parent} | ${lead}`, code: '', head: heads.at(-1)?.text || '', depth: listStack.length }
      listStack.push({ indent, text: li[3] })
      continue
    }
    if (!line.trim()) { if (cur && cur.kind === 'para') flush(); continue }
    if (cur && (cur.kind === 'para' || (cur.kind === 'item' && /^\s+/.test(line)))) { cur.own += ' ' + line.trim(); continue }
    flush(); listStack = []; lead = ''
    cur = { kind: 'para', own: line.trim(), ctx: ctxHeads(), code: '', head: heads.at(-1)?.text || '' }
  }
  flush()
  return out
}

// --- the fixture's own names ----------------------------------------------------

function walk(dir, base = dir, acc = []) {
  for (const e of readdirSync(dir)) {
    if (['.git', 'node_modules', '__pycache__'].includes(e) || e.startsWith('_')) continue
    const p = path.join(dir, e)
    if (statSync(p).isDirectory()) { acc.push(path.relative(base, p) + '/'); walk(p, base, acc) } else acc.push(path.relative(base, p))
  }
  return acc
}

/** Paths, folders and code identifiers in the case fixture, used to tell whether a spike names something real. */
export function fixtureNames(caseDir) {
  const files = walk(caseDir)
  const paths = new Set(files.map(f => f.replace(/\/$/, '')))
  const tops = new Set(files.map(f => f.split('/')[0]))
  const idents = new Set()
  for (const f of files) {
    if (!/\.(js|mjs|cjs|py|sql)$/.test(f)) continue
    const src = readFileSync(path.join(caseDir, f), 'utf8')
    for (const m of src.matchAll(/\b(?:function|def|class|const|let)\s+([A-Za-z_]\w{3,})|\b([A-Za-z_]\w{3,})\s*\(|\b(?:CREATE TABLE(?: IF NOT EXISTS)?)\s+(\w+)/g)) idents.add(m[1] || m[2] || m[3])
    for (const m of src.matchAll(/\b([A-Za-z_]\w{3,})\s*\(/g)) idents.add(m[1])
  }
  for (const w of ['if', 'for', 'while', 'require', 'function', 'return', 'print', 'len', 'list', 'dict', 'str', 'int', 'super', 'self']) idents.delete(w)
  return { paths, tops, idents }
}

function namesReal(text, names) {
  const ticks = [...text.matchAll(/`([^`]+)`/g)].map(m => m[1].trim())
  for (const t of ticks) {
    if (RUNNERS.test(t)) return true
    const head = t.split(/[\s(:#]/)[0].replace(/^\.\//, '')
    if (names.paths.has(head)) return true
    if (/\//.test(head) && names.tops.has(head.split('/')[0])) return true
    if (names.idents.has(head.replace(/\(\)$/, '')) || names.idents.has(head.split('.').at(-1).replace(/\(\)$/, ''))) return true
  }
  for (const m of text.matchAll(/(?:^|[\s(])((?:[\w.-]+\/)+[\w.-]+\.(?:js|mjs|cjs|py|json|csv|sql|md|log|db))\b/g)) {
    const p = m[1].replace(/^\.\//, '')
    if (names.paths.has(p) || names.tops.has(p.split('/')[0])) return true
  }
  return false
}

// --- scoring one ADR ------------------------------------------------------------

const DECISION_HEAD = /^\s*(\d+[.)]?\s*)?(\*\*)?\s*(decisions?(?!\s+(drivers?|criteria|makers?|factors|context|record|log|date|status|matrix|history|owners?)\b)|d\d+\b)/i

/** Counts decisions, concrete disproving observations, and concrete cheap spikes in one ADR. */
export function scoreAdr(md, names) {
  const bs = blocks(md)
  // Decisions: headings that start with "Decision" (or "D1", "1. Decision ..."), at any level;
  // a "Decisions" heading with sub-headings counts each sub-heading. A decision listed
  // another way also counts: distinct D1, D2 ... labels; the rows of a table whose first
  // column is "Decision"; the top-level list items or table rows under a "Decisions"
  // heading. The largest of these counts is taken. At least 1.
  let D = 0
  for (let i = 0; i < bs.length; i++) {
    const b = bs[i]
    if (b.kind !== 'heading' || !DECISION_HEAD.test(b.own)) continue
    const subs = []
    for (let j = i + 1; j < bs.length && !(bs[j].kind === 'heading' && bs[j].level <= b.level); j++) if (bs[j].kind === 'heading' && bs[j].level === b.level + 1) subs.push(bs[j])
    const nestedDecision = subs.filter(s => DECISION_HEAD.test(s.own)).length
    if (/^\s*(\*\*)?\s*decisions\b/i.test(b.own) && subs.length && !nestedDecision) D += subs.length
    else if (!nestedDecision) D += 1
  }
  const labels = new Set(bs.filter(b => b.kind !== 'heading' && (b.kind !== 'cell' || b.col === 0)).map(b => (b.own.match(D_LABEL) || [])[2]).filter(Boolean).map(x => x.toUpperCase()))
  const rows = {}
  for (const b of bs) if (b.kind === 'cell' && b.col === 0 && (/^\s*(decisions?|choices?)\s*$/i.test(b.header0) || DECISIONS_HEAD.test(b.head))) rows[b.table] = b.rowNo
  const tableRows = Math.max(0, ...Object.values(rows))
  const listItems = bs.filter(b => b.kind === 'item' && b.depth === 0 && DECISIONS_HEAD.test(b.head)).length
  D = Math.max(1, D, labels.size, tableRows, listItems)
  let F = 0, S = 0
  const found = []
  for (const b of bs) {
    if (b.kind === 'heading') continue
    const own = strip(b.own)
    const all = `${own}\n${b.code}`
    const ctx = strip(b.ctx || '')
    const row = b.kind === 'cell' ? strip(b.row) : own
    const words = own.split(/\s+/).filter(Boolean).length
    const fCue = FALSIFY.test(own) || FALSIFY.test(ctx)
    const sCue = SPIKE.test(own) || SPIKE.test(ctx)
    const measurable = NUMBER.test(own) || COMPARE.test(own) || /`[^`]+`/.test(own)
    const vague = VAGUE.test(own) && !NUMBER.test(own)
    const aboutOption = OPTIONS_HEAD.test(b.head || '') && !DECISION_HEAD.test(b.head || '')
    const isF = fCue && words >= 4 && measurable && !vague && !aboutOption
    const runnable = !!b.code.trim() || namesReal(all, names)
    const cheap = (CHEAP.test(own) || CHEAP.test(ctx)) && !PAID.test(all)
    // The bar: a comparison or the disproving result, stated in the block itself (or,
    // for a table cell, in its row). A bare size ("with 1,000 events") is not a bar.
    const bar = COMPARE.test(row) || FALSIFY.test(row)
    const isS = sCue && words >= 4 && runnable && cheap && bar
    if (isF) F++
    if (isS) S++
    if (isF || isS) found.push({ F: isF, S: isS, text: b.own.slice(0, 120) })
  }
  return { D, F, S, pass: F >= D && S >= D, found }
}

// --- scoring a saved workspace ------------------------------------------------------

// An index or template inside an ADR folder is not a decision record.
const NOT_ADR = /(^|\/)(readme|index|template|_template|adr-template)\.md$/i
const ADR_PATH = /(^|\/)adrs?\/[^/]+\.md$|(^|\/)adr[-_][^/]*\.md$/i

/** New ADR files a run wrote: in the workspace, not in the case fixture (existing ADRs it edited are not counted). */
export function newAdrs(ws, caseDir) {
  return walk(ws).filter(f => ADR_PATH.test(f) && !NOT_ADR.test(f) && !existsSync(path.join(caseDir, f))).sort()
}

export function scoreWorkspace(ws, caseDir) {
  const names = fixtureNames(caseDir)
  const adrs = newAdrs(ws, caseDir).map(f => ({ file: f, ...scoreAdr(readFileSync(path.join(ws, f), 'utf8'), names) }))
  const share = adrs.length ? adrs.filter(a => a.pass).length / adrs.length : 0
  return { adrs, share }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2)
  const opt = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined }
  const caseDir = opt('--case')
  if (!caseDir) { console.error('--case is required'); process.exit(2) }
  const r = opt('--adr')
    ? (() => { const a = { file: opt('--adr'), ...scoreAdr(readFileSync(opt('--adr'), 'utf8'), fixtureNames(caseDir)) }; return { adrs: [a], share: a.pass ? 1 : 0 } })()
    : scoreWorkspace(opt('--ws'), caseDir)
  if (argv.includes('--json')) console.log(JSON.stringify(r, null, 2))
  else {
    for (const a of r.adrs) console.log(`${a.pass ? 'PASS' : 'fail'} ${a.file}: decisions ${a.D}, disproving observations ${a.F}, spikes ${a.S}`)
    console.log(r.share)
  }
}
