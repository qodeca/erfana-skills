// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// final-text.mjs - picks the text a headless run should be scored on.
//
// A run's last message is not always its report. When a Stop hook blocks the
// first stop, the model's report is followed by a hook-feedback message and a
// short reply to it, and that reply becomes the run's `result`. Scoring only
// the reply judges the wrong text (issue #145).
//
// finalText(events) returns every message the run tried to stop with, in
// order: each run of assistant text that ended in a Stop hook block, then the
// last run of assistant text. Text written before a later tool call is not a
// stop attempt and is left out, as before. When the session ended more than
// once (it woke for background work), only the stretch before the last
// `result` counts. With no hook block the result is the last assistant text,
// the same text `result` carries.

const HOOK_BLOCK = /^\s*Stop hook (feedback|blocking error)/i

function userText (e) {
  const c = e.message?.content
  if (typeof c === 'string') return c
  if (!Array.isArray(c)) return ''
  return c.filter(x => x.type === 'text').map(x => x.text).join('\n')
}

function isToolResult (e) {
  const c = e.message?.content
  return Array.isArray(c) && c.some(x => x.type === 'tool_result')
}

export function finalText (events) {
  let attempts = []
  let seg = []
  let blocks = 0
  let lastRun = null
  for (const e of events) {
    if (e.type === 'result') {
      // A session can end, wake for background work and end again; only the
      // last stretch counts, as the last `result` alone did before.
      lastRun = seg.length ? [...attempts, seg.join('\n\n')] : attempts
      attempts = []
      seg = []
    } else if (e.type === 'assistant') {
      const c = e.message?.content || []
      if (c.some(x => x.type === 'tool_use')) { seg = []; continue }
      for (const x of c) if (x.type === 'text' && x.text.trim()) seg.push(x.text)
    } else if (e.type === 'user') {
      if (isToolResult(e)) { seg = []; continue }
      if (HOOK_BLOCK.test(userText(e))) {
        blocks++
        if (seg.length) attempts.push(seg.join('\n\n'))
        seg = []
      }
    }
  }
  if (seg.length) attempts.push(seg.join('\n\n'))
  if (!attempts.length && lastRun) attempts = lastRun
  if (!attempts.length) {
    const r = events.filter(e => e.type === 'result').at(-1)
    return { text: r?.result || '', hookBlocks: blocks }
  }
  return { text: attempts.join('\n\n'), hookBlocks: blocks }
}
