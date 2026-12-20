### Fixed

- **Qwen Code no longer hangs at start because of erfana's test files.** v10.10.0 shipped its
  `tests/` folder (11,356 files) in the release archive that Qwen Code installs, and Qwen Code 0.30.8
  stopped at "Initializing..." while it opened them. `.gitattributes` now marks `tests/` and the other
  development-only files `export-ignore`, so the archive holds about 450 files, and
  `scripts/qwen-smoke.sh` fails when the payload grows past 1,000 files. Until you update, run
  `mv ~/.qwen/extensions/erfana/tests ~/.qwen/extensions-aside/` to start Qwen Code again.
