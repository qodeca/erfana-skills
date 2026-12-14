### Changed

- **`bug-investigator` tests its hypotheses instead of only reading.** It gains a shell limited by
  its prompt to scoped test runs, running the program with given inputs, `git log -S/-G`, `blame`,
  `show`, `diff`, and `bisect` inside a worktree the caller made – no file changes and no installs.
  Each hypothesis now carries its discriminating experiment and a status: reproduced, not
  reproduced, or static only. Because it can run commands, `/erfana:lens-review` no longer uses it
  as a lens executor; error-handling lenses go to `solution-reviewer`.
