# Hardening pass

Reads a repository across axes — the angles the pass chooses to look from — and files cards. It
changes nothing. The axes, the budget and the card rules are the `hardening-pass` skill; this page is
its shape.

> **Capability check.** Dispatch a role when this harness has one. When it does not, say once
> "running inline — this workflow works better with subagents", then do each step yourself in this
> session, keeping the order, the gates and the report.

## Steps

| step | skill it loads | gate | role |
|---|---|---|---|
| 1 | `hardening-pass` | the scope and the axes are written down before a reader starts | `explore` |
| 2 | `hardening-pass` | each axis is read once, by one reader | `axis-reader` |
| 3 | `hardening-pass` | a priority 5 or 3 finding gets a second read before it becomes a card | `critic` |
| 4 | `hardening-pass` | the operator approves the cards | `general` |
| 5 | the board's audit (**instance**) | every filed card passes the audit | `reviewer` |

## Flow

```mermaid
flowchart TD
  S[scope<br/>axes and budget] -->|written before reading| E[<b>explore</b><br/>goal: map the repository]
  E -->|axes assigned| A[<b>axis-reader</b><br/>goal: findings with evidence]
  A -->|priority 5 or 3 finding| C[<b>critic</b><br/>goal: second read, is it real]
  C -->|confirmed| F[<b>general</b><br/>goal: file the cards the operator approved]
  A -->|lower priority| F
  F -->|cards filed| R[<b>reviewer</b><br/>goal: the audit verdict on each card]
```

## What it may not do

Fix anything. A hardening pass that edits the repository is a different workflow, and the finding it
"fixed" is a finding nobody recorded.

## When there is no dispatcher

One session reads every axis itself, keeping the order: it writes the axes down first, and it gives
each priority 5 or 3 finding the second read before filing the card. Slower, same result.

## Instance steps

Filing and auditing cards is the board's, which the instance owns. See the instance's `AGENTS.md`.
