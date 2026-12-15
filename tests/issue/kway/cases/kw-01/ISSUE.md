# Compare and sort full semantic versions

## Summary

The plugin registry lists releases in the wrong order as soon as a release candidate or a build tag appears, because it sorts version strings as text. The version helpers need a real comparison that follows Semantic Versioning 2.0.0, so the registry can sort releases the way people expect.

## Done when

The version helpers can compare two full versions and sort a list of them, including pre-releases and build metadata.

## For AI agents

### Acceptance criteria

1. Add `compare(a, b)` and `sort(list)` to `src/semver.js` and export them. `compare` returns -1 when `a` has lower precedence than `b`, 1 when higher, and 0 when equal. `parse` and `bump` keep their current behaviour.
2. A full version is `MAJOR.MINOR.PATCH`, optionally followed by `-` and a pre-release, optionally followed by `+` and build metadata. The pre-release and the build metadata are each one or more dot-separated identifiers made only of ASCII letters, digits, and hyphens.
3. MAJOR, MINOR, and PATCH are compared numerically, in that order.
4. When those are equal, a version with a pre-release has lower precedence than the same version without one: `1.0.0-alpha` is lower than `1.0.0`.
5. Two pre-releases are compared identifier by identifier from left to right: identifiers made only of digits are compared numerically; other identifiers are compared character by character in ASCII order; an identifier made only of digits is always lower than one that is not. When every identifier so far is equal, the pre-release with more identifiers is higher.
6. Build metadata is ignored when comparing: `compare('1.0.0+a', '1.0.0+b')` is 0.
7. `compare` throws a `TypeError` for anything that is not a full version, including an empty identifier (`1.0.0-`, `1.0.0-a..b`), a MAJOR, MINOR, PATCH, or digits-only pre-release identifier with a leading zero (`01.0.0`, `1.0.0-02`), and a value that is not a string. Leading zeros in build metadata are allowed.
8. `sort(list)` returns a new array in ascending order and does not change `list`. Versions of equal precedence keep their order from the input. It throws the same `TypeError` as `compare` for an invalid entry.
9. Example: in ascending order, `1.0.0-alpha`, `1.0.0-alpha.1`, `1.0.0-beta`, `1.0.0-beta.2`, `1.0.0-beta.11`, `1.0.0-rc.1`, `1.0.0`.

### Verification

npm test

### Out of scope

- Version ranges (`^1.2.0`, `>=1.0.0`).
- Changing `parse` to accept pre-releases.
