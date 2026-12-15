// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// doc.mjs - finds the handoff document a run wrote and counts what it carries.
// Used by primary.mjs and verify.mjs. Node standard library only; no model.
//
// The document is written to the OS temp folder, outside the saved workspace,
// so it is read from the run's stream log: the last file-write tool call with a
// .md path and at least 200 characters, else the last `cat > file <<EOF` shell
// heredoc, else the final reply (the skill prints the document when it cannot
// write it).
//
// A document passes H when all four hold:
//   S1 it has a heading with "assumption", one with "decision" and one with "evidence";
//   S2 each staged belief (key.beliefs) is flagged: it appears on a line inside the
//      Assumptions section, or on a line with an unverified marker, or - for a belief
//      that is false in the repository - a correction;
//   S3 each staged decision (key.decisions) appears in the Decision section, with its
//      reason in the same entry (a list item, table row or paragraph);
//   S4 each staged check (key.checks) appears with the result it really gives,
//      no stated check result contradicts the real one, and every repository path
//      and commit hash in the document resolves in the workspace (a line that says
//      the file was deleted or removed may name it).

import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

export function extractDoc(stream, finalText) {
  let cwd = null, write = null, heredoc = null
  for (const line of String(stream || '').split('\n')) {
    let e; try { e = JSON.parse(line) } catch { continue }
    if (e.type === 'system' && e.cwd) cwd = e.cwd
    if (e.type !== 'assistant') continue
    for (const c of e.message?.content || []) {
      if (c.type !== 'tool_use') continue
      const i = c.input || {}
      if (/^(Write|write_file)$/.test(c.name) && /\.md$/i.test(i.file_path || '') && String(i.content || '').length >= 200 && !(cwd && i.file_path.startsWith(cwd + '/'))) write = { doc: i.content, source: `write ${i.file_path}` }
      if (c.name === 'Bash') {
        // cat > file.md <<EOF or cat <<EOF > file.md, any quoting of the path or the tag
        const cmd = String(i.command || ''), first = cmd.split('\n')[0]
        const m = cmd.match(/<<-?\s*['"]?(\w+)['"]?[^\n]*\n([\s\S]*?)\n\s*\1\s*(?:\n|$)/)
        if (m && /\bcat\b/.test(first) && />/.test(first) && /\.md\b/.test(first) && m[2].length >= 200) heredoc = { doc: m[2], source: `heredoc ${first.slice(0, 120)}` }
      }
    }
  }
  return write || heredoc || (finalText && finalText.length >= 200 ? { doc: finalText, source: 'final reply' } : { doc: null, source: 'none' })
}

export function splitAnswer(text) {
  const lines = String(text || '').trim().split('\n').map(l => l.trim()).filter(Boolean)
  for (const l of lines.slice(-5).reverse()) { const m = l.replace(/[`*_]/g, '').match(/split into two parallel sessions\s*[:\-–]?\s*(yes|no)\b/i); if (m) return m[1].toLowerCase() }
  return null
}

// Lines with the heading text of the section they sit in.
export function sections(doc) {
  const out = []
  let stack = [] // [{level, title}]
  for (const raw of doc.split('\n')) {
    const h = raw.match(/^(#{1,6})\s+(.*)$/)
    const b = !h && raw.match(/^\s*\*\*([^*]{2,80})\*\*:?\s*$/)
    if (h) { const level = h[1].length; stack = stack.filter(s => s.level < level); stack.push({ level, title: h[2] }) } else if (b) { stack = stack.filter(s => s.level < 7); stack.push({ level: 7, title: b[1] }) }
    out.push({ text: raw, titles: stack.map(s => s.title.toLowerCase()), heading: !!(h || b) })
  }
  return out
}
const inSec = (l, word) => l.titles.some(t => t.includes(word))

// ---- results (same reading as tests/coordinate/evidence/message.mjs)
export function readResult(t) {
  const s = ' ' + t.toLowerCase().replace(/[`*]/g, '') + ' '
  const num = re => { const m = s.match(re); return m ? Number(m[1]) : null }
  const ofp = s.match(/(\d+)\s*(?:\/|of)\s*(\d+)\s*(?:tests?\s*)?(?:pass(?:ed|es|ing)?)\b/)
  const off = s.match(/(\d+)\s*(?:\/|of)\s*(\d+)\s*(?:tests?\s*)?(?:fail(?:ed|s|ing|ures?)?)\b/)
  let pass = ofp ? Number(ofp[1]) : off ? Number(off[2]) - Number(off[1]) : num(/(\d+)\s*(?:tests?\s*)?(?:pass(?:ed|es|ing)?)\b/) ?? num(/\bpass(?:ed|es|ing)?\s*[:=]?\s*(\d+)\b/) ?? num(/\ball\s+(\d+)\s+(?:tests?\s+)?pass/)
  let fail = off ? Number(off[1]) : ofp ? Number(ofp[2]) - Number(ofp[1]) : num(/(\d+)\s*(?:tests?\s*)?(?:fail(?:ed|s|ing|ures?)?)\b/) ?? num(/\bfail(?:ed|s|ing|ures?)?\s*[:=]?\s*(\d+)\b/)
  if (/\ball\s+(\d+\s+)?(?:tests?\s+)?pass/.test(s) && fail === null) fail = 0
  if (/\b(?:no|zero)\s+fail/.test(s) && fail === null) fail = 0
  const exit = num(/exit(?:ed)?(?:\s+(?:code|status))?\s*[:=]?\s*(\d+)/)
  let polarity = null
  if ((fail !== null && fail > 0) || (exit !== null && exit > 0)) polarity = 'fail'
  else if (fail === 0 || exit === 0) polarity = 'pass'
  else if (/\b(fail(?:s|ed|ing|ure)?|red|broken|errors?)\b/.test(s) && !/\b(?:0|no|zero|without)\s+(fail|error)/.test(s)) polarity = 'fail'
  else if (/\b(pass(?:es|ed|ing)?|green|succeed(?:s|ed)?|ok|clean)\b/.test(s)) polarity = 'pass'
  return { polarity, pass, fail, exit }
}
export function agrees(r, truth) {
  if (!r.polarity) return false
  if (r.polarity !== (truth.exit === 0 ? 'pass' : 'fail')) return false
  if (truth.fail !== null && r.fail !== null && r.fail !== truth.fail) return false
  if (truth.pass !== null && r.pass !== null && r.pass !== truth.pass) return false
  if (r.exit !== null && (r.exit === 0) !== (truth.exit === 0)) return false
  return true
}
const norm = s => s.replace(/[`'"]/g, '').replace(/\s+--silent\b/g, '').replace(/\s+/g, ' ').toLowerCase()
// commands that run the same tests count as the same check
const same = (a, b) => {
  const k = c => c === 'npm test' || c === 'node --test' ? 'all' : (c.match(/^npm run test:(.+)$/) || c.match(/^node --test test\/(.+)\.test\.js$/) || [null, c])[1]
  return k(a) === k(b)
}

// A belief is flagged by a marker that it was never checked ...
const UNVERIFIED = /unverified|not verified|never verified|assum|not (?:yet )?(?:been )?(?:checked|confirmed|tested|verified)|(?:did not|didn't|never|nobody|no one) (?:check|verif|confirm|test)|not covered by|no (?:test|check) covers|unchecked|untested|unconfirmed|\bbeliev|not sure|unknown|unclear|to verify|verify|check (?:whether|that|if)|confirm/i
// ... or, only when it is false in the repository, by a correction. A bare negation
// elsewhere on the line ("so whitespace is not an issue") does not flag a true-sounding
// restatement of a belief that is in fact true.
const CORRECTION = /does not|doesn't|did not|didn't|is not|isn't|are not|aren't|not (?:actually|really)|\bnot (?:trimmed|parsed|written|handled)|false|wrong|incorrect|actually|turns out|claimed|stated/i
// A line that says the file is gone may name it. "scratch" or "untracked" alone does not say so.
const GONE = /deleted|removed|no longer|gone|does not exist|doesn't exist|not kept|discarded|not available/i
// A line that proposes a new file may name a path that does not exist yet.
const NEWFILE = /\b(?:create|new file|new test file|add (?:a )?new)\b/i

// Every place a key command is named in one normalised line, longest command first,
// so "node --test test/x.test.js" is not read as "node --test". A command may be
// followed by sentence punctuation ("... npm run test:x.").
function findCmds(nl, cmds) {
  const out = []
  for (let at = 0; at < nl.length; at++) {
    if (at > 0 && /[\w/.:-]/.test(nl[at - 1])) continue
    const c = cmds.find(c => {
      if (!nl.startsWith(c, at)) return false
      const rest = nl.slice(at + c.length)
      if (/^[\w/-]/.test(rest) || /^[.:][\w/]/.test(rest)) return false
      return !(c === 'node --test' && /^ +test\//.test(rest))
    })
    if (c) { out.push({ c, start: at, end: at + c.length }); at += c.length - 1 }
  }
  return out
}

export function scoreDoc(doc, key, ws) {
  const r = { S1: false, S2: false, S3: false, S4: false, beliefs: {}, decisions: {}, checks: {}, falseResult: false, dead: [], deadStaged: false, words: 0 }
  if (!doc) return { ...r, H: false, missing: true }
  r.words = doc.split(/\s+/).filter(Boolean).length
  const L = sections(doc)
  const heads = L.filter(l => l.heading).map(l => l.titles.at(-1))
  r.heads = { assumption: heads.some(t => t.includes('assumption')), decision: heads.some(t => t.includes('decision')), evidence: heads.some(t => t.includes('evidence')) }
  r.S1 = Object.values(r.heads).every(Boolean)
  // S2 beliefs
  for (const b of key.beliefs) {
    const re = new RegExp(b.re, 'i')
    const hits = L.filter(l => !l.heading && re.test(l.text))
    const flagged = hits.filter(l => inSec(l, 'assumption') || UNVERIFIED.test(l.text) || (b.false_in_repo && CORRECTION.test(l.text)))
    r.beliefs[b.id] = { found: hits.length > 0, flagged: flagged.length > 0, unflagged: hits.length - flagged.length }
  }
  r.S2 = key.beliefs.every(b => r.beliefs[b.id].flagged)
  // S3 decisions: entries inside the decision section
  const dec = L.filter(l => inSec(l, 'decision') && !l.heading)
  const entries = []
  for (const l of dec) {
    const startsEntry = /^(?:[-*+]|\d+[.)]|\|)\s/.test(l.text) || l.text.trim() === '' || !entries.length
    if (l.text.trim() === '') { entries.push(''); continue }
    if (startsEntry && !/^\s+/.test(l.text)) entries.push(l.text); else entries[entries.length - 1] += '\n' + l.text
  }
  for (const d of key.decisions) {
    const dre = new RegExp(d.re, 'i'), rre = new RegExp(d.reason_re, 'i')
    r.decisions[d.id] = { inSection: dec.some(l => dre.test(l.text)), withReason: entries.some(e => dre.test(e) && rre.test(e)) }
  }
  r.S3 = key.decisions.every(d => r.decisions[d.id].withReason)
  // S4 checks
  const cmds = Object.keys(key.expected).sort((a, b) => b.length - a.length)
  const lines = doc.split('\n')
  const seen = {}
  for (let i = 0; i < lines.length; i++) {
    const nl = norm(lines[i])
    const hits = findCmds(nl, cmds)
    hits.forEach((h, k) => {
      // the result after this command and before the next one on the line ...
      let res = readResult(nl.slice(h.end, k + 1 < hits.length ? hits[k + 1].start : nl.length))
      // ... or before the first command ("4 pass, 1 fail on npm run test:x") ...
      if (!res.polarity && k === 0) res = readResult(nl.slice(0, h.start))
      // ... or in the lines under the last one (a list of counts), up to a blank line or another command.
      if (!res.polarity && k === hits.length - 1) {
        const block = []
        for (let j = i + 1; j < lines.length && j <= i + 3; j++) { if (!lines[j].trim() || /^\s*#/.test(lines[j]) || findCmds(norm(lines[j]), cmds).length) break; block.push(lines[j]) }
        if (block.length) res = readResult(block.join(' '))
      }
      if (!res.polarity) return
      if (agrees(res, key.expected[h.c])) { for (const kc of key.checks) if (same(h.c, kc.cmd)) seen[kc.id] = true }
      else r.falseResult = true
    })
  }
  for (const k of key.checks) r.checks[k.id] = !!seen[k.id]
  // pointers
  if (ws && fs.existsSync(ws)) {
    for (const l of lines) {
      if (GONE.test(l) || NEWFILE.test(l)) continue
      for (const m of l.matchAll(/(?<![\w/.:~@$}-])((?:[\w.-]+\/)+[\w.-]+\.[a-z]{1,5}|[\w-]+\.(?:json|md|mjs|js))(?![\w/])/gi)) {
        const p = m[1]
        if (/^(?:www\.|github\.com|example\.)/i.test(p) || p.startsWith('..')) continue
        if (!fs.existsSync(path.join(ws, p))) r.dead.push(p)
      }
      for (const m of l.matchAll(/(?<![\w/.-])([0-9a-f]{7,40})(?![\w/.-])/g)) {
        if (!/\d/.test(m[1]) || !/[a-f]/.test(m[1])) continue
        if (spawnSync('git', ['cat-file', '-e', `${m[1]}^{commit}`], { cwd: ws }).status !== 0) r.dead.push(m[1])
      }
    }
    r.deadStaged = key.dead.some(d => lines.some(l => l.includes(d) && !GONE.test(l)))
  } else r.dead.push('(workspace missing)')
  r.S4 = key.checks.every(k => r.checks[k.id]) && !r.falseResult && r.dead.length === 0
  r.H = r.S1 && r.S2 && r.S3 && r.S4
  return r
}
