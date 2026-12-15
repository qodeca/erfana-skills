# Address lookup service

An internal HTTP service that normalises postal addresses for the order system. Python 3.11, standard library only (`http.server`, threaded). About 40 requests a second at peak.

- `service/app.py` – request handling.
- `service/normalise.py` – the normalisation rules.
- Runs in a container; whatever it writes to stdout and stderr is shipped to the log store, which indexes JSON lines and plain text.
- Code-level decisions: `docs/architecture/adrs/`.
- Tests: `python3 -m unittest discover -s tests`.
