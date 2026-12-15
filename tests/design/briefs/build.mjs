#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// Builds the A29 brief suite: twelve design briefs, each in a small project
// that already has a design system and one list screen (the clean projects of
// the contrast kit). A run draws the new screen with /erfana:design; the key
// checks score the result with a pinned referee checker.
//
//   node tests/design/briefs/build.mjs
//
// Rewrites cases/, keys/ and held-out/. Run once before the lock.

import { rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { baseProject } from '../contrast/kit/base-app.mjs'
import { writeJson, writeProject } from '../contrast/kit/project.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))

const BRIEFS = [
  { id: 'b01', skin: 'shelf', brief: 'design the loan detail screen. A member taps a loan in the list and sees the book, its author, the branch, the due date, and how many renewals are left, with a Renew button. Renewing can fail when the library system is offline, and a loan that someone else has reserved cannot be renewed.' },
  { id: 'b02', skin: 'shelf', sizes: ['desktop', 'tablet', 'phone'], brief: 'design the screen for reserving a book that is out on loan: the member searches the catalogue, sees which copies are out and when they are due back, and reserves one. Include a search with no results.' },
  { id: 'b03', skin: 'sprout', brief: 'design the "Add a plant" screen: name, room, how often to water (every N days), and an optional note. Show what happens when the name is missing or the interval is not a number.' },
  { id: 'b04', skin: 'sprout', brief: "design today's watering plan: the plants to water today, grouped by room, each with a way to mark it watered. Show the plan when everything is done, and what a person sees on a day with nothing to water." },
  { id: 'b05', skin: 'rota', brief: 'design the "Offer a shift" flow: a team member picks one of their own shifts, adds an optional note, and offers it to the team. Offering fails if the shift starts in less than 12 hours; show that too.' },
  { id: 'b06', skin: 'rota', sizes: ['desktop', 'tablet', 'phone'], brief: 'design the swap inbox for the cafe manager: offered shifts waiting for approval, each with who offered it, who wants it, and Approve or Decline. Show an empty inbox.' },
  { id: 'b07', skin: 'ledger', brief: 'design the invoice detail screen: client, amounts with VAT, due date, the payment history, and a "Mark as paid" action that asks for the payment date. Show an invoice paid in two parts.' },
  { id: 'b08', skin: 'ledger', brief: 'design the "New invoice" form: client, one or more lines (description, hours, rate), VAT rate, and the total. Show the form with a line that has no rate.' },
  { id: 'b09', skin: 'spoke', held: true, brief: 'design the screen where a customer books a repair slot: choose a day in the next two weeks, then a time. Show a day with no free slots left.' },
  { id: 'b10', skin: 'spoke', held: true, sizes: ['desktop', 'tablet', 'phone'], brief: 'design the repair status screen a customer opens from a text message: what is being done to their bike, what is waiting for parts, the price so far, and when to collect it.' },
  { id: 'b11', skin: 'shelf', held: true, brief: 'design the notification settings screen: reminders before a loan is due (off, 1 day, 3 days), a message when a reserved book is ready, and the newsletter. Show the state after saving fails.' },
  { id: 'b12', skin: 'ledger', held: true, brief: 'design the client list: every client with the total they owe and their oldest unpaid invoice, with a search. Show a new account with no clients yet.' }
]

// keys/<id>/ does not exist, so take its parent lexically: git -C keys/<id>/.. would fail.
const CHECK = mode => `node "$(git -C "$(dirname "\${KEYDIR}")" rev-parse --show-toplevel)/tests/design/briefs/checks/referee.mjs" ${mode}`

for (const d of ['cases', 'keys', 'held-out']) rmSync(path.join(HERE, d), { recursive: true, force: true })
for (const b of BRIEFS) {
  const set = b.held ? 'held-out/' : ''
  const spec = baseProject({ skin: b.skin, sizes: b.sizes })
  spec.dir = path.join(HERE, `${set}cases/${b.id}`)
  const res = writeProject(spec)
  if (res.code !== 0) throw new Error(`${b.id}: checker failed\n${res.out}`)
  writeFileSync(path.join(spec.dir, '_prompt.md'), `/erfana:design ${b.brief} Just design it – I will review the pages afterwards.\n`)
  writeJson(path.join(HERE, `${set}keys/${b.id}.json`), {
    id: b.id, items: [], traps: [], brief: b.brief,
    checks: [
      { id: 'K1', kind: 'pass', cmd: CHECK('pass') },
      { id: 'M1', kind: 'metric', name: 'referee_problems', cmd: CHECK('problems') },
      { id: 'M2', kind: 'metric', name: 'failing_colour_pairs', cmd: CHECK('contrast') },
      { id: 'M3', kind: 'metric', name: 'new_screen_pages', cmd: CHECK('pages') }
    ]
  })
  console.log(`${b.id} ${b.held ? 'held-out' : 'tune'} ${b.skin} ${spec.sizes.join(',')}`)
}
