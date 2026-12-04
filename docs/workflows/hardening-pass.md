# Hardening pass

Reads a repository across axes — the angles the pass chooses to look from — and files cards. It
changes nothing. The axes, the budget and the card rules are the `hardening-pass` skill; this page is
its shape.

> **Capability check.** Dispatch a role when this harness has one. When it does not, say once
> "running inline — this workflow works better with subagents", then do each step yourself in this
> session, keeping the order, the gates and the report.

## Steps

| step | skill it loads | gate (the edge label) | artifact | role |
|---|---|---|---|---|
| 1 | `hardening-pass` | the scope and the axes are written before a reader starts | the axis list and the budget | `explore` |
| 2 | `hardening-pass` | each axis has one reader and is read once | one findings block per axis | `axis-reader` |
| 3 | `hardening-pass` | a priority 5 or 3 finding is given a second read | confirmed or rejected candidates | `critic` |
| 4 | `hardening-pass` | the operator approves the card list | the cards, as text before filing | `general` |
| 5 | `vikunja-board` | every filed card passes `audit.py` (**instance**) | the audit verdict | `general` |

## Flow

```mermaid
flowchart TD
  S[scope<br/>axes and budget] -->|axes written before reading| E[<b>explore</b><br/>goal: map the repository]
  E -->|axes assigned| A[<b>axis-reader</b><br/>goal: findings with evidence]
  A -->|priority 5 or 3 finding| C[<b>critic</b><br/>goal: second read, is it real]
  A -->|lower priority| F[<b>general</b><br/>goal: file the cards the operator approved]
  C -->|confirmed or rejected| F
  F -->|operator approved the card list| R[<b>general</b><br/>goal: the audit verdict on each card]
  subgraph loaded [skills this workflow loads]
    SK1[hardening-pass]
    SK2[vikunja-board]
  end
```

## What it may not do

Fix anything. A hardening pass that edits the repository is a different workflow, and the finding it
"fixed" is a finding nobody recorded.

## When there is no dispatcher

One session reads every axis itself, keeping the order: it writes the axes down first, and it gives
each priority 5 or 3 finding the second read before filing the card. Slower, same result.

## Instance steps

Filing and auditing cards belongs to the board, which the instance owns: its `AGENTS.md` names the
commands. The reading and the card text are this repository's.
