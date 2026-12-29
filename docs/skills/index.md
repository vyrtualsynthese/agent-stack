# Skills

> **In one line.** The human map of every skill shipped here, with its scope marker and a
> plain-words reminder of when to load it, pointing at each `SKILL.md` for the routing description.
>
> **Use it when** you are choosing a skill, checking whether this repository ships it, or confirming
> which dependencies sit beside the stack · **Verified** 2026-12-18 · **Kind:** reference
>
> **Sources** `skills/`, `skills/dispatch-roles/references/`

A skill is a directory holding a `SKILL.md`. The harness reads its frontmatter `description` and
loads the body when the description matches what the session is doing. `SKILL.md` is the only index:
there is no README beside a skill, because the description is the routing key and a second copy of it
is a second thing to drift.

This page is a human map of the skills shipped here: each row names the skill, carries its scope
marker and gives a plain-words reminder of when to load it. It does not copy the descriptions. Read
the `description` in `skills/<name>/SKILL.md` for the routing key; when a row and a `SKILL.md`
disagree, the skill wins.

## Shipped here

| skill | load it when |
|---|---|
| `annex-posts` *(project-scoped)* | Writing the caption or announcement around a clip or stream for Discord, TikTok, Instagram or X. |
| `audio-director` *(project-scoped)* | Choosing, licensing, mixing or setting the channel's audio — music, game sound, alert stings, effects, microphone chain, OBS routing or loudness. |
| `channel-manager` *(project-scoped)* | Answering about a YouTube or Twitch channel's growth, views, titles, thumbnails, format, posting cadence or analytics. |
| `chart-rebuild` *(project-scoped)* | Building or repairing a hand-maintained Helm chart to the repo's chart contract, not a vendored chart. |
| `community-manager` *(project-scoped)* | Running or reviewing a Discord server: onboarding, roles, moderation, events, activity and member engagement. |
| `designer` *(project-scoped)* | Making, briefing or reviewing channel graphics such as thumbnails, banners, panels and covers, or prompting an image generator for them. |
| `dispatch-roles` | A procedure hands a step to a subagent, a harness names actions differently, or the step cannot be dispatched and the native fallback must run. |
| `documentation` | Creating or rewriting a docs page, runbook, reference table or explanation, or an existing page no longer answers its reader. |
| `github-remote` | Reading or changing GitHub outside the local checkout — files, commits, branches, pull requests, checks, workflow logs. |
| `hardening-pass` *(harness-coupled)* | The operator asks for a hardening pass or a sweep of a repository: board tidy-up, refactor, optimisation, docs or security review. |
| `logseq-notes` | Context is needed from the user's Logseq notes — past decisions, trade-offs or background. |
| `motion-director` *(project-scoped)* | Deciding or designing channel motion — looping OBS scene art, start/end screens, animated backdrops, transitions, stingers and intros — with timing, loops, encoding and reduced motion. |
| `observability-and-alerting` *(project-scoped)* | Keeping a dashboard or alert useful — Grafana panels, Prometheus or Loki queries, alert rules, where they page, or a panel nobody can read. |
| `paperless` | Finding, filing, tagging or cleaning up documents in Paperless-ngx, or changing its tags, correspondents, types, custom fields, workflows, saved views or share links. |
| `site-design` | A page or its new CSS must take the shared look from the tokens. |
| `skill-authoring` | Writing or changing a `SKILL.md`, its frontmatter, description or references, or the test that proves it works. |
| `solution-first` | Before adopting or recommending a tool, dependency, licence, service account, alert route or exporter, or choosing one in a design. |
| `task-workflow` | The operator hands over a technical task through a Vikunja card URL or name — read, prerequisites, claim, plan, build, hand back. |
| `vikunja-board` | Reading or writing the Vikunja board through REST v2 — cards, moves, comments, labels, relations, waiting or frozen, handover, audit — or a call answers 405/422 or Markdown landed literal. |
| `web-design-reviewer` | Inspecting a running website's visual design, layout, responsiveness, accessibility or interaction usability, or before calling front-end work done. |
| `workflow-review` | Asked to review recent sessions for workflow cost or repeated work, or to turn repeated findings into improvement cards. |

One row is marked *harness-coupled*: the launch line it contains is this instance's own runner,
and it says so at the top. Its order, gates and card rules are portable.

Eight rows are marked *project-scoped*: the skill is shipped here, but it only makes sense inside one
project, and that project loads it from this tree rather than keeping a copy. Which project is
declared by the instance, not here. Each project's own data — brand rules, thresholds, the chart
contract, the observability conventions — stays in that project, and the skill reads it there.

Each lives at `skills/<name>/SKILL.md`. `dispatch-roles` also carries the role references in
`skills/dispatch-roles/references/`; they are subagent contracts, not skills, and are listed in that
skill rather than here.

## Depended on

These are installed beside the stack, not shipped in it. A procedure names the one it needs; nothing
here restates what they say.

| dependency | owns | where it comes from |
|---|---|---|
| `superpowers` | brainstorming, writing plans, test-driven development, the review loop, verification, finishing a branch | a plugin; the skills are plain Markdown |
| `security-audit` | every security reading, its profiles and its budget | cloned at a pinned commit by the instance |
| `modern-web-guidance` | every browser-facing rule: HTML, CSS, client-side JavaScript, accessibility, performance | copied into the instance's overlay |
| `find-skills` | whether an external skill already exists for a need: the `skills find <need>` search over the skills.sh index | shipped by `vercel-labs/skills`, cloned at a pinned commit by the instance |

`skill-authoring` loads `solution-first` and `find-skills` at its first step and `writing-skills` at
steps 2 to 4; they are the `solution-first`, `find-skills` and `superpowers` entries above. The table lists plugins, so the per-skill
dependency is stated here.

The [procedures](../workflows/index.md) page names which of these each step loads.

The control-arm comparison of `skill-authoring` itself — baseline transcript, comparison row and
role-call count — is in [the control arm](skill-authoring-control-arm.md).
