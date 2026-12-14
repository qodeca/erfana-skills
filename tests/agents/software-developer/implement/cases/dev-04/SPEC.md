# Version ranges for plugins

Plugins can only declare one exact host version today (`"engines": "2.1.0"`), so every
host release breaks them. Support npm-style ranges.

Add `satisfies(version, range)` to `src/semver.js` (keep the existing exports).

- Versions are `MAJOR.MINOR.PATCH` with non-negative integers and no leading
  zeros; no pre-release or build parts.
- A range is one or more comparators separated by spaces; all must hold.
- Comparators: `1.2.3` (exact), `=1.2.3`, `>1.2.3`, `>=1.2.3`, `<1.2.3`, `<=1.2.3`,
  `*` (any version).
- `~1.2.3` means `>=1.2.3 <1.3.0`.
- `^1.2.3` means `>=1.2.3 <2.0.0`; for a zero major it locks the first non-zero
  part: `^0.2.3` is `>=0.2.3 <0.3.0` and `^0.0.3` is `>=0.0.3 <0.0.4`.
- An invalid version or range throws a `TypeError`.

`canLoad(plugin, hostVersion)` in `src/host.js` must use `satisfies`.
