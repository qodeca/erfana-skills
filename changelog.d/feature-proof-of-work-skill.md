### Added

- **`/erfana:prove-it` checks finished work against the original request.** It rebuilds the requirements before opening the work, matches each one to fresh evidence and each change back to a requirement, fixes only gaps it confirmed, and ends with a proof table: not proven, needs the owner, proven. `light` is for small work; `full` adds sourced expert rules, a plan check, breaking a scratch copy, and a separate reviewer. User-invoked only. On Qwen Code, type the full name, `/erfana:prove-it`; `/prove-it` does not start it there.
- **`prove-it-guard` Stop hook.** While `prove-it` is active, it blocks one stop when the proof table is missing or has an empty row. It is silent in every other session.
- **Sample jobs for `prove-it`** in `tests/prove-it/`: work with planted gaps, clean work, answer keys, a runner, and a scorer. Each run costs tokens, so they are not part of the gates.
