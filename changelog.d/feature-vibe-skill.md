### Added

- **New `/erfana:vibe` skill for vibe coding sessions.** `start` sets up a branch and the running app, and you shape a visible feature live while Claude builds it the fast way and logs every shortcut. `end` asks the decisions it can foresee, then works unattended: it fixes every quick and dirty part, adds missing states, runs built-in checkers for at most five rounds, compares approved screens before and after, and stops at one pull request with green checks. It never merges. User-invoked only.
- **New `vibe-gap-finder` agent.** Used by `erfana:vibe` to read a branch's changes without the session's notes and list every quick and dirty part and missing state, with file and line evidence. It runs read-only git only.
