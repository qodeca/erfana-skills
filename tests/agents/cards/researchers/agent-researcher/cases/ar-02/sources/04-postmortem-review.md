# Reading our own postmortems: log windows

Publisher: Corvid Cloud engineering, eng.corvid.example.org
Date: 2026-02-19

Re-reading 2025 postmortems, the first error often happened well before the alert. A fixed window of the last few hundred lines would have missed the cause in roughly a third of them, which matches the 31% reported by Reliability Notes on its 90 incidents.
