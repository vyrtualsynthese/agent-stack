# Skill-authoring control arm

> **In one line.** The comparison run that shows `skill-authoring` beating a no-skill baseline on a
> small plain skill, with both arms' costs and checks recorded.
>
> **Use it when** you want the evidence behind `skill-authoring`'s place or a specimen of the
> control-arm comparison it asks for · **Verified** 2026-12-18 · **Kind:** record
>
> **Sources** `skills/skill-authoring/SKILL.md`,
> `docs/skills/skill-authoring-control-arm-baseline.md`

The comparison `skill-authoring`'s "Before you ship" list asks for: an agent given the authoring
task without the skill against one with it. This is that run, done 2026-12-18 on OpenCode with two
fresh `general` subagents, model `gateway/general`, same task with prompts differing only in the
skill.

## Task

Author a small plain skill, `git-tidy`: when a session hands off a feature branch, review the
branch history, fold fixup and WIP commits, rewrite subjects as imperative Gitmoji-prefixed
messages, and verify before the push without force-pushing a shared branch. Each arm wrote one
`SKILL.md` and one `catalogue-row.md` in its own scratch directory; neither touched the repository.

- **Control arm** (`ses_d75a390c9ffeOkVkWq07Umwozs`): no skill pasted, and told not to consult
  `skills/skill-authoring/`.
- **House arm** (`ses_d75a390c9ffdobNf3uf4w2IEEi`): the full `skills/skill-authoring/SKILL.md`
  pasted, with the path to its references.

## Comparison

| check (from `skill-authoring`'s contract) | control — no skill | house — `skill-authoring` |
|---|---|---|
| name matches directory, frontmatter, size, no tool names, no personal path, no README | pass — 89 lines | pass — 76 lines |
| `description` carries when to use, not the workflow | fail — lists folding, rewriting and verifying as trigger text | pass — states the trigger conditions and "when asked to tidy…" |
| catalogue row is the description, copied verbatim | fail — paraphrased ("safely rewritten — never force-pushing…") | pass — row equals the description character for character |
| cost on the same task and model | $0.0105; 33,998 in / 1,647 out tokens, 118,336 cache read | $0.0205; 54,259 in / 2,123 out tokens, 247,040 cache read (input includes the pasted skill body) |

The baseline got the contract wrong on two points the skill states directly; the house arm passed
the whole contract check. No candidate arm ran (the stack's skills and superpowers'
`finishing-a-development-branch` cover the merge decision, not history rewriting), so the house
arm only had to beat the control arm; the house cost is recorded, not gated against a candidate.
`skill-authoring` earned its place on this task, so no change to the skill came out of the run.

## House arm output

Description:

> Use when a session is about to hand off a feature branch — before the push or the pull request —
> and its history carries fixup or WIP commits, one logical change split over several commits, or
> subject lines that are not imperative Gitmoji-prefixed messages. Also use when asked to tidy,
> squash or clean up a branch's history before it merges. Never rewrites commits already on the
> remote.

Catalogue row (`| \`git-tidy\` | <description> |`):

> | `git-tidy` | Use when a session is about to hand off a feature branch — before the push or the pull request — and its history carries fixup or WIP commits, one logical change split over several commits, or subject lines that are not imperative Gitmoji-prefixed messages. Also use when asked to tidy, squash or clean up a branch's history before it merges. Never rewrites commits already on the remote. |

## Budget

`skill-authoring`'s § Budget sets a plain-skill authoring run at one role call — the control arm.
This card dispatched two fresh `general` calls: the control arm is the one budgeted call (1 of 1,
within budget), and the house comparison arm is the extra call this verification card asked for. An
authoring run's house arm is normally the session itself, not a role call, so no authoring run went
over its count; the card spent 2 `general` dispatches in total for the comparison. Step 1's look
named no candidate to adopt, so no candidate arm was dispatched.

## Transcripts

- Baseline transcript: [skill-authoring-control-arm-baseline.md](skill-authoring-control-arm-baseline.md)
  (paths normalised to `<worktree>` and `~`).
- House arm: `ses_d75a390c9ffdobNf3uf4w2IEEi`, kept in the session store.
