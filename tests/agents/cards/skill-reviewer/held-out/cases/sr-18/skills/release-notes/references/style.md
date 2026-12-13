# Release notes style

## Sections, in this order

1. **Breaking changes** - what stopped working, and the exact step the user takes to keep working.
2. **New** - features a user can try.
3. **Improved** - existing features that got faster, clearer, or easier.
4. **Fixed** - bugs a user could have met, described by the symptom, not the cause.
5. **Security** - fixes with an advisory ID when there is one.

Leave a section out when it is empty.

## Lines

- One line per change, starting with a verb in the past tense: "Fixed", "Added", "Removed".
- Name the feature as the user sees it in the interface, not the module or class.
- Link the pull request number at the end of the line: `(#412)`.
- Several commits that make one change become one line; one commit that makes two changes becomes two lines.

## Tone

Plain and specific. "Exports now include the time zone" is better than "Improved export handling".
