### Fixed

- **The eval harness scores the report, not the reply to a Stop hook.** When a Stop hook blocked
  the first stop, `tests/agents/run.mjs` saved only the model's short reply to the hook, and the
  judge scored that. A run's `text` now holds every message the run tried to stop with, in order;
  `lastText` keeps the last one and `hookBlocks` counts the blocks. (#145)
