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
| using-erfana | 2026-12-20 | feat: add the vibe coding session skill (#154) |
| vibe | 2026-12-20 | feat: add the vibe coding session skill (#154) |
| cut-waste | 2026-12-15 | feat: Wave 2 – three rc hooks, four agent and skill wins (#141) |
| draft-goal | 2026-12-15 | feat: Wave 2 – three rc hooks, four agent and skill wins (#141) |
| issue | 2026-12-15 | feat: Wave 2 – three rc hooks, four agent and skill wins (#141) |
| report | 2026-12-15 | feat: Wave 2 – three rc hooks, four agent and skill wins (#141) |
| agent | 2026-12-14 | feat(skills): add finish-line lock, ledgers and reach lens (#138) |
| expert-panel | 2026-12-14 | feat(skills): add finish-line lock, ledgers and reach lens (#138) |
| fact-checking | 2026-12-14 | feat(skills): add finish-line lock, ledgers and reach lens (#138) |
| prove-it | 2026-12-14 | feat(skills): add finish-line lock, ledgers and reach lens (#138) |
| raise-the-bar | 2026-12-14 | feat(skills): add finish-line lock, ledgers and reach lens (#138) |
| skill | 2026-12-14 | feat(skills): add finish-line lock, ledgers and reach lens (#138) |
| autopilot | 2026-12-11 | feat: resumable fan-outs and host-neutral review flows (#124) |
| backlog | 2026-12-11 | feat: resumable fan-outs and host-neutral review flows (#124) |
| humanize | 2026-12-11 | feat: resumable fan-outs and host-neutral review flows (#124) |
| design | 2026-12-10 | fix(agents): drop model pins so agents run on Qwen (#119) |
| finish | 2026-11-19 | feat(skills)!: rename the ship skill to finish (#96) |
| next-batch | 2026-11-19 | feat(skills)!: one issue lifecycle with erfana:backlog (#97) |
| prompt | 2026-11-18 | fix: remove dated prompt patterns found by the prompt audit (#94) |
| article | 2026-10-29 | docs: restructure the docs, generate the reference, and check docs in... |
| spec | 2026-10-29 | docs: restructure the docs, generate the reference, and check docs in... |
| coordinate | 2026-10-28 | feat: work-session skills (autopilot, next-batch, coordinate, expert-... |
| grill-me | 2026-10-28 | feat!: v9.0.0 – every skill, agent and command on the Opus 5.5 brief ... |
| handoff | 2026-10-28 | feat!: v9.0.0 – every skill, agent and command on the Opus 5.5 brief ... |

24 skills, one row per folder under `skills/`.

## Reading the dates

A cluster of skills sharing one old date usually means "not touched since the
last flattening event", not "created that day". The v6.0.0 open-source release
was a fresh-repo publish, so everything that predates it collapsed into that
single commit; the granular history for those skills lives in the archived
private repository.
