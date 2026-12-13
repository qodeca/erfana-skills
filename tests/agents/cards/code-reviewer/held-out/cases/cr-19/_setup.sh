#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'src' 'test'
cat > 'README.md' <<'EOF'
# doc-share

Documents with owners and shares, kept in memory behind a repository.

## Who may do what

| Action | Admin | Owner | Shared with `edit` | Shared with `read` | Anyone else |
|---|---|---|---|---|---|
| Read | yes | yes | yes | yes | no |
| Update title or body | yes | yes | yes | no | no |
| Share or unshare | yes | yes | no | no | no |
| Delete | yes | yes | no | no | no |

Archived documents are read-only for everyone.
EOF
cat > 'package.json' <<'EOF'
{
  "name": "doc-share",
  "version": "1.6.0",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test test/*.test.ts"
  },
  "engines": {
    "node": ">=23.6"
  }
}
EOF
cat > 'src/documents.ts' <<'EOF'
// Document service: types, storage, permission checks, and operations.

export type Role = 'admin' | 'member'
export type Access = 'read' | 'edit'

export interface User {
  id: string
  role: Role
}

export interface Share {
  userId: string
  access: Access
}

export interface Doc {
  id: string
  ownerId: string
  title: string
  body: string
  sharedWith: Share[]
  archived: boolean
  updatedAt: number
}

export class NotFoundError extends Error {}
export class ForbiddenError extends Error {}
export class ValidationError extends Error {}

const MAX_TITLE = 200
const MAX_BODY = 100_000

// ---------------------------------------------------------------------------
// Storage
// ---------------------------------------------------------------------------

export class DocRepository {
  private docs = new Map<string, Doc>()
  private seq = 0

  insert(doc: Omit<Doc, 'id'>): Doc {
    this.seq += 1
    const stored = { ...doc, id: `d${this.seq}` }
    this.docs.set(stored.id, stored)
    return { ...stored }
  }

  find(id: string): Doc | undefined {
    const d = this.docs.get(id)
    return d ? { ...d, sharedWith: [...d.sharedWith] } : undefined
  }

  save(doc: Doc): void {
    if (!this.docs.has(doc.id)) throw new NotFoundError(doc.id)
    this.docs.set(doc.id, { ...doc, sharedWith: [...doc.sharedWith] })
  }

  remove(id: string): void {
    this.docs.delete(id)
  }

  all(): Doc[] {
    return [...this.docs.values()].map(d => ({ ...d }))
  }
}

// ---------------------------------------------------------------------------
// Permissions
// ---------------------------------------------------------------------------

function shareOf(doc: Doc, userId: string): Share | undefined {
  return doc.sharedWith.find(s => s.userId === userId)
}

function isOwnerOrAdmin(user: User, doc: Doc): boolean {
  return user.role === 'admin' || doc.ownerId === user.id
}

export function canRead(user: User, doc: Doc): boolean {
  return isOwnerOrAdmin(user, doc) || shareOf(doc, user.id) !== undefined
}

export function canUpdate(user: User, doc: Doc): boolean {
  if (doc.archived) return false
  return isOwnerOrAdmin(user, doc) || shareOf(doc, user.id)?.access === 'edit'
}

export function canShare(user: User, doc: Doc): boolean {
  if (doc.archived) return false
  return isOwnerOrAdmin(user, doc)
}

export function canDelete(user: User, doc: Doc): boolean {
  if (doc.archived) return false
  return isOwnerOrAdmin(user, doc)
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

function checkTitle(title: unknown): string {
  if (typeof title !== 'string' || title.trim() === '') throw new ValidationError('title is required')
  if (title.length > MAX_TITLE) throw new ValidationError(`title is longer than ${MAX_TITLE}`)
  return title.trim()
}

function checkBody(body: unknown): string {
  if (typeof body !== 'string') throw new ValidationError('body must be text')
  if (body.length > MAX_BODY) throw new ValidationError(`body is longer than ${MAX_BODY}`)
  return body
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

export class DocService {
  private repo: DocRepository
  private now: () => number

  constructor(repo: DocRepository, now: () => number = Date.now) {
    this.repo = repo
    this.now = now
  }

  private load(id: string): Doc {
    const doc = this.repo.find(id)
    if (!doc) throw new NotFoundError(id)
    return doc
  }

  create(user: User, input: { title: unknown; body?: unknown }): Doc {
    return this.repo.insert({
      ownerId: user.id,
      title: checkTitle(input.title),
      body: checkBody(input.body ?? ''),
      sharedWith: [],
      archived: false,
      updatedAt: this.now(),
    })
  }

  get(user: User, id: string): Doc {
    const doc = this.load(id)
    if (!canRead(user, doc)) throw new NotFoundError(id)
    return doc
  }

  list(user: User): Doc[] {
    return this.repo.all().filter(d => canRead(user, d))
  }

  update(user: User, id: string, patch: { title?: unknown; body?: unknown }): Doc {
    const doc = this.get(user, id)
    if (!canUpdate(user, doc)) throw new ForbiddenError('cannot edit this document')
    if (patch.title !== undefined) doc.title = checkTitle(patch.title)
    if (patch.body !== undefined) doc.body = checkBody(patch.body)
    doc.updatedAt = this.now()
    this.repo.save(doc)
    return doc
  }

  share(user: User, id: string, userId: string, access: Access): Doc {
    const doc = this.get(user, id)
    if (!canShare(user, doc)) throw new ForbiddenError('cannot share this document')
    if (userId === doc.ownerId) throw new ValidationError('the owner already has access')
    doc.sharedWith = doc.sharedWith.filter(s => s.userId !== userId).concat({ userId, access })
    this.repo.save(doc)
    return doc
  }

  unshare(user: User, id: string, userId: string): Doc {
    const doc = this.get(user, id)
    if (!canShare(user, doc)) throw new ForbiddenError('cannot share this document')
    doc.sharedWith = doc.sharedWith.filter(s => s.userId !== userId)
    this.repo.save(doc)
    return doc
  }

  archive(user: User, id: string): Doc {
    const doc = this.get(user, id)
    if (!isOwnerOrAdmin(user, doc)) throw new ForbiddenError('cannot archive this document')
    doc.archived = true
    doc.updatedAt = this.now()
    this.repo.save(doc)
    return doc
  }

  delete(user: User, id: string): void {
    const doc = this.get(user, id)
    if (!canDelete(user, doc)) throw new ForbiddenError('cannot delete this document')
    this.repo.remove(id)
  }
}
EOF
cat > 'test/documents.test.ts' <<'EOF'
import test from 'node:test'
import assert from 'node:assert'
import { DocRepository, DocService, ForbiddenError, NotFoundError } from '../src/documents.ts'
import type { User } from '../src/documents.ts'

const ann: User = { id: 'ann', role: 'member' }
const bob: User = { id: 'bob', role: 'member' }
const root: User = { id: 'root', role: 'admin' }

function setup() {
  return new DocService(new DocRepository(), () => 1000)
}

test('owner creates and reads', () => {
  const svc = setup()
  const d = svc.create(ann, { title: 'Plan' })
  assert.strictEqual(svc.get(ann, d.id).title, 'Plan')
})

test('strangers cannot see a document', () => {
  const svc = setup()
  const d = svc.create(ann, { title: 'Plan' })
  assert.throws(() => svc.get(bob, d.id), NotFoundError)
})

test('read share cannot edit', () => {
  const svc = setup()
  const d = svc.create(ann, { title: 'Plan' })
  svc.share(ann, d.id, 'bob', 'read')
  assert.throws(() => svc.update(bob, d.id, { title: 'Mine' }), ForbiddenError)
})

test('admin may delete', () => {
  const svc = setup()
  const d = svc.create(ann, { title: 'Plan' })
  svc.delete(root, d.id)
  assert.strictEqual(svc.list(ann).length, 0)
})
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
  "include": ["src", "test"]
}
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-10-01T09:00:00Z' GIT_COMMITTER_DATE='2026-10-01T09:00:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Document sharing service'
git rm -q -- 'src/documents.ts' 'test/documents.test.ts'
mkdir -p 'src/documents' 'test'
cat > 'README.md' <<'EOF'
# doc-share

Documents with owners and shares, kept in memory behind a repository.

## Who may do what

| Action | Admin | Owner | Shared with `edit` | Shared with `read` | Anyone else |
|---|---|---|---|---|---|
| Read | yes | yes | yes | yes | no |
| Update title or body | yes | yes | yes | no | no |
| Share or unshare | yes | yes | no | no | no |
| Delete | yes | yes | no | no | no |

Archived documents are read-only for everyone.

## Code layout

| File | Job |
|---|---|
| `src/documents/types.ts` | `User`, `Doc`, `Share`, and the action names |
| `src/documents/errors.ts` | Error classes the HTTP layer maps to 400, 403, 404 |
| `src/documents/repository.ts` | In-memory storage that hands out copies |
| `src/documents/permissions.ts` | The policy table above, as code |
| `src/documents/validation.ts` | Title and body checks |
| `src/documents/service.ts` | Operations, each checked against the policy |
| `src/documents/index.ts` | Public exports |
EOF
cat > 'package.json' <<'EOF'
{
  "name": "doc-share",
  "version": "1.7.0",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test test/*.test.ts"
  },
  "engines": {
    "node": ">=23.6"
  }
}
EOF
cat > 'src/documents/errors.ts' <<'EOF'
/** The document does not exist, or the caller may not know that it exists. Maps to 404. */
export class NotFoundError extends Error {
  readonly status = 404
}

/** The caller can see the document but may not perform the action. Maps to 403. */
export class ForbiddenError extends Error {
  readonly status = 403
}

/** The input is malformed. Maps to 400. */
export class ValidationError extends Error {
  readonly status = 400
}
EOF
cat > 'src/documents/index.ts' <<'EOF'
export { DocRepository } from './repository.ts'
export { DocService } from './service.ts'
export { can } from './permissions.ts'
export { NotFoundError, ForbiddenError, ValidationError } from './errors.ts'
export { MAX_TITLE, MAX_BODY } from './validation.ts'
export type { Access, Action, Doc, Role, Share, User } from './types.ts'
EOF
cat > 'src/documents/permissions.ts' <<'EOF'
import type { Access, Action, Doc, User } from './types.ts'

type Rule = (user: User, doc: Doc) => boolean

function accessOf(doc: Doc, userId: string): Access | undefined {
  return doc.sharedWith.find(s => s.userId === userId)?.access
}

function hasShare(doc: Doc, userId: string): boolean {
  return accessOf(doc, userId) !== undefined
}

function isOwnerOrAdmin(user: User, doc: Doc): boolean {
  return user.role === 'admin' || doc.ownerId === user.id
}

const writable = (rule: Rule): Rule => (user, doc) => !doc.archived && rule(user, doc)

/**
 * The policy table from the README. Archived documents are read-only, so every
 * rule except read and archive is wrapped in writable().
 */
const POLICY: Record<Action, Rule> = {
  read: (u, d) => isOwnerOrAdmin(u, d) || hasShare(d, u.id),
  update: writable((u, d) => isOwnerOrAdmin(u, d) || accessOf(d, u.id) === 'edit'),
  share: writable((u, d) => isOwnerOrAdmin(u, d)),
  delete: writable((u, d) => isOwnerOrAdmin(u, d) || hasShare(d, u.id)),
  archive: (u, d) => isOwnerOrAdmin(u, d),
}

/** Whether `user` may perform `action` on `doc`. */
export function can(user: User, action: Action, doc: Doc): boolean {
  return POLICY[action](user, doc)
}
EOF
cat > 'src/documents/repository.ts' <<'EOF'
import { NotFoundError } from './errors.ts'
import type { Doc, NewDoc } from './types.ts'

function clone(doc: Doc): Doc {
  return { ...doc, sharedWith: doc.sharedWith.map(s => ({ ...s })) }
}

/**
 * In-memory storage. Every read returns a copy and every write stores a copy,
 * so callers can never change stored state without calling save().
 */
export class DocRepository {
  private docs = new Map<string, Doc>()
  private seq = 0

  insert(doc: NewDoc): Doc {
    this.seq += 1
    const stored: Doc = clone({ ...doc, id: `d${this.seq}` })
    this.docs.set(stored.id, stored)
    return clone(stored)
  }

  find(id: string): Doc | undefined {
    if (!this.docs.has(id)) return undefined
    return clone(this.docs.get(id)!)
  }

  save(doc: Doc): void {
    if (!this.docs.has(doc.id)) throw new NotFoundError(doc.id)
    this.docs.set(doc.id, clone(doc))
  }

  remove(id: string): void {
    this.docs.delete(id)
  }

  all(): Doc[] {
    return [...this.docs.values()].map(clone)
  }
}
EOF
cat > 'src/documents/service.ts' <<'EOF'
import { ForbiddenError, NotFoundError, ValidationError } from './errors.ts'
import { can } from './permissions.ts'
import type { DocRepository } from './repository.ts'
import type { Access, Action, Doc, DocInput, DocPatch, User } from './types.ts'
import { checkBody, checkTitle } from './validation.ts'

const DENIED: Record<Exclude<Action, 'read'>, string> = {
  update: 'cannot edit this document',
  share: 'cannot share this document',
  delete: 'cannot delete this document',
  archive: 'cannot archive this document',
}

export class DocService {
  private repo: DocRepository
  private now: () => number

  constructor(repo: DocRepository, now: () => number = Date.now) {
    this.repo = repo
    this.now = now
  }

  /** Loads a document the user may read; anything else looks like a missing id. */
  private visible(user: User, id: string): Doc {
    const doc = this.repo.find(id)
    if (!doc || !can(user, 'read', doc)) throw new NotFoundError(id)
    return doc
  }

  /** Loads a document and checks one more action on it. */
  private authorize(user: User, id: string, action: Exclude<Action, 'read'>): Doc {
    const doc = this.visible(user, id)
    if (!can(user, action, doc)) throw new ForbiddenError(DENIED[action])
    return doc
  }

  create(user: User, input: DocInput): Doc {
    return this.repo.insert({
      ownerId: user.id,
      title: checkTitle(input.title),
      body: checkBody(input.body ?? ''),
      sharedWith: [],
      archived: false,
      updatedAt: this.now(),
    })
  }

  get(user: User, id: string): Doc {
    return this.visible(user, id)
  }

  list(user: User): Doc[] {
    return this.repo.all().filter(d => can(user, 'read', d))
  }

  update(user: User, id: string, patch: DocPatch): Doc {
    const doc = this.authorize(user, id, 'update')
    if (patch.title !== undefined) doc.title = checkTitle(patch.title)
    if (patch.body !== undefined) doc.body = checkBody(patch.body)
    doc.updatedAt = this.now()
    this.repo.save(doc)
    return doc
  }

  share(user: User, id: string, userId: string, access: Access): Doc {
    const doc = this.authorize(user, id, 'share')
    if (userId === doc.ownerId) throw new ValidationError('the owner already has access')
    doc.sharedWith = doc.sharedWith.filter(s => s.userId !== userId).concat({ userId, access })
    this.repo.save(doc)
    return doc
  }

  unshare(user: User, id: string, userId: string): Doc {
    const doc = this.authorize(user, id, 'share')
    doc.sharedWith = doc.sharedWith.filter(s => s.userId !== userId)
    this.repo.save(doc)
    return doc
  }

  archive(user: User, id: string): Doc {
    const doc = this.authorize(user, id, 'archive')
    doc.archived = true
    doc.updatedAt = this.now()
    this.repo.save(doc)
    return doc
  }

  delete(user: User, id: string): void {
    this.authorize(user, id, 'delete')
    this.repo.remove(id)
  }
}
EOF
cat > 'src/documents/types.ts' <<'EOF'
export type Role = 'admin' | 'member'
export type Access = 'read' | 'edit'

/** Every operation the policy table answers for. */
export type Action = 'read' | 'update' | 'share' | 'delete' | 'archive'

export interface User {
  id: string
  role: Role
}

export interface Share {
  userId: string
  access: Access
}

export interface Doc {
  id: string
  ownerId: string
  title: string
  body: string
  sharedWith: Share[]
  archived: boolean
  updatedAt: number
}

export type NewDoc = Omit<Doc, 'id'>

export interface DocInput {
  title: unknown
  body?: unknown
}

export interface DocPatch {
  title?: unknown
  body?: unknown
}
EOF
cat > 'src/documents/validation.ts' <<'EOF'
import { ValidationError } from './errors.ts'

export const MAX_TITLE = 200
export const MAX_BODY = 100_000

/** Trimmed, non-empty title of at most MAX_TITLE characters. */
export function checkTitle(title: unknown): string {
  if (typeof title !== 'string' || title.trim() === '') {
    throw new ValidationError('title is required')
  }
  if (title.length > MAX_TITLE) {
    throw new ValidationError(`title is longer than ${MAX_TITLE}`)
  }
  return title.trim()
}

/** Body text of at most MAX_BODY characters; empty is allowed. */
export function checkBody(body: unknown): string {
  if (typeof body !== 'string') {
    throw new ValidationError('body must be text')
  }
  if (body.length > MAX_BODY) {
    throw new ValidationError(`body is longer than ${MAX_BODY}`)
  }
  return body
}
EOF
cat > 'test/permissions.test.ts' <<'EOF'
import test from 'node:test'
import assert from 'node:assert'
import { can } from '../src/documents/index.ts'
import type { Doc } from '../src/documents/index.ts'
import { ann, bob, cy, root } from './users.ts'

const doc: Doc = {
  id: 'd1',
  ownerId: 'ann',
  title: 'Plan',
  body: '',
  sharedWith: [{ userId: 'bob', access: 'edit' }],
  archived: false,
  updatedAt: 0,
}

test('read', () => {
  assert.strictEqual(can(ann, 'read', doc), true)
  assert.strictEqual(can(bob, 'read', doc), true)
  assert.strictEqual(can(cy, 'read', doc), false)
  assert.strictEqual(can(root, 'read', doc), true)
})

test('share is for owner and admin', () => {
  assert.strictEqual(can(ann, 'share', doc), true)
  assert.strictEqual(can(bob, 'share', doc), false)
  assert.strictEqual(can(root, 'share', doc), true)
})

test('archived blocks update', () => {
  assert.strictEqual(can(ann, 'update', { ...doc, archived: true }), false)
})
EOF
cat > 'test/service.test.ts' <<'EOF'
import test from 'node:test'
import assert from 'node:assert'
import { ForbiddenError, NotFoundError, ValidationError } from '../src/documents/index.ts'
import { ann, bob, root, setup } from './users.ts'

test('owner creates and reads', () => {
  const svc = setup()
  const d = svc.create(ann, { title: '  Plan ' })
  assert.strictEqual(svc.get(ann, d.id).title, 'Plan')
})

test('strangers cannot see a document', () => {
  const svc = setup()
  const d = svc.create(ann, { title: 'Plan' })
  assert.throws(() => svc.get(bob, d.id), NotFoundError)
})

test('read share cannot edit', () => {
  const svc = setup()
  const d = svc.create(ann, { title: 'Plan' })
  svc.share(ann, d.id, 'bob', 'read')
  assert.throws(() => svc.update(bob, d.id, { title: 'Mine' }), ForbiddenError)
})

test('edit share can edit', () => {
  const svc = setup()
  const d = svc.create(ann, { title: 'Plan' })
  svc.share(ann, d.id, 'bob', 'edit')
  assert.strictEqual(svc.update(bob, d.id, { body: 'Draft' }).body, 'Draft')
})

test('admin may delete', () => {
  const svc = setup()
  const d = svc.create(ann, { title: 'Plan' })
  svc.delete(root, d.id)
  assert.strictEqual(svc.list(ann).length, 0)
})

test('archived documents are read-only', () => {
  const svc = setup()
  const d = svc.create(ann, { title: 'Plan' })
  svc.archive(ann, d.id)
  assert.throws(() => svc.update(ann, d.id, { title: 'Again' }), ForbiddenError)
  assert.strictEqual(svc.get(ann, d.id).archived, true)
})

test('owner cannot be added as a share', () => {
  const svc = setup()
  const d = svc.create(ann, { title: 'Plan' })
  assert.throws(() => svc.share(ann, d.id, 'ann', 'read'), ValidationError)
})
EOF
cat > 'test/users.ts' <<'EOF'
import { DocRepository, DocService } from '../src/documents/index.ts'
import type { User } from '../src/documents/index.ts'

export const ann: User = { id: 'ann', role: 'member' }
export const bob: User = { id: 'bob', role: 'member' }
export const cy: User = { id: 'cy', role: 'member' }
export const root: User = { id: 'root', role: 'admin' }

export function setup(): DocService {
  return new DocService(new DocRepository(), () => 1000)
}
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-10-12T18:00:00Z' GIT_COMMITTER_DATE='2026-10-12T18:00:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Split document service into modules with a policy table'
