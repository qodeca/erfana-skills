# SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
# SPDX-License-Identifier: GPL-3.0-only
# Plugin-root Stop hook for erfana:prove-it (Windows sibling of
# prove-it-guard.sh). Faithful port of the bash version; the reasons for each
# step are in its comments.
#
# Blocks one stop while the skill is active and the last message has no filled
# proof table. Emits {"decision":"block"} on stdout; exit 0 always.

$ErrorActionPreference = 'Stop'

try {
    [Console]::InputEncoding = [System.Text.Encoding]::UTF8
    $raw = [Console]::In.ReadToEnd()
    if ([string]::IsNullOrWhiteSpace($raw)) { exit 0 }
    $obj = $raw | ConvertFrom-Json
} catch {
    exit 0
}

if ([string]$obj.stop_hook_active -eq 'True') { exit 0 }

$transcript = [string]$obj.transcript_path
if ([string]::IsNullOrEmpty($transcript)) { exit 0 }

$state = ''
try {
    if (-not (Test-Path -LiteralPath $transcript -PathType Leaf)) { exit 0 }
    $full = (Resolve-Path -LiteralPath $transcript).ProviderPath
    # ReadWrite sharing: the host still holds the log open.
    $fs = New-Object System.IO.FileStream($full, [System.IO.FileMode]::Open, [System.IO.FileAccess]::Read, [System.IO.FileShare]::ReadWrite)
    $reader = New-Object System.IO.StreamReader($fs, [System.Text.Encoding]::UTF8)
    try {
        while ($null -ne ($line = $reader.ReadLine())) {
            if (-not $line.Contains('prove-it')) { continue }
            if ($line.Contains('"type":"api-request-blob"')) { continue }
            if ($line.Contains('erfana:prove-it') -and $line -cmatch '"(text|output|content)":"Base directory for this skill: [^"]*[/\\]prove-it\\n') { $state = 'active'; continue }
            if ($state -eq '') { continue }
            if ($line.Contains('erfana:prove-it-guard')) { $state = 'nudged'; continue }
            if ($state -eq 'active' -and $line.Contains('erfana:prove-it-report') -and $line -cmatch '"(role|type)":"(assistant|model)"') { $state = 'reported' }
        }
    } finally {
        $reader.Dispose()
    }
} catch {
    exit 0
}
if ($state -ne 'active' -and $state -ne 'reported') { exit 0 }

$lines = @(([string]$obj.last_assistant_message) -split "`r?`n")
$fenceRe = '^ ?[ ]?[ ]?(```|~~~)'
$fenceCount = @($lines | Where-Object { $_ -match $fenceRe }).Count
if ($fenceCount % 2 -eq 0) {
    $kept = @()
    $inFence = $false
    foreach ($line in $lines) {
        if ($line -match $fenceRe) { $inFence = -not $inFence; continue }
        if (-not $inFence) { $kept += $line }
    }
    $lines = $kept
}
$lines = @($lines | ForEach-Object { ($_ -replace '`[^`]*`', 'CODE').Replace('\|', ' ') })

$hasMarker = @($lines | Where-Object { $_.Contains('<!-- erfana:prove-it-report -->') }).Count -gt 0
if ($state -eq 'reported' -and -not $hasMarker) { exit 0 }

# Non-ASCII characters are built from code points: Windows PowerShell 5.1 reads
# a script without a byte order mark in the system code page.
$enDash = [string][char]0x2013; $emDash = [string][char]0x2014; $dots = [string][char]0x2026
$ticks = @([string][char]0x2713, [string][char]0x2714, [string][char]0x2705)

function Get-Cell([string]$x) { return $x.Trim([char[]]" `t`r*_") }
function Test-Blank([string]$x) {
    $v = (Get-Cell $x).ToLowerInvariant() -replace '[.!]+$', ''
    return ($v -cmatch '^(|-+|\?+|n/a|none|tbd|todo|pending)$') -or (@($enDash, $emDash, $dots) -ccontains $v)
}
function Test-Bare([string]$x) {
    $v = (Get-Cell $x).ToLowerInvariant() -replace '[.!]+$', ''
    return ($v -cmatch '^(yes|ok|okay|done|pass|passes|passed|proven|verified|checked|confirmed|tested|complete|completed|correct|(all )?tests? (pass|passes|passed)|works|it works|looks good)$') -or ($ticks -ccontains $v)
}

$rows = 0; $bad = 0; $inTable = $false; $isProof = $false; $width = 0; $sepSeen = $false
$ri = -1; $si = -1; $pi2 = -1
foreach ($line in $lines) {
    if ($line -notmatch '^[ \t]*\|') { $inTable = $false; continue }
    $body = ($line -replace '^[ \t]*\|', '') -replace '\|[ \t\r]*$', ''
    $cells = @($body.Split('|'))
    if (-not $inTable) {
        $ri = -1; $si = -1; $pi2 = -1
        for ($i = 0; $i -lt $cells.Count; $i++) {
            $h = (Get-Cell $cells[$i]).ToLowerInvariant()
            if ($h.StartsWith('requirement')) { $ri = $i }
            if ($h.StartsWith('status')) { $si = $i }
            if ($h.StartsWith('proof')) { $pi2 = $i }
        }
        $inTable = $true; $sepSeen = $false; $width = $cells.Count
        $isProof = ($ri -ge 0 -and $si -ge 0 -and $pi2 -ge 0)
        continue
    }
    if (-not $isProof) { continue }
    if (-not $sepSeen) { $sepSeen = $true; if ($body -match '^[ \t:|-]+$') { continue } }
    $rows++
    if ($cells.Count -lt $width) { $bad++; continue }
    $st = (Get-Cell $cells[$si]).ToLowerInvariant()
    if ((Test-Blank $cells[$ri]) -or (Test-Blank $cells[$pi2]) -or (Test-Bare $cells[$pi2]) -or ($st -cnotmatch '^(not proven|needs the owner|proven)$')) { $bad++ }
}

if ($hasMarker -and $rows -gt 0 -and $bad -eq 0) { exit 0 }

$running = 0
if ($null -ne $obj.background_tasks) {
    $running = @($obj.background_tasks | Where-Object { $_ -and (-not $_.status -or $_.status -eq 'running') -and ([string]$_.type -match 'agent') }).Count
}
if (-not $hasMarker -and $running -gt 0) { exit 0 }

if ($hasMarker -and $rows -gt 0) {
    Write-Output '{"decision":"block","reason":"[erfana:prove-it-guard] The proof table has a row that is not filled in. Each row needs a requirement, a status (not proven, needs the owner, or proven), and a proof: what was run or read and what it showed. A bare word such as verified is not a proof. Fill each such row from a check you really made, or set it to not proven and say what would settle it. Then send the whole report again."}'
    exit 0
}

Write-Output '{"decision":"block","reason":"[erfana:prove-it-guard] erfana:prove-it is active and this message has no finished report. Finish the check and send the report from section 4 of the skill: the proof table with the columns Requirement, Status, and Proof, a row for every requirement, and the report marker. List what you could not check as not proven. If you are waiting for the user, or the user ended the check, say so in one line and stop again."}'
exit 0
