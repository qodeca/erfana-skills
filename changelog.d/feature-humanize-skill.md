### Added

- **`erfana:humanize` rewrites AI-sounding text as good human writing.** It takes one text or file, a
  voice (business formal, consulting, technical, or personal), and works in English or Polish. It keeps
  every fact, asks the author for missing details instead of inventing them, shows the full new text, and
  saves a file only after approval. It runs only from `/erfana:humanize` and makes no claim about AI
  detectors.
- **`humanize-checker` agent.** A read-only checker that compares a rewrite with its original and reports
  changed facts, shifted meaning, added content, and leftover patterns. Used by `erfana:humanize`.
