# Backlog sweep

Works many cards at once: the driver reads the order, hands each card to a fresh session, and refills
a slot as it frees. The order itself is the `backlog-sweep` skill; this page is its shape.

> **Capability check.** Dispatch a role when this harness has one. When it does not, say once
> "running inline — this workflow works better with subagents", then do each step yourself in this
> session, keeping the order, the gates and the report.

## Steps

| step | skill it loads | gate | role |
|---|---|---|---|
| 1 | `backlog-sweep` | the operator names how many sessions may run | `explore` |
| 2 | `task-workflow` | the card is claimed (**instance**) | `implementer` |
| 3 | `requesting-code-review` | the diff is committed and the suite is green | `reviewer` |
| 4 | `verification-before-completion` | the reviewer reports no blocking finding, then the full suite passes on the tree | `implementer` |
| 5 | the board's handover (**instance**) | the pull request is open and the memory summary is written | `implementer` |

## Flow

```mermaid
flowchart TD
  D[driver<br/>holds the order] -->|slot free| E[<b>explore</b><br/>goal: read the card and its links]
  E -->|scope is clear| I[<b>implementer</b><br/>goal: one card, tested, committed]
  I -->|commit + green suite| R[<b>reviewer</b><br/>goal: findings by severity]
  R -->|no blocking finding| V[<b>implementer</b><br/>goal: verify on the actual tree]
  V -->|full suite green| H[instance: handover<br/>pull request + memory]
  H -->|pull request open| D
  R -->|blocking finding| I
```

## When there is no dispatcher

The driver does each card's work in one session, in the same order, and still stops at each gate.
The signal is printed once, at the start, never per card.

## Instance steps

Reading the board, claiming a card, moving it and writing the memory summary are the instance's.
See the instance's `AGENTS.md`.
