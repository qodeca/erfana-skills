### Fixed

- **The compaction reminder now reaches the model.** `post-compact-reminder` runs as a
  `SessionStart` hook with the `compact` matcher, whose output both Claude Code and Qwen Code add to
  the context; as a `PostCompact` hook its output went to a debug log on one host and nowhere on the
  other. While an untracked `.local/autopilot.md` is active it prints only the file's path and one
  fixed line asking the model to re-read its Authorized by the owner and Run rules sections – never
  the file's text. The Claude-only time-tool line and the generic delegation nudge are gone.
