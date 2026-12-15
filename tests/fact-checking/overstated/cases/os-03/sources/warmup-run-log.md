# Run log: curriculum warm-up ablation (3B, 60B tokens)

Date: 2026-09-22. Author: reasoning workstream.

| Condition | Seed | Brightwater-Math accuracy (%) |
|---|---|---|
| No warm-up | 17 | 38.0 |
| Curriculum warm-up (first 2B tokens) | 17 | 44.5 |

Notes:
- Each condition was trained once, with a single seed (17). There was no budget for repeated seeds this cycle.
- In earlier 3B runs, Brightwater-Math accuracy varied by up to 7 points between seeds of the same configuration.
