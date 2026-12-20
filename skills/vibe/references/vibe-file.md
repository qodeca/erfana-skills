# The vibe file

Read by `erfana:vibe` when it creates, updates, or resumes a session. One folder per vibe branch: `.local/vibe/<folder>/`, where `<folder>` is the branch name with every `/` turned into `--` (so `feature/vibe-x` and `feature-vibe-x` stay apart). On load, check that the file's `Branch:` matches the current branch; if not, say so and stop. It holds `vibe.md`, the user's screenshots in `screenshots/`, and the end run's picture pairs in `screens/`. When a new session starts on a branch whose session has ended, move everything in the folder except earlier `archive-*` folders into `archive-<YYYYMMDD-HHMMSS>/` inside the folder first. It is the only memory the end run has, so write each entry so that a fresh session with no chat history can act on it.

## Layout

```markdown
Status: vibing | ending | ended
Branch: feature/vibe-account-screen
Base: 3f9c2a1
Started: 2026-12-19 16:18
Run recipe: docs/development.md#run-the-app-locally
Pull request: –

## Feedback
| ID | Screen | What the user asked (their words) | Files | Screenshot | State |
|---|---|---|---|---|---|
| FR-001 | Welcome | "both buttons must be the same size" | src/welcome-screen.tsx | screenshots/FR-001.png | done |
| FR-002 | Sign-in | "the email field must stay visible when the keyboard is open" | src/components/page.tsx | screenshots/FR-002.png | done |
| FR-003 | Account | "show first and last name" | – | – | replaced by FR-005 |

## Shortcuts
| ID | File | What was skipped or faked | Serves | State |
|---|---|---|---|---|
| S-01 | apps/mobile/src/components/link-row.tsx | no test for the new size prop | FR-001 | open |

## Decisions
- 2026-12-19 – first and last name are required; no way to use the app without them (FR-005). Source: asked "Are first and last name required?" – the user picked "Required".

## Open questions
- –

## End run
Fix round: 0 of 5 | CI round: 0 of 5 | Stops: 0
Recovery point: –
Up-front questions: –
Goal (stored <date>, mode: goal | fallback (<reason>)): –
| ID | Source | Gap | Files | State |
|---|---|---|---|---|

## Screens
| Item | Before | After | Same? |
|---|---|---|---|

## Blocks
- –
```

## What each part means

- **Status** – `vibing` from `start` until `end` begins; `ending` while the end run is open, including when it is waiting for the user or blocked; `ended` when the pull request is ready or the user closed the session.
- **Base** – the commit vibing started from. Shortcuts and feedback items belong to the work after it; the end run still reviews everything the pull request will hold.
- **Feedback** – each request is a requirement for the end run, with an `FR-NNN` ID so the requirement checker can trace it. **Approved** means State `done`, which is set only after the user has seen the result in the app and not asked to change it; its visible result stays. An `open` item is a requirement the end run must still build, and its visible form is a decision for the user. `State` is `open` (not yet seen, or seen and still changing), `done`, `dropped` (the user abandoned it), or `replaced by FR-NNN`; a replaced or dropped item is never a requirement.
- **Shortcuts** – every shortcut taken while vibing, logged when it was taken. `State` is `open`, `fixed` (with how), `declined by user`, or `not fixed` (with why); at the end the run copies each gap row's final state here.
- **Decisions** – one line each: `- <date> – <the decision, in the user's words where possible> (<item IDs>). Source: <asked "<question>" – the user picked "<answer>"> | <the user's message: "<quote>">`. Only this conversation writes it, after a question-tool answer or the user's own message. An entry without a source is not a decision. The end run never re-asks a decision listed here.
- **Open questions** – each question waiting for the user: the question, its options, the gap row it blocks (or the gap row a `trust` finding added), and the date asked. An answer moves it to Decisions.
- **End run** – two counters: the fix round (each round of fixes and checks) and the CI round (each push made in response to a failing pull-request check, whether or not it fixes it), each capped at 5 (one extra check round is allowed after a screen difference); the stop count (each time the unattended run had to ask the user), the up-front questions with their answers, the exact goal line with the date it was stored (a resume prints it again, rebuilt as end-run.md says when stale), the recovery-point ref, and one row per gap found: `Source` is `log`, `fresh review`, `requirement check`, `CI`, `screen compare`, `dropped item`, or the reviewer's name; `State` is `open`, or one of the closed states: `fixed`, `accepted` (a minor confirmed finding the run chose not to fix, with the reason – never a logged shortcut), `declined by user`, or `not fixed` with the reason – allowed only after fix round 5, after CI round 5, or with a matching entry under Blocks.
- **Screens** – one row per approved screen state: the before and after picture paths, and whether they match. A difference names its cause.
- **Blocks** – anything that stopped a part of the work, with what would unblock it.
