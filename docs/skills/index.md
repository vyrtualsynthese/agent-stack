# Skills

A skill is a directory holding a `SKILL.md`. The harness reads its frontmatter `description` and
loads the body when the description matches what the session is doing. `SKILL.md` is the only index:
there is no README beside a skill, because the description is the routing key and a second copy of it
is a second thing to drift.

This page is the human reading of those descriptions. When one disagrees with a `SKILL.md`, the
skill wins.

## Shipped here

| skill | when to use |
|---|---|
| `annex-posts` | Use when writing the copy that goes around a video or stream on Discord, TikTok, Instagram or X: clip captions, stream announcements, guide posts, "what do I post tonight", "write the TikTok caption", reposting a clip, or promoting a video outside YouTube and Twitch. |
| `backlog-sweep` *(harness-coupled)* | Use when the operator says "sweep the backlog", "work the backlog", "clear the backlog" or asks for several sessions to work cards at once — the driver's order for running as many card sessions as the operator names, handing each card to a fresh session, refilling a slot as it frees, and what the driver may not do. |
| `dispatch-roles` | Use when a workflow hands a step to a subagent, when a role must be run on a harness whose tool names differ, or when a step cannot be dispatched at all — the action vocabulary, the role table, the pointer rule and the native-mode fallback. |
| `documentation` | Use when a page or a runbook is created or rewritten: a new page under `docs/`, a README that grew past a quick start, a procedure nobody has run yet, a reference table, an explanation of why something is shaped this way. Also use when a page's subject has gone, or when a page reads well and tells the reader nothing. |
| `github-remote` | Use when reading or writing GitHub from a session — a file, commit, branch or pull request that is not in the local checkout, opening or updating a pull request, reading its diff or checks, or a workflow run and its logs. |
| `hardening-pass` *(harness-coupled)* | Use when the operator asks for a hardening pass, a step back to sweep the accumulated debt, a refactor, optimisation, documentation or board review of a repository, or says "what did we leave behind". |
| `logseq-notes` | Use when the user asks you to check their Logseq notes for project context, past decisions, trade-offs, or background on the task at hand. |
| `site-design` | Fires before creating a page, or writing new CSS for one. The look is already decided: five colours, one type scale (the set of font sizes), one page shape, carried in `tokens.css` beside this skill. Start from it instead of inventing, and stop rather than add a colour or a shadow the tokens do not have. |
| `solution-first` | Fires when a session is about to recommend or build something for a need: a new tool, service, product, dependency, product dependency, service account, licence, alert route, exporter, a design of its own where software already exists for it, or a script, module or helper where the stack or a maintained library already does it. Also fires when a plan is being shaped, before the plan is written, and when a question starts "how should I do X" or "what should I use". |
| `task-workflow` | Use when the operator hands over a technical task by pasting a Vikunja card URL or naming a card to work on — the standard order for reading it, checking its prerequisites, claiming it, planning it, building it and handing it back, with the stop at each step. |
| `vikunja-board` | Use when reading or writing the Vikunja task board — listing cards, filing a task, moving it between columns, changing its fields, relating it, labelling it, freezing or thawing it, gating it on a condition it waits to be re-checked, handing it over, ordering it, or running its audit — through `vk` or the REST API, and when a call answers 405, 422 or "unexpected additional properties". |

Two rows are marked *harness-coupled*: the launch line they contain is this instance's own runner,
and they say so at the top. Their order, gates and card rules are portable.

Each lives at `skills/<name>/SKILL.md`. `dispatch-roles` also carries the role references in
`skills/dispatch-roles/references/`; they are subagent contracts, not skills, and are listed in that
skill rather than here.

## Depended on

These are installed beside the stack, not shipped in it. A workflow names the one it needs; nothing
here restates what they say.

| dependency | owns | where it comes from |
|---|---|---|
| `superpowers` | brainstorming, writing plans, test-driven development, the review loop, verification, finishing a branch | a plugin; the skills are plain Markdown |
| `security-audit` | every security reading, its profiles and its budget | cloned at a pinned commit by the instance |
| `modern-web-guidance` | every browser-facing rule: HTML, CSS, client-side JavaScript, accessibility, performance | copied into the instance's overlay |

The [workflows](../workflows/index.md) page names which of these each step loads.
