<!-- markdownlint-disable MD033 MD041 -- The centred header needs HTML, and the logo comes before the title. -->
<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/social-preview/erfana-logo-dark.svg">
    <img src="docs/assets/social-preview/erfana-logo.svg" alt="erfana" width="206" height="80">
  </picture>
</p>

<h1 align="center">Erfana skills for Claude Code and Qwen Code</h1>

<p align="center">
  Ready-made ways of working for your coding agent: specs, issues, reviews, reports, and long unattended runs.<br>
  Separate agents review the important work. You make the decisions.
</p>

<p align="center">
  <a href="https://github.com/qodeca/erfana-skills/actions/workflows/verify.yml"><img src="https://github.com/qodeca/erfana-skills/actions/workflows/verify.yml/badge.svg" alt="CI status"></a>
  <a href="https://github.com/qodeca/erfana-skills/releases/latest"><img src="https://img.shields.io/github/v/release/qodeca/erfana-skills" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0--only-blue.svg" alt="License: GPL-3.0-only"></a>
</p>

<p align="center">
  <a href="#install">Install</a> ·
  <a href="docs/tutorial.md">Tutorial</a> ·
  <a href="docs/how-to.md">How-to guides</a> ·
  <a href="docs/reference.md">Reference</a> ·
  <a href="docs/explanation.md">How it works</a> ·
  <a href="https://github.com/qodeca/erfana-skills/discussions">Discussions</a>
</p>

A coding agent is an AI assistant that works in your project's files. It says "done" when the work looks finished. **erfana** is an open-source plugin – an add-on package – by [Qodeca](https://github.com/qodeca). It gives the agent a method for each kind of job. Each method is called a skill. When the agent writes a spec, builds an issue, or writes a report or an article, separate review agents check the result. They are helpers that each do one task ([glossary](docs/explanation.md#glossary)). erfana is for developers and the people who work with them – product owners, analysts, consultants – who want repeatable, reviewed results instead of one-off prompts.

## See it work

An agent has written a report and calls it finished. You ask for proof:

```text
/erfana:prove-it the report in work/ is ready to show to the CEO
```

The answer, shortened:

> Not proven: the report is not ready to show to the CEO yet. Before my fixes it was plainly wrong: it gave penalties of 6,000 EUR, and the sources give 20,000 EUR. […] Three points need an answer from you, worst first: […]
>
> | # | Requirement | Status | Proof |
> |---|---|---|---|
> | 2 | claimed ("ready"): nothing is promised that the company cannot do | needs the owner | Report line 219 promises "a text message to everybody who has booked" […] |
> | 9 | stated: penalties "for each route and quarter, and the total" | proven | `python3 … recount.py work/sources` printed "penalties {'Q4': 4000, 'Q1': 16000} 20000" […] |

This is a real run on [a test job](tests/prove-it/README.md): a made-up ferry company, with mistakes planted in the report. One run is an example, not a promise. We publish [what we measured](tests/prove-it/2026-12-13-outcome-results.md), also when the result is "no gain shown".

## Install

On **Claude Code**, run these inside a session. The first line adds the marketplace, the list Claude Code installs erfana from. The second line installs the plugin:

```text
/plugin marketplace add qodeca/erfana-skills
/plugin install erfana@erfana-skills
```

Then restart Claude Code: type `/exit`, then run `claude` again. Skills, agents, and hooks load when a session starts. Hooks are scripts that Claude Code runs on its own at set moments, such as before a command. To check it worked, type `/erfana:` – autocomplete lists the erfana skills and commands. The full [install check](docs/how-to.md#check-the-install) also tests the safety hooks.

On **Qwen Code**, run this in a terminal, the window where you type commands. Accept the prompt Qwen shows, then start a new `qwen` session:

```bash
qwen extensions install qodeca/erfana-skills:erfana
```

On Qwen Code, skills keep the prefix (`/erfana:issue`) and commands do not have one (`/doc-update`). The package loads there in full, but only `prove-it` has been run from start to end so far: see [what is not verified](docs/hosts.md#what-is-not-verified).

**What you need:**

| Need | For |
|---|---|
| Claude Code with the `/plugin` command, or Qwen Code 0.29.7 or later | Running erfana |
| [`jq`](docs/explanation.md#glossary), a small tool most hooks need (macOS: install [Homebrew](https://brew.sh), then `brew install jq`) | Seven of the eight safety hooks. Without it they skip themselves and protect nothing. On Windows, the hooks need Git Bash (a terminal that comes with Git for Windows) and `powershell.exe` instead |
| GitHub CLI (`gh`), the command-line tool for GitHub, signed in | Only what reads or changes GitHub, such as `issue`, `backlog`, and `/erfana:lens-review` on a pull request ([full list](docs/how-to.md#install-on-claude-code)) |
| Node (18 or later for `cut-waste`) | Only the skills `design` and `cut-waste`, and one check in `prove-it` |

Updating, removing, proxies, and other install problems are covered in the [how-to guides](docs/how-to.md#install-on-claude-code).

## Try it

| Say or type this | You get |
|---|---|
| "grill me on this plan" | Hard questions about your plan, one at a time, each with a recommended answer where there is one |
| "create an issue for the login timeout bug" | A GitHub issue drafted from your code, shown to you before it is filed |
| "have specialists review this plan" | Findings from several reviewers, and an improved version in a new file |
| `/erfana:lens-review` | A code review from several angles, ranked by severity, in plain language |
| `/erfana:prove-it the work is done report only` | A table that shows which requirements have proof and which do not |

New to erfana? The [tutorial](docs/tutorial.md) takes you through a first session, step by step.

## How the work gets checked

- **The writer does not judge its own work.** For specs, reports, articles, and issues it implements, [separate agents review the result](docs/explanation.md#why-reviews-are-blinded). They see the work and the standard, not your conversation.
- **Findings get a second check.** This happens in `expert-panel`, `/erfana:lens-review`, and the reviews inside an issue run. Another agent [checks the serious findings](docs/explanation.md#why-findings-get-a-second-check) before anyone acts on them.
- **You decide.** Skills draft, and you approve. Some steps reach outside your project, such as publishing or pushing (sending your changes to GitHub). Those steps [wait for your word](docs/explanation.md#you-decide-claude-does-the-work).
- **Safety hooks run on their own.** They [block risky actions](docs/reference.md#safety-hooks-8), such as deleting your home folder or writing an API key into a file.

## What is inside

erfana ships 24 skills, 43 shared agents, 7 slash commands, and 8 safety hooks. A slash command is a prompt you start by typing `/` and its name. Claude loads a skill when your words match its trigger phrases, or you start it with `/erfana:<name>`. Not sure which one fits? Ask "which erfana skill should I use for this?" and the [`using-erfana`](docs/reference.md#erfanausing-erfana) router points you to one.

| Build and plan | What it does |
|---|---|
| [`spec`](docs/reference.md#erfanaspec) | Right-sized requirements specs in four tiers, from an issue-sized note to a full standard spec |
| [`issue`](docs/reference.md#erfanaissue) | Drafts GitHub issues, implements one end to end with built-in reviews, and reviews code or a pull request |
| [`grill-me`](docs/reference.md#erfanagrill-me) | Questions you about a plan, one question at a time, sized to the stakes |
| [`expert-panel`](docs/reference.md#erfanaexpert-panel) | A panel of specialist reviewers critiques a plan or design, then an improved version is written |
| [`prove-it`](docs/reference.md#erfanaprove-it) \* | Tests a claim about finished work against the original request, fixes what it can confirm, and ends with a proof table |
| [`design`](docs/reference.md#erfanadesign) | Design systems and HTML and CSS designs that clients can review, with every state visible and no JavaScript |

| Write | What it does |
|---|---|
| [`report`](docs/reference.md#erfanareport) | Consulting reports, created and reviewed to a house standard |
| [`article`](docs/reference.md#erfanaarticle) | Researched, reviewed articles of 2,000–3,000 words in English, Polish, or both |
| [`fact-checking`](docs/reference.md#erfanafact-checking) \* | Traces each claim in a document to a passage in your local source files |
| [`humanize`](docs/reference.md#erfanahumanize) \* | Rewrites AI-sounding or hard-to-read text for a named reader, in English or Polish, and keeps every fact |

| Prompts and goals | What it does |
|---|---|
| [`prompt`](docs/reference.md#erfanaprompt) | Interviews you and writes or improves a prompt for a current Claude model |
| [`draft-goal`](docs/reference.md#erfanadraft-goal) | Turns what you want done into a `/goal` condition, ready to paste |
| [`raise-the-bar`](docs/reference.md#erfanaraise-the-bar) | Rewrites a request into a more ambitious one before you run it |

| Long and parallel sessions | What it does |
|---|---|
| [`autopilot`](docs/reference.md#erfanaautopilot) | Prepares an unattended run and picks it up again after a restart. New: [no full live run yet](docs/how-to.md#run-an-unattended-session), so watch the first one |
| [`next-batch`](docs/reference.md#erfananext-batch) | Picks the next GitHub issues to work on and groups them by theme |
| [`coordinate`](docs/reference.md#erfanacoordinate) | Keeps several sessions on one repository from taking the same issue |
| [`backlog`](docs/reference.md#erfanabacklog) \* | Merges duplicate issues and checks every open issue against the code; changes GitHub only after you approve the plan |
| [`cut-waste`](docs/reference.md#erfanacut-waste) \* | Finds where a project's past sessions wasted tokens and time, and turns the biggest items into rules you approve. Claude Code only |
| [`vibe`](docs/reference.md#erfanavibe) \* | Lets you shape a feature live in your running app, then makes it production ready on its own and opens one pull request |
| [`finish`](docs/reference.md#erfanafinish) \* | Commits, pushes, opens or merges the pull request, as far as you say |
| [`handoff`](docs/reference.md#erfanahandoff) \* | Writes a document so another session or colleague can continue |

| Claude Code itself | What it does |
|---|---|
| [`skill`](docs/reference.md#erfanaskill), [`agent`](docs/reference.md#erfanaagent) | Create, review, and change your own Claude Code skills and agents |

\* You start these seven yourself, with their slash command. Claude may not start them on its own.

The [slash commands](docs/reference.md#slash-commands-7) cover status briefs, a task list timer, project cleanup, documentation refresh, issue explanations, and researched code review. Most of the [43 shared agents](docs/reference.md#agents-43) are helpers the skills hand work to; you can also ask for one by name.

## Documentation

| You want to | Read |
|---|---|
| Try erfana for the first time | The [tutorial](docs/tutorial.md) |
| Get a specific job done | The [how-to guides](docs/how-to.md) |
| Look up a skill, agent, command, or hook | The [reference](docs/reference.md) |
| Understand how erfana works and why | The [explanation](docs/explanation.md) |
| See every page, including maintainer docs | The [docs home](docs/README.md) |

*This page describes erfana v10.10.0. See the [changelog](CHANGELOG.md) for what changed since.*

## Your data

Everything you send through a skill or agent goes to the model provider your host uses – for Claude Code, Anthropic's Claude API. Treat erfana like any other AI tool that runs on outside infrastructure:

- Do not paste client-confidential data, customer personal data, sensitive financial figures, unreleased product specs, credentials, or anything covered by an NDA.
- For sensitive work, read the agent prompts in [`agents/`](agents/) before you grant tools in your session.
- Read your provider's data-use and privacy terms before you send sensitive material.

## Help and contributing

- **Questions and bugs:** see [`SUPPORT.md`](SUPPORT.md).
- **Security issues:** report them privately, as [`SECURITY.md`](SECURITY.md) describes – not in a public issue.
- **Contributing:** see [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md). Contributions are accepted under the project [Contributor License Agreement](CLA.md); by opening a pull request you agree to its terms.
- **What is changing:** [`CHANGELOG.md`](CHANGELOG.md) and [`ROADMAP.md`](ROADMAP.md).

## License and trademarks

Copyright © 2025-2026 Qodeca sp. z o.o.

Licensed under the [GNU General Public License v3.0 only](LICENSE) (`GPL-3.0-only`). You are free to use, study, share, and change it. Distributed derivatives must stay under the same license and ship their source. The license covers code, documentation, and bundled assets. Per-file licensing follows the [REUSE](https://reuse.software) specification; run `reuse lint` to check it.

The license does not grant rights to the "Erfana" or "Qodeca" names or logos. They are trademarks of Qodeca sp. z o.o. – see [`TRADEMARKS.md`](TRADEMARKS.md).

- "Claude" and "Claude Code" are trademarks of Anthropic. Erfana Skills is an independent, third-party plugin and is not affiliated with, sponsored by, or endorsed by Anthropic.
- "GitHub" and "GitHub Actions" are trademarks of GitHub, Inc. Erfana Skills works through their public API and is not affiliated with or endorsed by GitHub or Microsoft.
- "Playwright" is a trademark of Microsoft Corporation. Erfana Skills ships agents that write and review Playwright tests and is not affiliated with or endorsed by Microsoft.
- "Qwen" and "Qwen Code" are trademarks of their respective owners. Erfana Skills is an independent, third-party plugin that Qwen Code can convert and run. It is not affiliated with or endorsed by those owners.

## About

Erfana Skills is part of the Erfana family from Qodeca:

- **[Erfana](https://github.com/qodeca/erfana)** – the agent-native Markdown workspace (a desktop app). It is a separate project; this repository is the coding-agent plugin, not the app.
- **[8cli](https://github.com/qodeca/8cli)** – an AI-first, JSON-native command-line tool for managing n8n instances remotely.

Repository: `github.com/qodeca/erfana-skills`. Maintainer: Marcin Obel ([@marcinobel](https://github.com/marcinobel)). Governance: [`GOVERNANCE.md`](GOVERNANCE.md).

Built by [Qodeca](https://qodeca.com) – [LinkedIn](https://www.linkedin.com/company/qodecasoftwaredevelopment) · [hi@qodeca.com](mailto:hi@qodeca.com)
