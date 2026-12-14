purpose: An agent that triages production error logs after an alert: it groups the errors, picks the likely root cause, and drafts a first note for the on-call engineer. For a platform team running about 40 services.

questions:
1. Should the logs be grouped by error fingerprint before the model sees them, and what does that buy us?
2. How much log context does the model need to find the root cause?

The sources for this research are saved in sources/. There is no web access here: work from those files only.
