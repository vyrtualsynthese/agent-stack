# Task workflow

One card, from reading it to handing it back. The order, the stops and the claim comment are the
`task-workflow` skill and the board rules; this page is its shape.

> **Capability check.** Dispatch a role when this harness has one. When it does not, say once
> "running inline — this workflow works better with subagents", then do each step yourself in this
> session, keeping the order, the gates and the report.

## Steps

| step | skill it loads | gate | role |
|---|---|---|---|
| 1 | `task-workflow` | every prerequisite is checked against something real, not asserted | `explore` |
| 2 | `writing-plans` | the plan is approved by the operator | `explore` |
| 3 | `test-driven-development` | the failing test was watched failing, then the full suite passes | `implementer` |
| 4 | `requesting-code-review` | no blocking finding is left open | `reviewer` |
| 5 | `security-audit` | the reading is done, or the handover says why it was not | `auditor` |
| 6 | `verification-before-completion` | the whole branch holds together against its spec | `reviewer-deep` |
| 7 | `github-remote` | the pull request targets `main` and the checks are green | `implementer` |

## Flow

```mermaid
flowchart TD
  C[card<br/>read + claim instance] -->|claimed| E[<b>explore</b><br/>goal: prerequisites, checked for real]
  E -->|all met| P[<b>explore</b><br/>goal: a plan the operator can approve]
  P -->|plan approved| I[<b>implementer</b><br/>goal: one commit, tests green]
  I -->|commit + report| R[<b>reviewer</b><br/>goal: findings by severity]
  R -->|blocking finding| I
  R -->|no blocking finding| A[<b>auditor</b><br/>goal: surfaces, controls, candidates, not read]
  A -->|reading done| D[<b>reviewer-deep</b><br/>goal: whole-branch verdict]
  D -->|approved| H[<b>implementer</b><br/>goal: pull request, checks green]
  H -->|pull request open| Z[instance: handover<br/>move the card, write the memory]
```

## The stops

The workflow stops where the skill says it stops: at an unmet prerequisite, at a plan nobody approved,
and at a handover. It never moves the card to `Done` — that is the operator's.

## When there is no dispatcher

One session does every step in the same order, and it still stops at each gate: the plan is still
approved before code, the review still happens before the handover, and the verification still runs
on the actual tree.

## Instance steps

The claim, the moves, the memory summary and the pull request are the instance's. See the instance's
`AGENTS.md`.
