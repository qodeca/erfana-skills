# Maintainer succession plan

This document establishes the operational contract for keeping the `qodeca/erfana-skills` plugin running when the primary maintainer is unavailable, on leave, or no longer at Qodeca.

## Current state

This section is intentionally version-independent – treat it as the always-true description of the plugin's maintainership posture. The release process ([`.claude/skills/releasing-erfana/SKILL.md`](.claude/skills/releasing-erfana/SKILL.md)) is what advances the version number; this section advances when the *people* or *scope shape* changes, not when a routine release ships.

- **Primary maintainer**: Marcin Obel (`@marcinobel` on GitHub).
- **Contact vs. commit identity**: the project's security/contact channel is GitHub private vulnerability reporting (see `SECURITY.md`), not a personal email. Commit author identity is independent and uses whichever email is registered + verified on the maintainer's GitHub account (currently `marcin.obel@gmail.com` for Marcin). GitHub's server-side verifier returns `verified: false / reason: "no_user"` if the commit's author email is not on the account's verified-emails list, even when the local SSH signature is valid. See `## Onboarding a backup maintainer` step 3 for the selection rule.
- **Backup maintainer**: TBD – the company has not yet onboarded a second maintainer for this plugin.
- **Supported hosts**: two, both served by the same package. Claude Code (native plugin) and Qwen Code 0.29.7+ (converted at install time). There is no second manifest, no build step and no second release train; the host differences live in [`docs/hosts.md`](docs/hosts.md), generated from `scripts/_lib/host_matrix.py`.
- **Repo administrators**: the Qodeca GitHub org owners group (`@qodeca` admins) retains break-glass access via repo settings even if the maintainer is unreachable.
- **Plugin scope**: orchestration toolkit (old design skills removed in v7.0.0; process skill `grill-me` added v4.2.3; verification skill `fact-checking` added v4.2.7; researched review command `lens-review` added v4.2.11; PM/PO issue-translation command `explain-issue` added v4.2.14; interview Stop hooks added v6.2.0 (`grill-guard`) and v6.4.0 (`ms-grill-guard`), promoted from skill frontmatter to plugin root in v7.1.0 so both supported hosts read them; skill coverage-map requirements interviews v6.4.0 (run in the main conversation since the brief rebuild); prompt-authoring skills `prompt` and `draft-goal` and user-invoked closeout skills `finish` and `handoff` added v8.0.0; prompting skill `raise-the-bar` added v9.0.0; work-session skills `autopilot`, `next-batch`, `coordinate`, and `expert-panel` added v9.1.0; `design` skill added v9.4.0; `backlog` skill added v10.0.0; verification skill `prove-it` and its `prove-it-guard` Stop hook added v10.7.0; work-session skill `vibe` added next). 24 skills + 43 shared agents + 8 safety hooks + 7 slash commands. Backup-maintainer onboarding remains an active priority. Live counts are enforced by Gate 15 (`scripts/gate-15-doc-claims.sh`) – this paragraph is prose, the source of truth is the filesystem.

## Routine release authority

Until a backup maintainer is named:

- **Routine releases (patch + minor)**: only Marcin pushes to `main`. CI must pass before merge – the `main-protection` ruleset enforces the `verify.yml` checks (`gates`, `secret-scan`) as required status checks (an `--admin` merge overrides them, so confirm CI is green first).
- **Hotfixes**: same path; no separate emergency channel – downtime is non-blocking for a developer tool.
- **Major releases (breaking changes)**: announce in the maintainers' release channel at least 48 hours before tagging.

## Dependabot PRs

`.github/dependabot.yml` sets no `target-branch`, so Dependabot opens its PRs against `main`, which takes no feature or dependency PRs (fix tracked in [#127](https://github.com/qodeca/erfana-skills/issues/127)). Until that changes, handle each one in this order:

1. Retarget it to `develop`: `gh pr edit <N> --base develop`.
2. Start a fresh CI run. Changing the base does not start `verify.yml` again. Close the PR and reopen it at once: reopening starts the checks. A `@dependabot rebase` comment is the other route, but on #118 it brought no new commit within five minutes.
3. Wait for the checks to pass.
4. Merge it like a feature PR: `gh pr merge <N> --squash --delete-branch`.

## Pre-release smoke checklist

Run before tagging any release. CI's static gates (`scripts/run-all-gates.sh`) cover content invariants but not runtime correctness – auto-update propagation and skill discovery surface only at runtime. One manual check, ~5 minutes:

1. **Plugin install on a second machine.** On a clean machine (no token needed – public marketplace), run `/plugin marketplace update erfana-skills`, then `/plugin install erfana@erfana-skills` (or `/plugin update erfana@erfana-skills` if it is already installed) as a separate command. Confirm `/plugin list` shows the new version and any new sub-skill appears in autocomplete (`/erfana:<...>`). No per-version install syntax has been confirmed, so this installs whatever the marketplace serves from `main`. Release step 10 also installs the published version in a throwaway profile on your own machine.

2. **Qwen install from the marketplace.** `bash scripts/qwen-smoke.sh --require` covers the working tree; run it on the commit you will tag. After the GitHub Release, release step 10 (`.claude/skills/releasing-erfana/SKILL.md`) repeats it against the published tag with `--from-marketplace`. The script is hermetic – it exports a throwaway `HOME` and never touches the real `~/.qwen`. Remember what a green run does **not** prove: it exercises the loader and the conversion, never the executor. What has run end to end there is listed in [`docs/hosts.md`](docs/hosts.md#what-is-not-verified).
3. **Version drift.** Confirm `scripts/_lib/host_matrix.py` `tested_version`, the npm pin in `.github/workflows/verify.yml`, and any version stated in prose all still agree. Gate 15 check 8 enforces this across `host_matrix.py`'s own three version fields, the workflow pin and the prose sites, so a green gate run covers it - with one deliberate hole: a line carrying a historical marker ("and earlier", "upstream in") is exempt, so a genuine drift phrased that way would pass. Check the weekly `qwen-canary` run for an open `qwen-drift` issue, which is the only signal that the pin should move.

If any item fails: do not tag. Fix the underlying issue, re-run CI, re-run the failing item. Successful checklist runs do not need to be recorded – failures should be triaged as a release-blocker bug.

## Bus-factor handoff procedure

If Marcin is unavailable for more than 5 business days and a release must ship:

1. **Qodeca org admins** elevate a designated engineer to repo admin via GitHub org settings.
2. The new admin configures their local git for SSH signing using a key registered to their account with signing purpose – see `## Onboarding a backup maintainer` step 3 below for the setup commands.
3. They open a PR from a `feature/...` branch. CODEOWNERS will request review from `@marcinobel`, but the ruleset needs zero approvals, so the temporary maintainer can merge with `gh pr merge --admin` after CI passes (GitHub does not let a PR author approve their own PR).
4. They tag the new release manually (`git tag -s vX.Y.Z`) and push.
5. They post a one-line note in the maintainers' coordination channel: "erfana-skills vX.Y.Z released by [name] on behalf of @marcinobel".

If Marcin departs Qodeca permanently:

1. Org admins reassign repo ownership and update `.github/CODEOWNERS` to the new primary maintainer on every line (`*`, `/.github/`, and `/.claude-plugin/`).
2. The old release signing SSH key on GitHub is revoked. The new maintainer registers a new signing key under their own account.
3. `MAINTAINER.md` (this file) is updated to reflect the new primary contact.
4. The maintainer name is updated in `GOVERNANCE.md`, `CODE_OF_CONDUCT.md` (the enforcement contact), and the `## About` section of `README.md`. `SECURITY.md` needs no change, because reports go through GitHub private vulnerability reporting.

## Onboarding a backup maintainer

Once a second maintainer is named:

1. Add their handle to every line of `.github/CODEOWNERS`. In that file the last matching pattern wins, so a handle added only to the `*` line gets no code-owner rights over the workflows and manifests:

   ```text
   * @marcinobel @backup-handle
   /.github/         @marcinobel @backup-handle
   /.claude-plugin/  @marcinobel @backup-handle
   ```

2. Update the `main-protection` GitHub ruleset to require at least one approving review (`required_approving_review_count: 1`) instead of zero. This activates CODEOWNERS as a real review gate rather than a documentation hint.
3. Configure signed-commits + signed-tags on their machine (after their public SSH key is registered on GitHub with **signing purpose** – not just authentication; the two are separate panels in GitHub Settings → SSH and GPG keys):

   ```bash
   git config --global user.email <github-verified-email>
   git config --global gpg.format ssh
   git config --global user.signingkey ~/.ssh/<their-signing-key>
   git config --global commit.gpgsign true
   git config --global tag.gpgsign true
   mkdir -p ~/.config/git
   echo "<their-email> $(ssh-keygen -y -f ~/.ssh/<their-signing-key>)" \
     >> ~/.config/git/allowed_signers
   git config --global gpg.ssh.allowedSignersFile ~/.config/git/allowed_signers
   ```

   **Email constraints**:
   - `<github-verified-email>` MUST appear on the new maintainer's GitHub account under Settings → Emails with a green verified check. If their work email is not on the account, either add+verify it on GitHub first, or set `user.email` to an address that already is – git author identity is independent of the contact channel recorded in `## Current state`.
   - `<their-email>` in the `allowed_signers` line MUST equal the `user.email` set above. If the two diverge, GitHub returns `verified: false / reason: "no_user"` even when the local SSH signature is valid (the cryptographic check passes but GitHub cannot map the commit's author email to a registered account).

   The `main-protection` ruleset enforces `required_signatures` – unsigned pushes to `main` are rejected. **Verify after setup in two stages**:

   ```bash
   # Stage (a) – local SSH signature math
   git log --show-signature -1   # expect: Good "git" signature for <their-email>

   # Stage (b) – GitHub server-side verifier (catches the email-mismatch case stage (a) misses)
   git commit --allow-empty -m "chore: signing-verification probe"
   git push origin feature/<name>-signing-probe    # use a feature branch, not main
   gh api repos/qodeca/erfana-skills/commits/$(git rev-parse HEAD) \
     --jq '.commit.verification | {verified, reason}'
   # expect: {"verified": true, "reason": "valid"}
   ```

   If stage (b) returns `verified: false`, do NOT proceed – fix `user.email`, the GitHub email-verification state, or the `allowed_signers` principal until stage (b) is green. The active-maintainer verify-only commands live in [`.claude/skills/releasing-erfana/SKILL.md`](.claude/skills/releasing-erfana/SKILL.md) under `## Signed commits + signed tags`.
4. Add them to the maintainers' release-notification channel.
5. Update this file to reflect the new state.

## Known risks during the single-maintainer period

- **Audit trail gap**: changes reach `main` through a PR that needs zero approvals (`required_approving_review_count: 0`) and can be admin-merged, so there is no independent review. Signed commits, which the ruleset enforces, give cryptographic attribution.
- **Knowledge silo**: institutional knowledge about why specific design choices were made (e.g., the brand-consistency gate, the v1 → v2 decomposition, the v7.0.0 removal of the design skills) lives in commit history, `CLAUDE.md`, `docs/architecture.md`, and `ROADMAP.md` / `BACKLOG.md`. All are searchable; new maintainers should grep these before changing structural decisions.
- **Second-host maintenance cost**: supporting Qwen Code adds a transcription that only a human can refresh. `scripts/_lib/host_matrix.py` was read out of one Qwen bundle by hand; when Qwen changes its tool aliases or its agent-frontmatter allowlist, the weekly `qwen-canary` job turns red and someone has to re-read the new bundle. A single maintainer who stops doing that ships a support claim backed by a stale transcription.
- **Demotion rule for the second host.** If the weekly `qwen-canary` is red across two consecutive releases and nobody has re-read the bundle (`qwen-canary` is the signal, not `qwen-compat` - the latter tests the pinned version and going red there means this repo broke, not that Qwen moved), Qwen drops to documented best-effort: remove the badge from `README.md`, change "supported host" to "known to install" in `README.md` and `docs/hosts.md`, and, if `qwen-compat` has by then been added to the `main-protection` ruleset, de-require it. As of v7.1.0 the required contexts are `gates` and `secret-scan` only, so there may be nothing to de-require. This is a deliberate, reversible step, not a failure – it is better than leaving a support claim standing that nothing verifies.
- **(Resolved by going public.)** Installing from the public marketplace needs no GitHub token, so the former 90-day PAT-rotation risk no longer applies.

## Escalation contacts

- Repo admin / org admin: see Qodeca's GitHub org settings for current owners.
- Plugin user issues: open a GitHub issue; for security matters, use private vulnerability reporting (see `SECURITY.md`).
- Anthropic-side concerns (Claude Code behavior, plugin schema changes): file in `anthropics/claude-code` GitHub issues.

## Review cadence

This document should be reviewed and updated:

- When a backup maintainer is added or removed.
- After any incident that triggered the bus-factor handoff procedure.
- At least annually, even if no changes have occurred.
