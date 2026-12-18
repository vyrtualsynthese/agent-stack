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
| `audio-director` *(project-scoped)* | Use when choosing, creating, mixing or configuring audio for a Twitch or YouTube channel: background music, game soundtracks, alert stings, sound effects, microphone chains, OBS routing, loudness, recording settings, or copyright and ToS questions about music on stream, VOD, Shorts, TikTok and Instagram. |
| `channel-manager` | Use when asked about a YouTube or Twitch channel: growth, subscribers, views, views dropping, Shorts, thumbnails, titles, posting cadence, livestream format, whether to publish something, content strategy, planning the month, or any request to analyse channel analytics. Also use when such a question arrives from outside the project. |
| `chart-rebuild` *(project-scoped)* | Use when rebuilding or aligning a hand-maintained Helm chart — an app stuck Pending on a claim its chart never creates, wrong Service port, missing probes or memory limits, boilerplate Chart.yaml, or a chart that predates the contract. Covers charts that are not vendored. |
| `community-manager` *(project-scoped)* | Use when asked about a Discord server or community: keeping it active, a quiet server, onboarding, channel or role structure, moderation and rules, welcome flow, events, member engagement, or reviewing the community's health. Covers Discord community management for the creator's server; not YouTube or Twitch analytics or post copy. |
| `designer` *(project-scoped)* | Use when creating, briefing, or reviewing static graphics for a Twitch or YouTube channel — thumbnails, Shorts covers, stream panels, offline screens, banners, profile art — or when writing an image-generation prompt for creator content. |
| `dispatch-roles` | Use when a workflow hands a step to a subagent, when a role must be run on a harness whose tool names differ, or when a step cannot be dispatched at all — the action vocabulary, the role table, the pointer rule and the native-mode fallback. |
| `documentation` | Use when a page or a runbook is created or rewritten: a new page under `docs/`, a README that grew past a quick start, a procedure nobody has run yet, a reference table, an explanation of why something is shaped this way. Also use when a page's subject has gone, or when a page reads well and tells the reader nothing. |
| `github-remote` | Use when reading or writing GitHub from a session — a file, commit, branch or pull request that is not in the local checkout, opening or updating a pull request, reading its diff or checks, or a workflow run and its logs |
| `hardening-pass` *(harness-coupled)* | Use when the operator asks for a hardening pass, a step back to sweep the accumulated debt, a board tidy-up, a refactor, optimisation, documentation or security review of a repository, or says "what did we leave behind" |
| `logseq-notes` | Use when the user asks you to check their Logseq notes for project context, past decisions, trade-offs, or background on the task at hand |
| `motion-director` *(project-scoped)* | Use when something on a Twitch or YouTube channel should move, or when deciding whether it should move at all: OBS scene loops, start and end screens, animated plates, looping backdrops, or a request for a transition, stinger or intro. Covers timing, easing, loop seams, encoding for OBS, banding, and reduced motion. |
| `observability-and-alerting` *(project-scoped)* | Use when building or fixing Grafana dashboards, Prometheus or Loki queries, alert rules, notification routing or SLO alerts — designing a view for a screen or wall display, choosing thresholds, making an alert actionable, or working out why a panel is empty, misleading, noisy or unreadable. |
| `site-design` | Fires before creating a page, or writing new CSS for one. The look is already decided: five colours, one type scale (the set of font sizes), one page shape, carried in `tokens.css` beside this skill. Start from it instead of inventing, and stop rather than add a colour or a shadow the tokens do not have. Do NOT fire for copy edits, backend code, build tooling or infra changes, and do not restyle a page that already has a stylesheet of its own. |
| `web-design-reviewer` | This skill enables visual inspection of websites running locally or remotely to identify and fix design issues. Triggers on requests like "review website design", "check the UI", "fix the layout", "find design problems", before calling front-end work complete, or after a readability or UI/UX complaint. Detects issues with responsive design, accessibility, visual consistency, and layout breakage, then performs fixes at the source code level. |
| `skill-authoring` | Use when writing a new skill or changing an existing one — its SKILL.md body, frontmatter, description, reference files, or the test that proves it works — whether the skill is a plain skill, a procedure that orders several skills and roles, or a skill for another harness that reads the Agent Skills layout. |
| `solution-first` | Fires when a session is about to recommend or build something for a need: a new tool, service, product, dependency, product dependency, service account, licence, alert route, exporter, a design of its own where software already exists for it, or a script, module or helper where the stack or a maintained library already does it. Also fires when a plan is being shaped, before the plan is written, and when a question starts "how should I do X" or "what should I use". Do NOT fire for a bug fix, a refactor, a configuration change, or a version bump inside what the stack already runs. |
| `task-workflow` | Use when the operator hands over a technical task by pasting a Vikunja card URL or naming a card to work on — the standard order for reading it, checking its prerequisites, claiming it, planning it, building it and handing it back, with the stop at each step |
| `vikunja-board` | Use when reading or writing the Vikunja task board — listing cards, filing a task, moving it between columns, changing its fields, relating it, labelling it, freezing or thawing it, gating it on a condition it waits to be re-checked, handing it over, ordering it, or running its audit — through the REST API, and when a call answers 405, 422 or "unexpected additional properties", or a Markdown description or comment landed as literal text |
| `workflow-review` | Use when asked to review recent agent sessions for workflow cost or improvement ideas — which steps and skills spend the most time and tokens, which work repeats, or what the stack should change next; sweeps several sessions and files improvement cards. |

Two rows are marked *harness-coupled*: the launch line they contain is this instance's own runner,
and they say so at the top. Their order, gates and card rules are portable.

Six rows are marked *project-scoped*: the skill is shipped here, but it only makes sense inside one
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

`skill-authoring` loads `solution-first` at its first step and `writing-skills` at steps 2 to 4; both
are the `solution-first` and `superpowers` entries above. The table lists plugins, so the per-skill
dependency is stated here.

The [procedures](../workflows/index.md) page names which of these each step loads.

The control-arm comparison of `skill-authoring` itself — baseline transcript, comparison row and
role-call count — is in [the control arm](skill-authoring-control-arm.md).
