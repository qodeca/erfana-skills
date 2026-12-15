### Changed

- **The user docs are written for readers who do not code.** `README.md`, `docs/tutorial.md`,
  `docs/how-to.md` and `docs/explanation.md` now explain technical words at first use and split long
  sentences: the share of sentences over 25 words fell from 17–27% to 3–8% on the guides. The
  tutorial says you only copy its commands, and `docs/hosts.md` moved to the maintainer list.

### Fixed

- **`docs/explanation.md` gave wrong counts and an old hook claim.** It said 7 safety hooks in one
  table and named 22 of the 23 skills, and it said the compaction reminder has no effect, which has
  not been true since v10.8.0.
- **Gate 15 now reads count tables.** A table row such as `| Safety hooks | … | 8 |` is checked
  against the filesystem, so a wrong count there fails the gate.
