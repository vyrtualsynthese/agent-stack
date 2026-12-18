# Task workflow

> **In one line.** The order of one card from reading it through claim, plan, build, checks and
> handover.
>
> **Use it when** you are working a technical task handed over as a Vikunja card URL or name, or
> checking which stop and gate belongs to each step · **Verified** 2026-12-18 · **Kind:** how-to
>
> **Sources** `skills/task-workflow/SKILL.md`, `skills/vikunja-board/SKILL.md`,
> `skills/dispatch-roles/SKILL.md`

One card, from reading it to handing it back. The order, the stops and the claim comment are the
`task-workflow` skill and the board rules; this page is its shape.

> **Capability check.** Dispatch a role when this harness has one. No dispatcher? Say
> "running inline" once, then run the step inline — see `dispatch-roles` § When there is no
> dispatcher.

## Steps

| step | skill it loads | gate | artifact | role |
|---|---|---|---|---|
| 1 | `task-workflow` | every prerequisite is checked against something real | the prerequisite line of the claim | `explore` |
| 2 | `writing-plans` | the operator approves the plan | the plan, one task at a time | `explore` |
| 3 | `test-driven-development` | the failing test was watched failing, then the suite passes | one commit | `implementer` |
| 4 | `requesting-code-review` | no blocking finding is left open | findings by severity | `reviewer` |
| 5 | `security-audit` | the reading is done, or the handover says why it was not | surfaces, controls, candidates, not read | `auditor` |
| 6 | `verification-before-completion` | the tree as committed passes, and the claim has evidence | the verification output | `implementer` |
| 7 | `requesting-code-review` | the branch holds together against its spec | a whole-branch verdict | `reviewer-deep` |
| 8 | `github-remote` | the pull request targets `main` and its checks are green | the pull request | `implementer` |

## Flow

```mermaid
flowchart TD
  C[card<br/>read, claim instance] -->|prerequisite checked| E[<b>explore</b><br/>goal: prerequisites, checked for real]
  E -->|plan approved| P[<b>explore</b><br/>goal: a plan the operator can approve]
  P -->|plan approved| I[<b>implementer</b><br/>goal: one commit, tests green]
  I -->|commit and suite green| R[<b>reviewer</b><br/>goal: findings by severity]
  R -->|blocking finding| I
  R -->|no blocking finding| A[<b>auditor</b><br/>goal: surfaces, controls, candidates, not read]
  A -->|reading done| V[<b>implementer</b><br/>goal: verification on the actual tree]
  V -->|tree passes| D[<b>reviewer-deep</b><br/>goal: whole-branch verdict]
  D -->|spec and code agree| H[<b>implementer</b><br/>goal: pull request, checks green]
  H -->|checks green| Z[instance: handover<br/>move the card, write the memory]
  subgraph loaded [skills this procedure loads]
    SK1[task-workflow]
    SK2[writing-plans]
    SK3[test-driven-development]
    SK4[requesting-code-review]
    SK5[security-audit]
    SK6[verification-before-completion]
    SK7[github-remote]
  end
```

## The stops

The procedure stops where the skill says it stops: at an unmet prerequisite, at a plan nobody approved,
and at a handover. It never moves the card to `Done` — that is the operator's.

## When there is no dispatcher

One session does every step in the same order, and it still stops at each gate: the plan is still
approved before code, the review still happens before the handover, and the verification still runs
on the actual tree.

## Instance steps

The claim, the moves, the memory summary, the pull request and the reading rule for large files are
named by the instance's `AGENTS.md`, which supplies their commands and paths.

## The close

At the handover the session runs `task-workflow`'s self-review: what made this hard, wrong or slow,
where the task spent the most steps or tokens, and what would be done differently next time. It
writes the `Improvements:` line in the same comment as the PR and card links, pairing the
observation with one concrete solution or improvement offer. When an answer offers an improvement,
it files or updates a `task` card on the board of the project that owns it — another project's board
when that is where the rule, skill, agent or tool lives — in `Backlog` when the work is clear and in
`Idea` when it still needs refinement.
