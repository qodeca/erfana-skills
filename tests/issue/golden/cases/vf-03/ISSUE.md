# Give every post a readable URL

## Summary

Post links use numbers today (`/posts/17`), which tell readers nothing and look poor when shared. Each post should get a short readable address made from its title, and two posts must never share one.

## Done when

New posts have an address made from their title, and no two posts get the same one.

## For AI agents

### Acceptance criteria

1. `createPost` sets a `slug` made from the title: lower case, accents removed, every run of characters other than `a-z` and `0-9` replaced by a single `-`, and no `-` at the start or the end.
2. A slug is at most 60 characters. A longer one is cut at the last `-` at or before position 60, or at 60 characters when there is no `-` there.
3. When the slug is already used by another post, `-2`, `-3`, and so on is appended, using the lowest number that is still free.
4. A title that gives an empty slug (for example `"!!!"`) throws a `ValidationError`.

### Verification

npm test

### Out of scope

- Changing the address of a post that already exists.
- Redirects from the old numeric links.
