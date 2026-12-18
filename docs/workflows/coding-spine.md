# Coding spine

> **In one line.** The portable order for one change: brainstorm, plan, build test-first, review,
> read for security, verify, whole-branch review and finish the branch.
>
> **Use it when** you are making a code, config or document change that does not need a board
> card's own procedure, and want the order and the gates · **Verified** 2026-12-18 ·
> **Kind:** how-to
>
> **Sources** `docs/workflows/index.md`, `skills/dispatch-roles/SKILL.md`

The part of a change that is the same whether or not a card exists: understand the problem, plan it,
build it test-first, review it, read it for security, verify it, finish the branch. Every coding
step here belongs to superpowers and the security reading to `security-audit`; this page only says
the order and who does what.

> **Capability check.** Dispatch a role when this harness has one. When it does not, say once
> "running inline — this procedure works better with subagents", then do each step yourself in this
> session, keeping the order, the gates and the report.

## Steps

| step | skill it loads | gate | artifact | role |
|---|---|---|---|---|
| 1 | `brainstorming` | the operator agrees on what is being built, before a line of code | the agreed problem | `explore` |
| 2 | `writing-plans` | the plan names each file, the test that proves it and the commit | the plan | `explore` |
| 3 | `test-driven-development` | the test was watched failing, then the full suite passes | one commit | `implementer` |
| 4 | `requesting-code-review` | no blocking finding is left open | findings by severity | `reviewer` |
| 5 | `security-audit` | the reading is done, or the handover says why it was not | surfaces, controls, candidates, not read | `auditor` |
| 6 | `verification-before-completion` | the tree as committed passes, and the claim has evidence | the verification output | `implementer` |
| 7 | `requesting-code-review` | the branch holds together against its spec | a whole-branch verdict | `reviewer-deep` |
| 8 | `finishing-a-development-branch` | the branch is rebased, pushed and has its pull request | the pull request | `implementer` |

## Flow

```mermaid
flowchart TD
  B[the need<br/>stated in plain words] -->|scope agreed| E[<b>explore</b><br/>goal: what exists, what is missing]
  E -->|facts, not guesses| P[<b>explore</b><br/>goal: a plan an outsider can execute]
  P -->|plan approved| I[<b>implementer</b><br/>goal: one task, failing test first]
  I -->|commit and suite green| R[<b>reviewer</b><br/>goal: findings by severity]
  R -->|blocking finding| I
  R -->|no blocking finding| A[<b>auditor</b><br/>goal: surfaces, controls, candidates, not read]
  A -->|reading done| V[<b>implementer</b><br/>goal: verification on the actual tree]
  V -->|tree passes| D[<b>reviewer-deep</b><br/>goal: does the branch hold against its spec]
  D -->|approved| F[<b>implementer</b><br/>goal: rebased, pushed, pull request open]
  I -. loads .-> SK3
  R -. loads .-> SK4
  A -. loads .-> SK5
  V -. loads .-> SK6
  subgraph loaded [skills this procedure loads]
    SK1[brainstorming]
    SK2[writing-plans]
    SK3[test-driven-development]
    SK4[requesting-code-review]
    SK5[security-audit]
    SK6[verification-before-completion]
    SK7[finishing-a-development-branch]
  end
```

## What this page does not do

It carries no prompt and no rule of its own. Brainstorming, the plan format, the TDD cycle and the
review loop are superpowers' skills; load them, do not restate them. When one of them is not
installed, the step runs on its own and says which skill was missing.

## When there is no dispatcher

One session does every step in the same order, and keeps the gates: no code before an agreed scope,
no commit before a failing test, no handover before a review, a security reading and a verification
on the actual tree.
