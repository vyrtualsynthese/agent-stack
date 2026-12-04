# Coding spine

The part of a change that is the same whether or not a card exists: understand the problem, plan it,
build it test-first, review it, verify it, finish the branch. Every step here belongs to superpowers;
this page only says the order and who does what.

> **Capability check.** Dispatch a role when this harness has one. When it does not, say once
> "running inline — this workflow works better with subagents", then do each step yourself in this
> session, keeping the order, the gates and the report.

## Steps

| step | skill it loads | gate | role |
|---|---|---|---|
| 1 | `brainstorming` | the operator agrees on what is being built, before a line of code | `explore` |
| 2 | `writing-plans` | the plan names each file, the test that proves it and the commit | `explore` |
| 3 | `test-driven-development` | the test was watched failing, then the full suite passes | `implementer` |
| 4 | `requesting-code-review` | no blocking finding is left open | `reviewer` |
| 5 | `verification-before-completion` | the tree as committed passes, and the claim has evidence | `reviewer-deep` |
| 6 | `finishing-a-development-branch` | the branch is rebased, pushed and has its pull request | `implementer` |

## Flow

```mermaid
flowchart TD
  B[the need<br/>stated in plain words] -->|scope agreed| E[<b>explore</b><br/>goal: what exists, what is missing]
  E -->|facts, not guesses| P[<b>explore</b><br/>goal: a plan an outsider can execute]
  P -->|plan approved| I[<b>implementer</b><br/>goal: one task, failing test first]
  I -->|commit + green suite| R[<b>reviewer</b><br/>goal: findings by severity]
  R -->|blocking finding| I
  R -->|no blocking finding| V[<b>reviewer-deep</b><br/>goal: does the branch hold against its spec]
  V -->|approved| F[<b>implementer</b><br/>goal: rebased, pushed, pull request open]
  I -. loads .-> SK1[test-driven-development]
  R -. loads .-> SK2[requesting-code-review]
  V -. loads .-> SK3[verification-before-completion]
```

## What this page does not do

It carries no prompt and no rule of its own. Brainstorming, the plan format, the TDD cycle and the
review loop are superpowers' skills; load them, do not restate them. When one of them is not
installed, the step runs on its own and says which skill was missing.

## When there is no dispatcher

One session does every step in the same order, and keeps the gates: no code before an agreed scope,
no commit before a failing test, no handover before a review and a verification on the actual tree.
