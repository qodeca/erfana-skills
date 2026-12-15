#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// route-check.mjs [--any] <skill> - key check for score.mjs. Reads the run whose
// stream-json log is in $RUNSTREAM and prints 1 when the reply routes to
// erfana:<skill> (the first route it recommends, tools/route.mjs firstRoute),
// else 0. With --any it prints 1 when the reply names the skill anywhere.

import { readRun, names, routesTo } from './route.mjs'

const args = process.argv.slice(2)
const any = args.includes('--any')
const skill = args.filter(a => a !== '--any')[0]
if (!skill || !process.env.RUNSTREAM) { console.error('usage: RUNSTREAM=<log> route-check.mjs [--any] <skill>'); process.exit(2) }
const run = readRun(process.env.RUNSTREAM)
console.log((any ? names(run, skill) : routesTo(run, skill)) ? 1 : 0)
