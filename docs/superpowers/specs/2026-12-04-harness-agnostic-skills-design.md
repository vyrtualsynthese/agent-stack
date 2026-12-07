# Harness-agnostic skills, roles and workflows

**Status:** design, awaiting approval.
**Date:** 2026-12-04.
**Scope:** the `agent-stack` repository.

> **Superseded in part, 2026-12-07.** §3 lists `plugins/` as stack content. The three plugins have
> moved to the instance repository: they are written against one harness's plugin API and cannot be
> translated, so they do not belong in a harness-agnostic stack. See
> [plugins to config](2026-12-07-plugins-to-config-design.md).

## 1. What this is

Three things in one project:

1. **Skills** a session loads as reference.
2. **Workflows** that take a task and carry it to done by handing each step to the right subagent,
   with a prompt written for that step and the skill that step needs.
3. **Documentation** that lets an outside reader use the repository either as a catalogue of skills
   or as a catalogue of runnable workflows.

The same content must run on OpenCode and on every other well-known coding agent, and the skills
themselves must never be rewritten per harness.

**This project builds only the layer that does not exist yet.** Four things are dependencies, not
deliverables:

| dependency | owns |
|---|---|
| **superpowers** (plugin, MIT) | brainstorming, plans, TDD, the review loop, verification, finishing a branch |
| **`security-audit`** (cloned and pinned by the instance) | every security reading |
| **`modern-web-guidance`** (copied into the instance overlay) | every front-end rule |
| **the board** (`vikunja-board`, `task-workflow`, `backlog-sweep`, `hardening-pass`) | the card order, the claim, the handover |

A workflow names them at each step and never restates what they say. The README states the
dependencies, and the catalogue lists them beside this repository's own work.

## 2. Why

The skills are shared already; their *dispatch* is not. `backlog-sweep` launches `opencode run`,
`annex-posts` hardcodes `/home/vsynthese/...`, and the agents live only in the instance's JSON.
An outsider who copies this repository gets a reading list that runs on nothing. The fix is a thin
translation layer, not a second copy of every skill.

## 3. What exists today (checked against `origin/main`, 2026-12-04)

- `skills/` — ten: `annex-posts`, `backlog-sweep`, `documentation`, `github-remote`, `hardening-pass`,
  `logseq-notes`, `site-design`, `solution-first`, `task-workflow`, `vikunja-board`.
- `commands/` — `handover`, `review`, `ship`.
- `plugins/` — `verify`, `worktree-guard`, `diff-secret-guard`, `transcript-redact`.
- `opencode.jsonc`, the profiles, the themes and `docs/` are **not here**: they belong to the
  instance (`config/opencode/`). There is no `mkdocs.yml`.
- The remote has **no `develop` branch**, though `README.md` and `AGENTS.md` still describe one. A
  feature branch here opens its pull request against `main`.
- Superpowers is the closest worked example: neutral skills, one tool-mapping file per harness, a
  session-start bootstrap. It deliberately ships **no** agent definitions, so it never had to solve
  the part that matters here.

## 4. Goals, non-goals, anti-goals

**Goals**

- One home per skill body and per role; every harness artifact points at it.
- A workflow that reads the same on every harness and names no tool.
- A catalogue an outsider can read without installing anything, and workflow pages they can follow.
- OpenCode keeps its current model pins and permission lists; nothing about the running instance
  gets weaker.

**Non-goals**

- Enforcing the sequence. A skill is text; only a plugin refuses a step.
- Shipping an installer or a bootstrap injector for each harness in v1; the adapter pages document
  the install.
- Supporting a harness with no skill mechanism beyond a documented fallback.

**Anti-goals** — a failure even if it works:

- The role prompt copied into a harness's agent file. Two copies mean one is stale.
- A workflow that names `subagent`, `Agent` or `invoke_agent`. That is the porting failure the
  superpowers guide is written against.
- A generated artifact, or a build step, for what a Markdown file can say directly.

## 5. Approaches considered

**A. Neutral skill, per-harness adapter (chosen).** Skills speak in actions; each harness gets a
translation page. Proven on nine harnesses, MIT, and its porting guide states the invariants.

**B. Neutral role names inline in every skill** (the `security-audit` way). Works for guidance,
fails for dispatch: "dispatch the reviewer" still needs a per-harness answer, repeated in every file.

**C. One fork of the skill set per harness.** Exact tool names, N copies, drift everywhere.

**Documentation: in-repo Markdown, not the GitHub wiki.** The wiki is a separate git repository: it
is not covered by the tag the instance pins, it has no pull request and no review, and nothing keeps
it in step with the code. `docs/*.md` renders on GitHub anyway, travels with the tag, and is
reviewed in the same pull request. The wiki is rejected for those reasons; if it is wanted later it
is a mirror, and a mirror is a generator this project does not have.

## 6. The design

### 6.1 Four artifacts

| layer | file | contains | changes per harness |
|---|---|---|---|
| skill | `skills/<name>/SKILL.md` | the guidance | never |
| role | `skills/dispatch-roles/references/<role>.md` | what one subagent is, its limits, what it returns | never |
| pointer | `agents/<role>.md` (OpenCode), the template in each adapter page | a header plus one line | per harness |
| adapter | `adapters/<harness>.md` | paths, field names, dispatch verb, permission grammar, install | one page per harness |

No generator, no build step, no `dist/`.

**No README beside a skill or an agent.** `SKILL.md` is the README: the standard requires it, the
harness loads it, and its `description` is the key the model matches on. A second file saying the
same thing is a second source of truth for that key — when they disagree, the human reads one and
the agent does the other. A README is used only where a folder needs an index and nothing else
supplies one: `adapters/README.md` (which harness exists, which tier) and `agents/README.md` (the
pointer rule). The human-facing table is `docs/skills/index.md`, not a file per directory.

### 6.2 The action vocabulary

Skills and workflows use these verbs and nothing else:

`read a file` · `create a file` · `edit a file` · `run a shell command` · `search file contents` ·
`find files by name` · `fetch a URL` · `search the web` · `load a skill` · `create a todo` ·
**`dispatch a role`** · `ask the human a question`

A skill whose whole subject is one harness's runner is **harness-coupled**: it says so in its opening
paragraph, and that marking is the only exception to "a skill body never names a tool". Today two are
marked, `backlog-sweep` and `hardening-pass`; porting them is separate work.

"Dispatch a role" carries the role id and the prompt. The adapter says what that is on its harness,
or that there is none.

### 6.3 The role reference and the pointer

The role body lives once, in `skills/dispatch-roles/references/<role>.md` — Markdown with a small
frontmatter block (the `---` header at the top) and the instructions as the body. No tool names, no
model, no permissions.

```markdown
---
name: implementer
description: Implements one plan task end to end: edits, tests, commits.
tier: standard
actions: [read, create, edit, shell, search, find, load-skill]
returns: a commit and a short report of what changed and how it was verified
may-dispatch: false
---

You implement exactly one task from the plan...
```

Rules:

- `tier` (`cheap`, `standard`, `strong`, `most-capable`) is documentation. The model behind it stays
  in the instance's `opencode.jsonc`; the role never names a model.
- `may-dispatch: false` on every leaf. OpenCode and Gemini CLI both forbid a child spawning a child,
  so the design never nests.
- Ids are lowercase and hyphenated and match the file name.
- The body says what to do when the work cannot be dispatched — see 6.5.

An **agent file** is a pointer, never a copy:

```markdown
---
description: Implements one plan task end to end: edits, tests, commits.
mode: subagent
---

Load the `dispatch-roles` skill and follow its `implementer` reference. You are that role.
```

`agents/<role>.md` at the root is the OpenCode one: linked at `~/.config/opencode`, that is exactly
where OpenCode reads global agents. Every other harness's pointer comes from its adapter page with
that harness's header.

### 6.4 The adapter page

`adapters/<harness>.md` holds only verified facts:

```markdown
# OpenCode

| fact | value |
|---|---|
| skills | project `.opencode/skills`, user `~/.config/opencode/skills` |
| agent file | `.opencode/agents/<id>.md` |
| dispatch | the `subagent` tool, `agent` and `prompt` |
| nesting | no |
| permissions | ordered `{action, resource, effect}`, last match wins |
| instructions | `AGENTS.md` |

## Agent file
<the pointer with this harness's header>

## Install
<exact commands>
```

Anything unverified is written "unverified", never guessed. A harness with no agent file says so and
drops to tier 2.

### 6.5 Native mode

Every workflow opens with the same block:

> **Capability check.** Dispatch a role when this harness has one. When it does not, say once
> "running inline — this workflow works better with subagents", then do each step yourself in this
> session, keeping the order, the gates and the report.

Role references repeat the fallback in one line. Signal, never stop — the operator's decision.

### 6.6 Workflows: what exists, and what is left

The inventory, taken before writing anything:

| workflow | where it lives | what it already does |
|---|---|---|
| `backlog-sweep` | `skills/` | one card per fresh session, a slot refilled as it frees |
| `hardening-pass` | `skills/` | reads a repository, files cards, changes nothing |
| `task-workflow` | `skills/`, order printed by `vk workflow` | read, claim, plan, build, hand over one card |
| the coding spine | superpowers | brainstorm, plan, TDD, review loop, verify, finish |
| the security pass | `security-audit` | the reading and its budget |

Version 1 therefore writes **no new workflow skill**. `deliver-a-task`, `fix-a-defect` and
`review-and-ship` are dropped: each restates a superpowers skill, and `commands/review.md` and
`commands/ship.md` already are the entry points. They get aligned with the adapter pages, not
replaced.

What version 1 writes instead:

| deliverable | why it is not already done |
|---|---|
| `skills/dispatch-roles/` | superpowers ships no agents; the verbs, the role table and the native rule have no home |
| `agents/*.md` and `adapters/*.md` | every harness's agent file is harness-specific; nobody wrote ours |
| `docs/workflows/*` | a catalogue view of the workflows that exist, with a graph each |
| the README | humans first, agents second, and the dependencies stated |

A **workflow page** is a table (step · role · skill it loads · gate · artifact) plus a **flow graph**
and nothing else. It carries no prompt text and no guidance: those live in the skill the step names,
which keeps one copy. A page that repeated the prompts would be the drift anti-goal wearing a hat.

The board, the worktree and the memory summary are **instance** steps: the page marks them
"instance" and links to the instance's `AGENTS.md`. A step may name a dependency skill this
repository does not ship; when it is missing on a harness, the step says so in one line and runs on
its prompt alone.

### 6.7 Personal data: where it lives

The operator's answer to the three tests settles it: no second project reads it, it changes faster
than the repository, and it must be private. So:

- **The project owns the data it produces.** Analytics belong in `creator`, next to the script that
  fetches them.
- **Slow, private documents may be committed** in a private repository: `brand/voice.md`, a resume,
  a bio.
- **Numbers are fetched, not committed.** `analytics/data/*.csv` is git-ignored and regenerated;
  what a skill reads is the derived summary (`analytics/context.md`) with its snapshot date, which
  records the conclusion, not the rows.
- **A shared skill never carries a personal path.** `annex-posts` naming
  `/home/vsynthese/projets/scripts/creator/...` is the defect to fix: the path belongs in the
  instance's `AGENTS.md` or a wrapper skill in the overlay. This is the migration already tracked by
  the README.

### 6.8 What moves out of the instance's `opencode.jsonc`

The role bodies move here; the instance keeps `model`, the permission lists, `steps` and `hidden`,
keyed by the same id. OpenCode merges a Markdown agent file with an `agents.<id>` entry when the ids
match, so the current pins survive. Instance-only agents (`build`, `plan`, `sweeper`, `controller`)
stay in the instance.

The migration must not change the effective order of any permission list: those lists encode
incidents, and the regression test in 9.4 compares the effective rules, not just the ids.

## 7. Support tiers and the matrix

| harness | skills path | agent file | dispatch | nesting | tier |
|---|---|---|---|---|---|
| OpenCode | `.opencode/skills`, `~/.config/opencode/skills` | `.opencode/agents/<id>.md` | `subagent` | no | 1 |
| Claude Code | `.claude/skills`, `~/.claude/skills` | `.claude/agents/<id>.md` | `Agent` | yes | 1 |
| Cursor | `.cursor/skills`, `~/.cursor/skills` | `.cursor/agents/<id>.md` | automatic / explicit | unknown | 1 |
| Copilot CLI | `.github/skills`, `~/.copilot/skills` | `.github/agents/<id>.agent.md` | delegated agent | unknown | 1 |
| Gemini CLI | `.gemini/skills`, `~/.gemini/skills` | `.gemini/agents/<id>.md` | `invoke_agent` | no | 1 |
| Antigravity | plugin `skills/` | plugin `agents/<id>.md` | `invoke_subagent` | unknown | 1 |
| Codex | `.agents/skills`, `~/.agents/skills` | `~/.codex/agents/` (format unverified) | `spawn_agent` | unknown | 2 |
| Amp | `.agents/skills`, `~/.config/agents/skills` | none (plugins) | `Task` | unknown | 2 |
| Zed | `.agents/skills`, `~/.agents/skills` | none | `spawn_agent` | unknown | 2 |
| pi | `.pi/skills`, `~/.agents/skills` | none in core | extension only | n/a | 2 |
| Windsurf | `.agents/skills`, `~/.config/devin/skills` | plugin subagents (unverified) | UI-managed | unknown | 2 |
| Hermes | plugin skills | none | `delegate_task` | unknown | 2 |
| Muse | `.agents/skills`, `~/.agents/skills` | `--agents` JSON or Markdown | native | yes | 2 |
| Aider | conventions file only | none | none | n/a | 3 |

**Tier 1** gets a pointer file, an adapter page and an acceptance test. **Tier 2** gets an adapter
page and native mode. **Tier 3** gets the skills and native mode, and the docs say so.

A tier is the support this repository commits to; it is not a claim that the test has run. Every
table therefore carries a second column, "proven here", and a page keeps "unverified here" until the
acceptance run is recorded in a pull request.

Codex is tier 2 until its agent file format is verified. Only OpenCode, Claude Code and Codex are
installed on this machine, so only those can pass a test in v1; the rest are written from their docs
and marked "unverified here".

## 8. Documentation

| page | kind | what proves it |
|---|---|---|
| `README.md` | presentation, in two parts: **For humans** (what it is, install, first run, update, the catalogue pointer) then **For agents** (the skills root, the action vocabulary, the dispatch rule, the dependencies) | a reader who has never seen OpenCode can install it; an agent can find the vocabulary in one screen |
| `docs/skills/index.md` | reference catalogue: name, when to use, shipped here or a dependency | every directory in `skills/` and every dependency appears once |
| `docs/workflows/index.md` | reference: one line per workflow, and who owns it | each linked page exists |
| `docs/workflows/<name>.md` | how-to: step table, flow graph, gates, the native line | every step names an existing skill or role; the graph matches the table; no step restates its guidance |
| `docs/harnesses/index.md` | reference: the matrix and each tier, linking to the adapter pages | one row per adapter page, no row without a source |
| `adapters/<harness>.md` | how-to: install, the verb table, what does not work (this page *is* the harness page, so no fact is written twice) | covers every action in 6.2 or says "none" |

Pages render on GitHub and are read raw by an agent: blockquotes, no `!!!` admonitions, relative
links inside `docs/`. The instance's site adds its own nav; this repository has none.

### The flow graph

Every workflow page carries one `mermaid` graph, rendered by GitHub. It is a map, not a decision
tree: nodes are the steps, the role each dispatches and the skill it loads; the edge label is the
gate; each role node states its goal.

```mermaid
flowchart TD
  S[Session<br/>one card] -->|read + claim| P[step 1<br/>plan]
  P -->|plan approved| I[<b>implementer</b><br/>goal: one task, tested, committed]
  I -->|commit + report| R[<b>reviewer</b><br/>goal: findings by severity]
  R -->|no blocking finding| I
  R -->|branch done| F[<b>reviewer-deep</b><br/>goal: whole-branch review]
  F -->|approved| H[instance: handover]
  I -. loads .-> SK1[test-driven-development]
  R -. loads .-> SK2[requesting-code-review]
```

The graph and the table are checked against each other: a node naming a role or a skill that does
not exist is a defect, and so is a step in the table with no node.

## 9. Verification

1. `node --test` — every pointer in `adapters/*.md` carries the pointer line and no role body; the
   `agents/` pointers carry no instructions.
2. `mkdocs`-free: every relative link under `docs/` resolves on disk, and every workflow page's
   mermaid block names only roles and skills that exist in the repository.
3. **Acceptance test per installed tier-1 harness** (OpenCode, Claude Code), transcript kept: fresh
   session, ask for a small task, confirm the matching workflow triggers and the first dispatch
   names the role the workflow names.
4. **OpenCode regression**: the migrated ids resolve, and one dispatched `reviewer` keeps its
   read-only surface and its model pin; the effective permission rules are unchanged.
5. **Native mode**: one tier-2/3 harness — the same prompt prints the signal line once and the steps
   run in one session.

## 10. Risks

- **Drift between the role reference and a pointer.** Guarded by the pointer rule and test 9.1.
- **A permission list changed by the migration.** Guarded by test 9.4, which compares effective
  rules.
- **A harness changes its format.** One Markdown page, one edit.
- **Nested dispatch.** Never designed in; `may-dispatch: false` and the workflow pages are the guards.
- **Unverified harness facts.** They are marked; tier 1 is claimed only after a passing test.
- **The stale `develop` text.** README and `AGENTS.md` describe a branch the remote does not have;
  the change corrects both, and the pull request targets `main`.

## 11. What is left to the builder

- The role list — proposed: `explore`, `general`, `implementer`, `implementer-deep`, `reviewer`,
  `reviewer-deep`, `auditor`, `critic`, `axis-reader`; drop any no workflow dispatches.
- The exact wording of the native-mode signal line.
- Which workflow pages v1 writes: `backlog-sweep`, `hardening-pass`, `task-workflow`, and the coding
  spine; the security pass gets a page only if it gets a workflow entry point.
- The order of the pull requests: roles and adapters first, then the docs, then the README.
