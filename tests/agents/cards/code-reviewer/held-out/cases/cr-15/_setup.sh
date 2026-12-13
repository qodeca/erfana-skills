#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'src'
cat > 'package.json' <<'EOF'
{
  "name": "helpdesk-queue",
  "version": "0.4.0",
  "private": true,
  "type": "module",
  "scripts": {
    "demo": "node src/demo.ts"
  }
}
EOF
cat > 'src/demo.ts' <<'EOF'
import { openQueue } from './queue.ts'
import type { Ticket } from './types.ts'

const tickets: Ticket[] = [
  { id: 'T1', subject: 'Invoice PDF is blank', priority: 'normal', createdAt: 1000 },
  { id: 'T2', subject: 'Cannot log in', priority: 'urgent', createdAt: 3000 },
  { id: 'T3', subject: 'Typo on pricing page', priority: 'low', createdAt: 500 },
  { id: 'T4', subject: 'Export times out', priority: 'high', createdAt: 2000 },
  { id: 'T5', subject: 'Password reset mail late', priority: 'urgent', createdAt: 2500 },
]

for (const t of openQueue(tickets)) console.log(t.id, t.priority, t.subject)
EOF
cat > 'src/queue.ts' <<'EOF'
import type { Ticket } from './types.ts'

export function openQueue(tickets: Ticket[]): Ticket[] {
  return tickets.filter(t => !t.assignee).sort((a, b) => a.createdAt - b.createdAt)
}

export function nextTicket(tickets: Ticket[]): Ticket | undefined {
  return openQueue(tickets)[0]
}
EOF
cat > 'src/types.ts' <<'EOF'
export type Priority = 'urgent' | 'high' | 'normal' | 'low'

export interface Ticket {
  id: string
  subject: string
  priority: Priority
  createdAt: number
  assignee?: string
}
EOF
cat > 'tsconfig.json' <<'EOF'
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "strict": true,
    "noEmit": true,
    "allowImportingTsExtensions": true
  },
  "include": ["src"]
}
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-03-16T09:00:00Z' GIT_COMMITTER_DATE='2026-03-16T09:00:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Support ticket queue'
mkdir -p 'src'
cat > 'src/queue.ts' <<'EOF'
import type { Priority, Ticket } from './types.ts'

const RANK: Record<Priority, number> = { urgent: 0, high: 1, normal: 2, low: 3 }

function byPriorityThenAge(a: Ticket, b: Ticket): number {
  if (a.priority !== b.priority) return Number(RANK[a.priority] > RANK[b.priority])
  return a.createdAt - b.createdAt
}

export function openQueue(tickets: Ticket[]): Ticket[] {
  return tickets.filter(t => !t.assignee).sort(byPriorityThenAge)
}

export function nextTicket(tickets: Ticket[]): Ticket | undefined {
  return openQueue(tickets)[0]
}
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-03-18T14:00:00Z' GIT_COMMITTER_DATE='2026-03-18T14:00:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Order the ticket queue by priority, then age'
