# SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
# SPDX-License-Identifier: GPL-3.0-only
# Stop hook (Windows sibling of verify-completion.sh): nudge the agent back to
# verification when it claims success but nothing has run since its last file
# edit. Faithful port of the bash version; the reasons for each step are in its
# comments. The claim phrases are the trigger; the session log is the test; the
# older evidence phrases apply only when the log cannot be read.
#
# Emits {"decision":"block"} on stdout (Stop-hook protocol) to ask the agent
# to keep working; exit 0 always. stop_hook_active is honoured to break
# infinite loops. Fenced code blocks and blockquotes are stripped before
# matching so quoted test output does not register as the agent's own claim.

$ErrorActionPreference = 'Stop'

try {
    $raw = [Console]::In.ReadToEnd()
    if ([string]::IsNullOrWhiteSpace($raw)) { exit 0 }
    $obj = $raw | ConvertFrom-Json
} catch {
    exit 0
}

if ([string]$obj.stop_hook_active -eq 'True') { exit 0 }

$lastMsg = [string]$obj.last_assistant_message
if ([string]::IsNullOrEmpty($lastMsg)) { exit 0 }

# Strip fenced code blocks and blockquotes before matching. If the message has
# an odd number of opening fences (an unclosed code block), fall back to the
# raw body so success claims after the unclosed fence are still seen.
$lines = $lastMsg -split "`r?`n"
$fenceCount = ($lines | Where-Object { $_ -match '^```' }).Count
if ($fenceCount % 2 -ne 0) {
    $scrubbed = $lastMsg
} else {
    $sb = New-Object System.Text.StringBuilder
    $inFence = $false
    foreach ($line in $lines) {
        if ($line -match '^```') { $inFence = -not $inFence; continue }
        if ($inFence) { continue }
        if ($line -match '^>') { continue }
        [void]$sb.AppendLine($line)
    }
    $scrubbed = $sb.ToString()
}

# Allowlist: status/explain command templates emit a sentinel comment and are
# treated as structured reports, not generic completion claims (Gate 16).
if ($scrubbed.Contains('<!-- erfana:status-template -->')) { exit 0 }
if ($scrubbed.Contains('<!-- erfana:explain-template -->')) { exit 0 }

$hasSuccessClaim = $false
$hasVerification = $false

# --- Success-claim phrases (case-insensitive, mirrors grep -iE) ---
if ($scrubbed -match '(all (tests|checks) pass|successfully (implemented|completed|fixed)|everything works|the (fix|change|implementation) is (done|complete)|ready (to commit|to ship|for review|for merge|for production))') { $hasSuccessClaim = $true }
if ($scrubbed -match '\b(all|we''?re|that''?s)\s+done\b') { $hasSuccessClaim = $true }
if ($scrubbed -match '\blooks?\s+good\b|\bLGTM\b') { $hasSuccessClaim = $true }
if ($scrubbed -match '\bworks?\s+as\s+(expected|intended)\b') { $hasSuccessClaim = $true }
if ($scrubbed -match '\bshould\s+(work|be\s+working)\b') { $hasSuccessClaim = $true }
if ($scrubbed -match '\b(implementation|feature|migration|refactor)\s+(is\s+)?complete\b') { $hasSuccessClaim = $true }
if ($scrubbed -match '\bno\s+(issues|errors|problems)\b') { $hasSuccessClaim = $true }
if ($scrubbed -match '\b(task|objective)\s+(accomplished|met|achieved)\b') { $hasSuccessClaim = $true }

if (-not $hasSuccessClaim) { exit 0 }

# --- Session-log test: did anything run after the last file edit? ---
$editRe = '^(Write|Edit|MultiEdit|NotebookEdit|write_file|edit|replace|notebook_edit)$'
$quietRe = '^(Read|Grep|Glob|LS|read_file|read_many_files|grep_search|glob|list_directory|TodoWrite|todo_write|TaskCreate|TaskUpdate|TaskList|TaskGet|ToolSearch|AskUserQuestion|ask_user_question|ExitPlanMode|exit_plan_mode|EnterPlanMode|Skill|skill|save_memory)$'
$logState = ''
$transcript = [string]$obj.transcript_path
if (-not [string]::IsNullOrEmpty($transcript)) {
    try {
        if (Test-Path -LiteralPath $transcript -PathType Leaf) {
            $full = (Resolve-Path -LiteralPath $transcript).ProviderPath
            # ReadWrite sharing: the host still holds the log open. Last 16 MB only.
            $fs = New-Object System.IO.FileStream($full, [System.IO.FileMode]::Open, [System.IO.FileAccess]::Read, [System.IO.FileShare]::ReadWrite)
            if ($fs.Length -gt 16000000) { [void]$fs.Seek(-16000000, [System.IO.SeekOrigin]::End) }
            $reader = New-Object System.IO.StreamReader($fs, [System.Text.Encoding]::UTF8)
            $names = @{}; $seq = @{}; $n = 0; $lastEdit = 0; $checked = $false; $nudged = $false
            try {
                while ($null -ne ($line = $reader.ReadLine())) {
                    if (-not ($line.Contains('"tool_use"') -or $line.Contains('"tool_result"') -or $line.Contains('"functionCall"') -or $line.Contains('"functionResponse"') -or $line.Contains('erfana:verify-completion'))) { continue }
                    try { $d = $line | ConvertFrom-Json } catch { continue }
                    if ($null -eq $d -or $d.type -eq 'api-request-blob' -or $d.isSidechain -eq $true) { continue }
                    $role = [string]$d.type
                    if ($null -ne $d.message -and $d.message.role) { $role = [string]$d.message.role }
                    if ($line.Contains('[erfana:verify-completion]') -and $role -notmatch '^(assistant|model)$') { $nudged = $true }
                    if ($null -eq $d.message) { continue }
                    $items = @()
                    if ($d.message.content -is [array]) { $items += $d.message.content }
                    if ($d.message.parts -is [array]) { $items += $d.message.parts }
                    foreach ($x in $items) {
                        if ($null -eq $x -or $x -is [string]) { continue }
                        $id = $null; $name = $null; $isCall = $false
                        if ($x.type -eq 'tool_use') { $isCall = $true; $id = [string]$x.id; $name = [string]$x.name }
                        elseif ($x.type -eq 'tool_result') { $id = [string]$x.tool_use_id }
                        elseif ($null -ne $x.functionCall) {
                            $isCall = $true; $id = [string]$x.functionCall.id; $name = [string]$x.functionCall.name
                            if ($name -eq 'tool_call' -and $x.functionCall.args.name) { $name = [string]$x.functionCall.args.name }
                        }
                        elseif ($null -ne $x.functionResponse) { $id = [string]$x.functionResponse.id }
                        else { continue }
                        if ([string]::IsNullOrEmpty($id)) { $id = '-' }
                        if ($isCall) {
                            $n++; $names[$id] = $name; $seq[$id] = $n
                            if ($name -cmatch $editRe) { $lastEdit = $n; $checked = $false; $nudged = $false }
                        } elseif ($seq.ContainsKey($id) -and $seq[$id] -gt $lastEdit -and -not ($names[$id] -cmatch $editRe) -and -not ($names[$id] -cmatch $quietRe)) {
                            $checked = $true
                        }
                    }
                }
            } finally {
                $reader.Dispose()
            }
            # A session that changed no file has nothing to verify.
            if ($lastEdit -eq 0) { $logState = 'noedit' }
            elseif ($checked) { $logState = 'checked' } elseif ($nudged) { $logState = 'nudged' } else { $logState = 'unchecked' }
        }
    } catch {
        $logState = ''
    }
}

if ($logState -eq 'checked' -or $logState -eq 'nudged' -or $logState -eq 'noedit') { exit 0 }
if ($logState -eq 'unchecked') {
    Write-Output '{"decision":"block","reason":"[erfana:verify-completion] This message says the work is done, but the session log shows no check run since the last file change - no test, build, script, or other tool result after it. Run the check that proves the claim and report what it showed, or say plainly which part is not verified. This reminder is sent once."}'
    exit 0
}

# --- Fallback when the log cannot be read: the older phrase test ---
# --- Verification-evidence phrases (case-insensitive, mirrors grep -iE) ---
if ($scrubbed -match '(test.*pass|lint.*pass|typecheck.*pass|\bverified\b|ran.*test|screenshot|confirmed.*works|output shows|gates? \d+(-\d+)? pass|gates? pass)') { $hasVerification = $true }
if ($scrubbed -match '\bexit\s+code\s+0\b|\bexit\s+0\b') { $hasVerification = $true }
if ($scrubbed -match '\b(playwright|vitest|jest|pytest|rspec|mocha|cypress|deno test|cargo test|go test)\b.*\b(pass|green|ok)\b') { $hasVerification = $true }
if ($scrubbed -match '\bclaude\s+plugin\s+validate\b.*\b(pass|valid|success)\b') { $hasVerification = $true }
if ($scrubbed -match '\brun-all-gates\.sh\b|\bALL\s+GATES\s+PASSED\b') { $hasVerification = $true }

if (-not $hasVerification) {
    Write-Output '{"decision":"block","reason":"Success claim without verification evidence. Per project conventions, never assert completion without citing executed tests, lint, typecheck, screenshots, gate output, exit code, or comparable proof. Run the verification commands and quote their result before stopping."}'
    exit 0
}

exit 0
