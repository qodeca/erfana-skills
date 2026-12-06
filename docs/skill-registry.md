# Skill registry

<!-- GENERATED FILE - DO NOT EDIT BY HAND. -->
<!-- Regenerate with: bash scripts/gen-skill-registry.sh -->

Every skill this plugin ships, and when it was last changed. Generated from
git history by [`scripts/gen-skill-registry.sh`](../scripts/gen-skill-registry.sh)
and checked by Gate 18, which hard-fails if this list stops matching
`ls skills/` or a row carries a value git cannot account for.

**Last updated** is the date of the most recent commit touching
`skills/<name>/`, and **Last change** is that commit's subject.

> Dates lag between releases – the commit that changes a skill is the same
> commit that dates its row, so a refresh is always one step behind. Gate 18
> warns rather than blocks on that, and the release process regenerates this
> file, so it is accurate as of every shipped version.

| Skill | Last updated | Last change |
|---|---|---|
| humanize | 2026-12-06 | feat(skills): add humanize to rewrite AI-sounding text for readers |
| using-erfana | 2026-12-06 | feat(skills): add humanize to rewrite AI-sounding text for readers |
| cut-waste | 2026-11-20 | feat(skills): add cut-waste to turn session waste into rules (#106) |
| backlog | 2026-11-19 | fix: one dividing line between issue, backlog and cleanup (#99) |
| expert-panel | 2026-11-19 | feat: add finding-verifier to check review findings (#95) |
| finish | 2026-11-19 | feat(skills)!: rename the ship skill to finish (#96) |
| issue | 2026-11-19 | fix: one dividing line between issue, backlog and cleanup (#99) |
| next-batch | 2026-11-19 | feat(skills)!: one issue lifecycle with erfana:backlog (#97) |
| prompt | 2026-11-18 | fix: remove dated prompt patterns found by the prompt audit (#94) |
| report | 2026-11-18 | fix: remove dated prompt patterns found by the prompt audit (#94) |
| skill | 2026-11-18 | fix: remove dated prompt patterns found by the prompt audit (#94) |
| design | 2026-11-02 | fix(design): drop a dead link from the web sample (#90) |
| article | 2026-10-29 | docs: restructure the docs, generate the reference, and check docs in... |
| autopilot | 2026-10-29 | fix: harden autopilot against replacing or losing a running goal (#73) |
| draft-goal | 2026-10-29 | fix: harden autopilot against replacing or losing a running goal (#73) |
| raise-the-bar | 2026-10-29 | fix: harden autopilot against replacing or losing a running goal (#73) |
| spec | 2026-10-29 | docs: restructure the docs, generate the reference, and check docs in... |
| agent | 2026-10-28 | feat!: v9.0.0 – every skill, agent and command on the Opus 5.5 brief ... |
| coordinate | 2026-10-28 | feat: work-session skills (autopilot, next-batch, coordinate, expert-... |
| fact-checking | 2026-10-28 | feat!: v9.0.0 – every skill, agent and command on the Opus 5.5 brief ... |
| grill-me | 2026-10-28 | feat!: v9.0.0 – every skill, agent and command on the Opus 5.5 brief ... |
| handoff | 2026-10-28 | feat!: v9.0.0 – every skill, agent and command on the Opus 5.5 brief ... |

22 skills, one row per folder under `skills/`.

## Reading the dates

A cluster of skills sharing one old date usually means "not touched since the
last flattening event", not "created that day". The v6.0.0 open-source release
was a fresh-repo publish, so everything that predates it collapsed into that
single commit; the granular history for those skills lives in the archived
private repository.
