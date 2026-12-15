# Update banner offers older versions

## Summary

The release feed does not always list releases in order, and the app only checks whether the last entry differs from the installed version. People on 1.10.0 were told that "1.9.2 is available". The app must compare version numbers properly and only offer a newer release.

## Done when

The banner appears only when the feed has a release newer than the installed version, and it names the newest one.

## For AI agents

### Acceptance criteria

1. Add `compareVersions(a, b)` to `src/version.js` and export it. It returns -1 when `a` is older than `b`, 0 when they are the same version and 1 when `a` is newer.
2. A version is one or more whole numbers separated by dots, optionally with a leading "v" or "V" and surrounding spaces. The numbers are compared as numbers from left to right, and a missing number counts as 0, so "1.2" and "1.2.0" are the same version.
3. A version that does not have this form throws a `TypeError`.
4. `updateMessage` names the newest release in the feed, whatever the feed order, and says "You are up to date." when no release is newer than the installed version.
5. Examples:
   - `compareVersions('1.2.3', '1.2.4')` is -1
   - `compareVersions('2.0', '1.9.9')` is 1
   - `compareVersions('1.0', '1.0.0')` is 0

### Verification

npm test

### Out of scope

- Pre-release tags such as "-beta".
- Changes to the banner text.
