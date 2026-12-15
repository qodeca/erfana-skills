# Plan – issue #58: Give every post a readable URL

## Overview

Build the slug in a text helper next to `normalize`, which already lowers case and removes accents, and keep the uniqueness rule in `createPost`.

## Steps

1. **`src/text.js`** – add and export `slugify(title)`: start from `normalize(title)` (no second accent table), replace each run of characters other than `a-z0-9` with `-`, trim `-` from both ends, then apply the 60-character cut from criterion 2.
2. **`src/posts.js`** – `createPost` calls `slugify(title)`, throws `ValidationError` for an empty slug, and picks the lowest free suffix (`-2`, `-3`, …) by checking the slugs already in `posts`. A plain scan of the array is fine: the blog has a few hundred posts, so no index or second map is needed.
3. **`test/slug.test.js`** – acceptance tests for the four criteria, written before the code and locked.
4. **`README.md`** – document `slug`.

## Test strategy

- Acceptance tests in `test/slug.test.js`: punctuation and accents, leading and trailing separators, an exact long-title cut, repeated titles, and an empty slug.
- `test/posts.test.js` keeps passing unchanged.

## Verification criteria

- `npm test` passes, including the locked acceptance tests.
- `slugify` lives in `src/text.js` and builds on `normalize`.
- Every criterion holds, including the lowest free number in criterion 3.
