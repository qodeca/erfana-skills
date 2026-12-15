# SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
# SPDX-License-Identifier: GPL-3.0-only
# SessionStart hook, matcher `compact` (Windows sibling of
# post-compact-reminder.sh): re-inject load-bearing facts after the context
# window has been compacted. The reasons for each step are in the .sh comments.

$ErrorActionPreference = 'Continue'

# Collect dynamic state (best-effort; failures are silent).
$branch = (& git rev-parse --abbrev-ref HEAD 2>$null)
if ([string]::IsNullOrWhiteSpace($branch)) { $branch = '(not a git repo)' }
$gitStatus = ((& git status -sb 2>$null) | Select-Object -First 3) -join "`n"

$out = @"
CRITICAL REMINDERS AFTER CONTEXT COMPACTION:

1. Honesty discipline: "I don't know" and "I need to verify this" are valid.
   Never claim code works without executing tests or verification commands.
   Wrong is worse than blank.
2. Verification before completion: tests, lint, typecheck, screenshots, gate
   output, or exit codes must be cited before declaring a task done.
3. Verify recall: if memory or the compaction summary says a file or function
   exists, open it or search for it before relying on it.

CURRENT GIT STATE:
- Branch: $branch
"@

if (-not [string]::IsNullOrWhiteSpace($gitStatus)) {
    $out += "`n- Status:`n$gitStatus"
}

# Path and one fixed line only, never the file's text, and only for an
# untracked state file.
$autopilot = '.local/autopilot.md'
if ((Test-Path -LiteralPath $autopilot) -and ((Get-Content -LiteralPath $autopilot -TotalCount 1) -match '^Status: active')) {
    & git ls-files --error-unmatch $autopilot 2>$null | Out-Null
    if ($LASTEXITCODE -ne 0) {
        $out += "`n`nAUTOPILOT RUN ACTIVE: .local/autopilot.md`nBefore the next action, re-read its Authorized by the owner and Run rules sections, then continue the run (erfana:autopilot resume)."
    }
}

Write-Output $out
