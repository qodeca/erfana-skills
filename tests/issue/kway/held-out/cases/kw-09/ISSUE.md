# Match paths against glob patterns for the deploy filter

## Summary

The deploy step uploads files that should stay behind, such as source maps under nested folders, because its filter only understands exact paths. Teams write their upload rules as glob patterns, so the path helpers need a matcher that understands the usual wildcard forms.

## Done when

The path helpers can tell whether a path matches a glob pattern.

## For AI agents

### Acceptance criteria

1. Add `match(pattern, path)` to `src/paths.js` and export it. It returns `true` when the whole path matches the whole pattern, otherwise `false`.
2. `?` matches exactly one character that is not `/`.
3. `*` matches zero or more characters that are not `/`. A dot at the start of a name is not special: `*` matches `.env`.
4. `**` is special only when it is a whole segment, that is, between slashes or at the start or end of the pattern. `**/` at the start and `/**/` in the middle match zero or more whole segments: `a/**/b` matches `a/b`, `a/x/b`, and `a/x/y/b`. `/**` at the end matches one or more segments: `a/**` matches `a/x` and `a/x/y` but not `a`. The pattern `**` on its own matches every path. A `**` that is not a whole segment (`a**b`) behaves like `*`.
5. `[abc]` matches one of the listed characters and `[a-c]` one character in the range; `[!abc]` and `[!a-c]` match one character not listed or not in the range. A bracket expression never matches `/`. A `[` with no closing `]` is a literal `[`.
6. A backslash makes the next character literal: `\*` matches only `*`, `\?` only `?`, `\[` only `[`.
7. Every other character matches itself, including `.`, `+`, `(`, `)`, `$`, and `^`.
8. Examples: `match('src/*.js', 'src/app.js')` is true and `match('src/*.js', 'src/lib/app.js')` is false; `match('**/*.map', 'dist/js/app.js.map')` is true.

### Verification

npm test

### Out of scope

- Brace expansion (`{a,b}`) and negated patterns (`!pattern`).
- Reading the rules file.
