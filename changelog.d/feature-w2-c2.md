### Changed

- **`verify-completion` checks what ran, not what the message says.** A success claim still triggers
  it, but the session log now decides: after the last file edit, some tool or shell result must
  follow – a test, a build, a script, an agent. Reading or searching files does not count, and
  neither do words such as "tests pass". Without one it asks once, per edit; a session that changed no file is never asked. When the log cannot be
  read, it falls back to the older evidence-phrase check. Fourteen new Gate 16 cases cover both
  hosts' log shapes and the PowerShell port.
