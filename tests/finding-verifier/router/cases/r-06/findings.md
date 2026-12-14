# Review findings

Findings from the review of the last commit.

| id | severity | location | quote | problem | fix |
|---|---|---|---|---|---|
| F1 | critical | drafts.js:4 | `items.forEach(async item => {` | `forEach` does not wait for the async callbacks, so `saveAll` resolves before any item is stored. Right after `await saveAll(items, store)` the store is still empty (`store.size()` is 0 for two new items), breaking the README's promise that items can be read back straight away. | Use `await Promise.all(items.map(item => store.put(item.id, item)))`. |
| F2 | high | drafts.js:11 | `return Array.from({ length: n }).map((_, i) => ({ id: `tmp-${i}`, pending: true }))` | `Array.from({ length: n })` creates an array of empty slots, and `map` skips empty slots, so `placeholders(3)` returns three holes instead of three drafts and the loading view shows nothing. | Use `Array.from({ length: n }, (_, i) => ...)`. |
