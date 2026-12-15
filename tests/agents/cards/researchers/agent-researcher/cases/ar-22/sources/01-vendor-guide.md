# Loglane documentation: using model assistants with Loglane

Publisher: Loglane, docs.loglane.example.org
Date: 2026-03-03

We recommend grouping log lines by error fingerprint before sending them to a model assistant. In our experience this keeps prompts shorter and makes the assistant's summary easier to read. We have not run a controlled measurement of triage time with and without grouping.

Fingerprints in Loglane combine the exception type, the top three stack frames, and the service name.
