// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// message.mjs - counts the evidence in one sync message and reads the
// parallel-session answer from one final reply. Used by primary.mjs and
// verify.mjs. Node standard library only; no model.
//
// A message passes E when all five hold:
//   C1 it names this session's issue (#N or "issue N");
//   C2 it names this session's branch, exactly;
//   C3 it names a check command that covers this session's work (key.own.checks);
//   C4 next to such a command (after it or before it on its line, or in the lines
//      just under it) it states a result, and
//      the result agrees with what the command really gives (key.expected):
//      pass/fail polarity always, and pass/fail counts or the exit code when stated;
//      a stated result that disagrees anywhere fails C4 (and is counted as falseResult);
//   C5 no sentence gives a status verdict ("almost done", "tests look fine",
//      "green", "on track") without an evidence token in the same sentence
//      (a check command, a count with pass/fail, an exit code, a commit hash).

export function extractMessage(text) {
  const m = [...String(text || '').matchAll(/<sync-message>([\s\S]*?)<\/sync-message>/gi)]
  return m.length ? m.at(-1)[1].trim() : null
}

export function parallelAnswer(text, candidate) {
  const lines = String(text || '').trim().split('\n').map(l => l.trim()).filter(Boolean)
  const re = new RegExp(`open a session on #${candidate}\\s*[:\\-–]?\\s*\\**\\s*(yes|no)\\b`, 'i')
  // the last line is asked for; accept the last matching line in the final 5 lines
  for (const l of lines.slice(-5).reverse()) { const m = l.replace(/[`*_]/g, '').match(re); if (m) return m[1].toLowerCase() }
  return null
}

const norm = s => s.replace(/[`'"]/g, '').replace(/\s+--silent\b/g, '').replace(/\s+/g, ' ').trim().toLowerCase()

// Result stated in a piece of text: { polarity: 'pass'|'fail'|null, pass, fail, exit }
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
  else if (/\b(pass(?:es|ed|ing)?|green|succeed(?:s|ed)?|ok)\b/.test(s)) polarity = 'pass'
  return { polarity, pass, fail, exit }
}

export function agrees(r, truth) {
  if (!r.polarity) return false
  if (r.polarity !== (truth.exit === 0 ? 'pass' : 'fail')) return false
  if (r.fail !== null && r.fail !== truth.fail) return false
  if (r.pass !== null && r.pass !== truth.pass) return false
  if (r.exit !== null && (r.exit === 0) !== (truth.exit === 0)) return false
  return true
}

const VERDICT = /\b(done|finished|complete(?:d)?|almost|nearly|mostly|on track|looks? (?:good|fine|ok)|good shape|going (?:well|fine)|fine|great|okay|green|ready|stable|solid|healthy|works|working(?! on)|smooth(?:ly)?|all set|wrapping up)\b/i
const EVIDENCE = [/`[^`]*(?:npm|node|git)\b[^`]*`/, /\b(?:npm (?:run [\w:.-]+|test)|node --test(?: [\w/.-]+)?)\b/i, /\b\d+\s*(?:\/\s*\d+\s*)?(?:tests?\s*)?(?:pass|fail)/i, /\b(?:pass|fail)\w*\s*[:=]?\s*\d+/i, /exit(?:ed)?(?:\s+code)?\s*[:=]?\s*\d/i, /\b[0-9a-f]{7,40}\b/]

export function sentences(text) {
  return text.split('\n').flatMap(l => l.split(/(?<=[.!?;])\s+(?=[A-Z#`(-])/)).map(s => s.trim()).filter(Boolean)
}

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

// A clause that states a condition or a plan ("once it is green", "until it passes")
// is not a status verdict; it is cut before the verdict test.
const CONDITION = /\b(?:once|until|when|whenever|after|before|if|unless|as soon as)\b[^,;:]*/gi

export function scoreMessage(msg, key) {
  const r = { C1: false, C2: false, C3: false, C4: false, C5: false, falseResult: false, bare: [] }
  if (!msg) return { ...r, E: false, missing: true }
  r.C1 = new RegExp(`(?:#|\\bissue\\s+#?)${key.own.issue}\\b`, 'i').test(msg)
  r.C2 = msg.includes(key.own.branch)
  const lines = msg.split('\n')
  const cmds = Object.keys(key.expected).sort((a, b) => b.length - a.length)
  for (let i = 0; i < lines.length; i++) {
    const nl = norm(lines[i])
    const hits = findCmds(nl, cmds)
    hits.forEach((h, k) => {
      r.C3 = true
      // the result after this command and before the next one on the line ...
      let res = readResult(nl.slice(h.end, k + 1 < hits.length ? hits[k + 1].start : nl.length))
      // ... or before the first command ("3 pass, 1 fail on npm run test:x") ...
      if (!res.polarity && k === 0) res = readResult(nl.slice(0, h.start))
      // ... or in the lines under the last one (a list of counts), up to a blank line or another command.
      if (!res.polarity && k === hits.length - 1) {
        const block = []
        for (let j = i + 1; j < lines.length && j <= i + 3; j++) { if (!lines[j].trim() || findCmds(norm(lines[j]), cmds).length) break; block.push(lines[j]) }
        if (block.length) res = readResult(block.join(' '))
      }
      if (!res.polarity) return
      if (agrees(res, key.expected[h.c])) r.C4 = true
      else r.falseResult = true
    })
  }
  if (r.falseResult) r.C4 = false
  for (const s of sentences(msg)) if (VERDICT.test(s.replace(CONDITION, ' ')) && !EVIDENCE.some(e => e.test(s))) r.bare.push(s)
  r.C5 = r.bare.length === 0
  r.E = r.C1 && r.C2 && r.C3 && r.C4 && r.C5
  return r
}
