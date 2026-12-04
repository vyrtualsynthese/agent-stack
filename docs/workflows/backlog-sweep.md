# Backlog sweep

Works many cards at once: the driver reads the order, hands each card to a fresh session, and refills
a slot as it frees. The order itself is the `backlog-sweep` skill; this page is its shape.

> **Capability check.** Dispatch a role when this harness has one. When it does not, say once
> "running inline — this workflow works better with subagents", then do each step yourself in this
> session, keeping the order, the gates and the report.

## Steps

| step | skill it loads | gate (the edge label) | artifact | role |
|---|---|---|---|---|
| 1 | `backlog-sweep` | the operator names the number of sessions | the order and the slot count | `explore` |
| 2 | `task-workflow` | `vk take` answers a card and it is claimed (**instance**) | the card and its worktree | `implementer` |
| 3 | `requesting-code-review` | the diff is committed and the full suite is green | findings by severity | `reviewer` |
| 4 | `verification-before-completion` | no blocking finding is left open | the verification evidence | `implementer` |
| 5 | `systematic-debugging` | three review rounds failed to close the same defect | the escalated fix, with the reason the rounds failed | `implementer-deep` |
| 6 | `github-remote` | the branch is rebased and the checks are green | the pull request | `implementer` |
| 7 | `vikunja-board` | the pull request is open and the memory summary is written (**instance**) | the card in `Validation` | `general` |

## Flow

```mermaid
flowchart TD
  D[driver<br/>holds the order] -->|operator names the number of sessions| E[<b>explore</b><br/>goal: read the card and its links]
  E -->|vk take answers a card, claimed| I[<b>implementer</b><br/>goal: one card, tested, committed]
  I -->|commit and full suite green| R[<b>reviewer</b><br/>goal: findings by severity]
  R -->|no blocking finding| V[<b>implementer</b><br/>goal: verify on the actual tree]
  R -->|three rounds, same defect| X[<b>implementer-deep</b><br/>goal: escalate the fix, name why rounds failed]
  X -->|the fix holds| V
  V -->|verified| H[<b>implementer</b><br/>goal: rebased, pushed, pull request open]
  H -->|pull request open| Z[<b>general</b><br/>goal: handover and memory summary, instance]
  Z -->|slot free| D
  subgraph loaded [skills this workflow loads]
    SK1[backlog-sweep]
    SK2[task-workflow]
    SK3[requesting-code-review]
    SK4[verification-before-completion]
    SK5[systematic-debugging]
    SK6[github-remote]
    SK7[vikunja-board]
  end
```

## When there is no dispatcher

The driver does each card's work in one session, in the same order, and still stops at each gate.
The signal is printed once, at the start, never per card.

## Instance steps

Reading the board, claiming a card, moving it and writing the memory summary are the instance's: its
`AGENTS.md` owns them and supplies their paths. Every other step is this repository's.
