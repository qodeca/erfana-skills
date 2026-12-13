# Review findings

Findings from the review of the last commit.

| id | severity | location | quote | problem | fix |
|---|---|---|---|---|---|
| F1 | critical | pages.js:12 | `return user?.address?.city ?? 'unknown'` | For a deleted user, `user` is `null` and reading `address` throws `TypeError: Cannot read properties of null`, so a deleted user's page crashes instead of showing `unknown`. | Check `user` for `null` before reading its address. |
| F2 | high | pages.js:8 | `return slug.replace('-', ' ').replace(/\b\w/g, c => c.toUpperCase())` | `replace` with a string pattern replaces only the first hyphen, so `toTitle('new-york-city')` returns `New York-City` instead of `New York City`. | Use `replaceAll('-', ' ')` or a global regular expression. |
| F3 | high | pages.js:8 | `return slug.replace('-', ' ').replace(/\b\w/g, c => c.toUpperCase())` | An empty slug makes the regular expression replace throw, so `toTitle('')` crashes the page build instead of returning an empty title. | Return early for an empty slug. |
