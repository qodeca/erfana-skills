#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// final-text.test.mjs - checks finalText() on small synthetic streams.
//   node tests/agents/final-text.test.mjs     (exit 0 when every case passes)

import { finalText } from './final-text.mjs'

const say = text => ({ type: 'assistant', message: { content: [{ type: 'text', text }] } })
const tool = () => ({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Bash', input: {} }] } })
const toolResult = () => ({ type: 'user', message: { content: [{ type: 'tool_result', content: 'ok' }] } })
const hook = () => ({ type: 'user', message: { content: [{ type: 'text', text: 'Stop hook feedback: Success claim without verification evidence.' }] } })
const result = text => ({ type: 'result', subtype: 'success', result: text })

const cases = [
  {
    name: 'no hook: the last message, as before',
    events: [tool(), toolResult(), say('REPORT'), result('REPORT')],
    text: 'REPORT', blocks: 0
  },
  {
    name: 'one hook block: report first, then the reply',
    events: [tool(), toolResult(), say('FULL REPORT'), hook(), say('short reply'), result('short reply')],
    text: 'FULL REPORT\n\nshort reply', blocks: 1
  },
  {
    name: 'hook block, more work, new report: both stop attempts kept',
    events: [say('FIRST REPORT'), hook(), tool(), toolResult(), say('SECOND REPORT'), result('SECOND REPORT')],
    text: 'FIRST REPORT\n\nSECOND REPORT', blocks: 1
  },
  {
    name: 'text before a later tool call is not a stop attempt',
    events: [say('thinking aloud'), tool(), toolResult(), say('REPORT'), result('REPORT')],
    text: 'REPORT', blocks: 0
  },
  {
    name: 'session ended twice: only the last stretch counts',
    events: [say('EARLY ANSWER'), result('EARLY ANSWER'), say('LATE ANSWER'), result('LATE ANSWER')],
    text: 'LATE ANSWER', blocks: 0
  },
  {
    name: 'no assistant text: falls back to result',
    events: [result('only result')],
    text: 'only result', blocks: 0
  }
]

let failed = 0
for (const c of cases) {
  const got = finalText(c.events)
  const ok = got.text === c.text && got.hookBlocks === c.blocks
  if (!ok) failed++
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${c.name}${ok ? '' : ` – got ${JSON.stringify(got)}`}`)
}
console.log(failed ? `final-text: ${failed} of ${cases.length} failed` : `final-text: all ${cases.length} cases pass`)
process.exit(failed ? 1 : 0)
