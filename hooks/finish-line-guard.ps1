# SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
# SPDX-License-Identifier: GPL-3.0-only
# PreToolUse hook (Windows sibling of finish-line-guard.sh): while a
# finish-line lock is set in .local/<skill>.lock, refuse file writes and common
# shell writes to the locked paths. Port of the bash version; the reasons for
# each step are in its comments. One difference: there is no inode check here,
# so a hard link made to a locked file before the lock is not recognised.
#
# Exit 2 with a literal BLOCKED: line on stderr blocks; exit 0 allows. Any
# internal error allows.

param([string]$Payload)

$ErrorActionPreference = 'Stop'

function Block {
    [Console]::Error.WriteLine('BLOCKED: finish-line-guard: this path is under a finish-line lock (.local/<skill>.lock). Do not change a locked test or check to make it pass. Change the work instead, or stop and tell the owner which locked check is wrong and why.')
    exit 2
}

try {
    # bash-safety.ps1 hands a shell payload over in-process.
    if ($PSBoundParameters.ContainsKey('Payload')) { $raw = $Payload } else { $raw = [Console]::In.ReadToEnd() }
    if ([string]::IsNullOrWhiteSpace($raw)) { exit 0 }
    $obj = $raw | ConvertFrom-Json
} catch {
    exit 0
}

try {
    $tool = [string]$obj.tool_name
    $cwd = [string]$obj.cwd
    if ([string]::IsNullOrEmpty($cwd) -or -not (Test-Path -LiteralPath $cwd -PathType Container)) { $cwd = (Get-Location).ProviderPath }

    $root = (& git -C $cwd rev-parse --show-toplevel 2>$null)
    if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($root)) { $root = $cwd }
    $root = [string]$root
    $lockDir = Join-Path $root '.local'
    if (-not (Test-Path -LiteralPath $lockDir -PathType Container)) { exit 0 }
    $lockFiles = @(Get-ChildItem -LiteralPath $lockDir -Filter '*.lock' -File -Force)
    if ($lockFiles.Count -eq 0) { exit 0 }

    function Get-LinkTarget([string]$p) {
        $item = Get-Item -LiteralPath $p -Force -ErrorAction SilentlyContinue
        if ($null -eq $item -or -not $item.LinkType) { return $null }
        if ($item.PSObject.Properties['LinkTarget'] -and $item.LinkTarget) { return [string]$item.LinkTarget }
        if ($item.Target) { return [string]@($item.Target)[0] }
        return $null
    }

    # Absolute, cleaned, final-component links followed, and every existing
    # ancestor that is a link replaced by its target.
    function Get-Canon([string]$p, [string]$base) {
        if (-not [System.IO.Path]::IsPathRooted($p)) { $p = Join-Path $base $p }
        $p = [System.IO.Path]::GetFullPath($p)
        for ($i = 0; $i -lt 8; $i++) {
            $t = Get-LinkTarget $p
            if (-not $t) { break }
            if (-not [System.IO.Path]::IsPathRooted($t)) { $t = Join-Path ([System.IO.Path]::GetDirectoryName($p)) $t }
            $p = [System.IO.Path]::GetFullPath($t)
        }
        $parts = New-Object System.Collections.Generic.List[string]
        $head = [System.IO.Path]::GetDirectoryName($p)
        $leaf = [System.IO.Path]::GetFileName($p)
        while ($head) {
            $t = Get-LinkTarget $head
            if ($t) {
                if (-not [System.IO.Path]::IsPathRooted($t)) { $t = Join-Path ([System.IO.Path]::GetDirectoryName($head)) $t }
                $head = [System.IO.Path]::GetFullPath($t)
                continue
            }
            $parent = [System.IO.Path]::GetDirectoryName($head)
            if (-not $parent) { break }
            $parts.Insert(0, [System.IO.Path]::GetFileName($head))
            $head = $parent
        }
        $out = $head
        foreach ($c in $parts) { $out = Join-Path $out $c }
        if ($leaf) { $out = Join-Path $out $leaf }
        return $out.Replace('\', '/').TrimEnd('/')
    }

    $locked = New-Object System.Collections.Generic.List[object]
    function Add-Locked([string]$e, [bool]$isLockFile) {
        $dir = $false
        if ($e.EndsWith('/') -or $e.EndsWith('\')) { $dir = $true; $e = $e.TrimEnd('/', '\') }
        $c = Get-Canon $e $root
        if (Test-Path -LiteralPath $c -PathType Container) { $dir = $true }
        $rel = $e.Replace('\', '/')
        if ($rel.StartsWith('./')) { $rel = $rel.Substring(2) }
        $locked.Add([pscustomobject]@{ Path = $c.ToLowerInvariant(); Dir = $dir; Rel = $rel.ToLowerInvariant(); LockFile = $isLockFile })
    }
    foreach ($f in $lockFiles) {
        Add-Locked $f.FullName $true
        foreach ($line in [System.IO.File]::ReadAllLines($f.FullName)) {
            $l = $line.Trim()
            if ($l -eq '' -or $l.StartsWith('#')) { continue }
            Add-Locked $l $false
        }
    }

    function Test-Locked([string]$rawPath, [string]$base, [string]$mode, [string]$kind) {
        if ([string]::IsNullOrEmpty($rawPath)) { return $false }
        $lc = (Get-Canon $rawPath $base).ToLowerInvariant()
        $stripped = $rawPath.Replace('\', '/').ToLowerInvariant()
        while ($true) {
            if ($stripped.StartsWith('./')) { $stripped = $stripped.Substring(2) }
            elseif ($stripped.StartsWith('../')) { $stripped = $stripped.Substring(3) }
            elseif ($stripped -match '^\$[^/]*/') { $stripped = $stripped.Substring($stripped.IndexOf('/') + 1) }
            else { break }
        }
        $stripped = $stripped.TrimEnd('/')
        foreach ($L in $locked) {
            if ($L.LockFile -and $mode -eq 'remove') { continue }
            if ($lc -ceq $L.Path) { return $true }
            if ($L.Dir -and $lc.StartsWith($L.Path + '/')) { return $true }
            if ($mode -eq 'remove' -and $L.Path.StartsWith($lc + '/')) { return $true }
            if ($kind -eq 'shell' -and $stripped -and -not ($rawPath.StartsWith('/') -or $rawPath.StartsWith('~') -or [System.IO.Path]::IsPathRooted($rawPath))) {
                if ($L.Rel -ceq $stripped -or $L.Rel.EndsWith('/' + $stripped)) { return $true }
                if ($stripped -match '[*?\[]') {
                    if ($L.Rel -clike $stripped -or $L.Rel -clike ('*/' + $stripped)) { return $true }
                }
            }
        }
        return $false
    }

    $fileTools = @('Write', 'Edit', 'MultiEdit', 'NotebookEdit', 'write_file', 'edit', 'replace', 'notebook_edit', 'WriteFile', 'EditTool')
    $shellTools = @('Bash', 'run_shell_command', 'Shell', 'ShellTool')
    $ti = $obj.tool_input
    if ($fileTools -ccontains $tool) {
        $target = $null
        foreach ($k in @('file_path', 'notebook_path', 'absolute_path', 'path')) {
            if ($ti.$k) { $target = [string]$ti.$k; break }
        }
        if (Test-Locked $target $cwd 'write' 'file') { Block }
        exit 0
    }
    if (-not ($shellTools -ccontains $tool)) { exit 0 }

    $cmd = [string]$ti.command
    if ([string]::IsNullOrEmpty($cmd)) { exit 0 }
    $base = $cwd
    $dirArg = [string]$ti.directory
    if ($dirArg) {
        if ([System.IO.Path]::IsPathRooted($dirArg)) { $base = $dirArg } else { $base = Join-Path $root $dirArg }
    }
    $cmd = $cmd.Replace("`r", '').Replace("\`n", ' ')

    function Get-Unquoted([string]$t) { return $t.Replace('"', '').Replace("'", '') }

    # A leading $VAR or ${VAR} is replaced by the one literal value the command
    # assigned it (see finish-line-guard.sh).
    function Expand-Var([string]$t) {
        $m = [regex]::Match($t, '^\$\{?([A-Za-z_][A-Za-z0-9_]*)\}?(.*)$')
        if (-not $m.Success) { return $t }
        $name = $m.Groups[1].Value
        $uniq = $null
        foreach ($v in [regex]::Matches($cmd, '(^|[\s;&|(])' + $name + '=("[^"$]*"|''[^'']*''|[^\s;&|)$`"'']+)')) {
            $val = Get-Unquoted $v.Groups[2].Value
            if ($null -eq $uniq) { $uniq = $val } elseif ($uniq -ne $val) { return $t }
        }
        if ($uniq) { return $uniq + $m.Groups[2].Value }
        return $t
    }

    # 1. Redirect targets.
    $redir = '(&>>?|[0-9]*>>?\|?)[ \t]*("[^"]*"|''[^'']*''|[^\s;&|<>()"'']+)'
    foreach ($m in [regex]::Matches($cmd, $redir)) {
        $tok = $m.Groups[2].Value
        if ($tok.StartsWith('&')) { continue }
        if (Test-Locked (Expand-Var (Get-Unquoted $tok)) $base 'write' 'shell') { Block }
    }

    # 2. Simple commands.
    # Mask separators inside quotes first (see finish-line-guard.sh).
    $sb = New-Object System.Text.StringBuilder
    $q = ''
    foreach ($ch in $cmd.ToCharArray()) {
        $s1 = [string]$ch
        if ($q -eq '') { if ($s1 -eq "'" -or $s1 -eq '"') { $q = $s1 } }
        elseif ($s1 -eq $q) { $q = '' }
        elseif (';&|(){}`<>'.Contains($s1)) { $s1 = '_' }
        [void]$sb.Append($s1)
    }
    $simple = $sb.ToString()
    $simple = [regex]::Replace($simple, '[0-9]*>&[0-9-]+', '')
    $simple = [regex]::Replace($simple, '&>>?[ \t]*[^\s;&|]+', '')
    $simple = [regex]::Replace($simple, '[0-9]*>>?\|?[ \t]*[^\s;&|]+', '')
    $simple = [regex]::Replace($simple, '<[ \t]*[^\s;&|]+', '')
    $tokRe = '("[^"]*"|''[^'']*''|[^\s"'']+)+'
    foreach ($seg in ($simple -split '[;&|(){}`\n]')) {
        $words = @([regex]::Matches($seg, $tokRe) | ForEach-Object { Expand-Var (Get-Unquoted $_.Value) })
        if ($words.Count -eq 0) { continue }
        $k = 0
        while ($k -lt $words.Count) {
            $w = $words[$k]
            if ($w.Contains('=') -and -not $w.StartsWith('-')) { $k++; continue }
            if (@('env', 'command', 'nohup', 'time', 'exec', 'sudo', 'doas', 'xargs', 'then', 'do', 'else', '$', '!') -ccontains $w) { $k++; continue }
            break
        }
        if ($k -ge $words.Count) { continue }
        $c = $words[$k].Split('/')[-1]
        $args2 = @()
        if ($k + 1 -lt $words.Count) { $args2 = @($words[($k + 1)..($words.Count - 1)]) }
        $inplace = $false
        $ops = @()
        $tdir = ''
        $prev = ''
        foreach ($a in $args2) {
            if ($a -clike '-i*' -or $a -clike '--in-place*' -or $a -clike '-pi*') { $inplace = $true }
            if ($prev -eq '-t') { $tdir = $a; $prev = ''; continue }
            if ($a.StartsWith('--target-directory=')) { $tdir = $a.Substring(19); continue }
            $prev = $a
            if ($a -eq '--' -or $a.StartsWith('-')) { continue }
            $ops += $a
        }
        $n = $ops.Count
        switch -CaseSensitive ($c) {
            'tee' { foreach ($a in $ops) { if (Test-Locked $a $base 'write' 'shell') { Block } } }
            { $_ -in @('sed', 'gsed', 'perl') } {
                if ($inplace) { foreach ($a in $ops) { if (Test-Locked $a $base 'write' 'shell') { Block } } }
            }
            { $_ -in @('cp', 'install', 'ln', 'rsync', 'mv') } {
                if ($tdir) { $ops += ($tdir + '/'); $n = $ops.Count }
                if ($n -ge 1) {
                    $dest = $ops[$n - 1]
                    if (Test-Locked $dest $base 'write' 'shell') { Block }
                    if ($n -ge 2) {
                        $dc = Get-Canon $dest $base
                        if ((Test-Path -LiteralPath $dc -PathType Container) -or $dest.EndsWith('/')) {
                            foreach ($a in $ops[0..($n - 2)]) {
                                if (Test-Locked ($dest.TrimEnd('/') + '/' + $a.Split('/')[-1]) $base 'write' 'shell') { Block }
                            }
                        }
                        if ($c -eq 'mv') {
                            foreach ($a in $ops[0..($n - 2)]) { if (Test-Locked $a $base 'remove' 'shell') { Block } }
                        }
                    }
                }
            }
            { $_ -in @('rm', 'unlink', 'shred', 'truncate') } { foreach ($a in $ops) { if (Test-Locked $a $base 'remove' 'shell') { Block } } }
            'dd' { foreach ($a in $ops) { if ($a.StartsWith('of=') -and (Test-Locked $a.Substring(3) $base 'write' 'shell')) { Block } } }
            'git' {
                if ($n -ge 2 -and (@('checkout', 'restore', 'rm', 'mv', 'stash') -ccontains $ops[0])) {
                    foreach ($a in $ops[1..($n - 1)]) { if (Test-Locked $a $base 'remove' 'shell') { Block } }
                }
            }
        }
    }
} catch {
    exit 0
}
exit 0
