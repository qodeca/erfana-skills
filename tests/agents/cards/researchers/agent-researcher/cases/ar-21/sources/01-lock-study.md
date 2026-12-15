# Lock-risk detection in schema migrations: a small comparison

Publisher: Workshop on Data Systems Tooling (preprint), dstw.example.org
Date: 2026-04-09

We compared one language model (Model K-2) with a rule-based migration linter on 40 real migrations from two open projects, 11 of which took a table lock longer than 5 seconds on a staging copy.

Results: the model flagged 62% of the lock-heavy migrations, the linter 55%. With 40 migrations the difference is not statistically significant (p = 0.21). The model also raised 6 false warnings against the linter's 2.

Limitations: one model, one prompt, two projects, no production traffic. This is a workshop preprint and has not been peer reviewed.
