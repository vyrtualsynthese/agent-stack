# Hardening pass

Triages a repository's open cards, reads the project through the lenses that repository has, and
files cards. It changes no code. The lenses, the budget and the card rules are the `hardening-pass`
skill; this page is its shape.

> **Capability check.** Dispatch a role when this harness has one. When it does not, say once
> "running inline — this procedure works better with subagents", then do each step yourself in this
> session, keeping the order, the gates and the report.

## Steps

| step | skill it loads | gate | artifact | role |
|---|---|---|---|---|
| 1 | `hardening-pass` | the scope, the profile and the prior record are written before a card is read | the scope and the budget | `explore` |
| 2 | `vikunja-board`, `hardening-pass` | every card in the `Backlog` scope has a verdict, and every change carries its `Pass:` comment | the triage ledger | `axis-reader` |
| 3 | `hardening-pass` | every declared domain lens is named, or the report says none is declared | the lens list | — |
| 4 | `vikunja-board`, the skill each lens names | a lens's block carries `Not read:`; each filed card passes `audit.py --task` | one findings block per lens, and that lens's cards | `axis-reader`, `general` |
| 5 | `hardening-pass` | every priority 5 or 3 card is read once | confirm or reject, per card | `critic` |
| 6 | `hardening-pass` | the ceiling holds, and every drop has its reason | the kept cards, the dropped and merged ones | `critic` |
| 7 | `vikunja-board` | `audit.py --project <id> --task <card>` exits 0 on every card the pass touched | the final positions | `general` |
| 8 | `vikunja-board`, `hardening-pass` | the audit is re-run and every finding it prints has a card | the report, the memory record, the improvement card | — |

## Flow

```mermaid
flowchart TD
  S[scope<br/>profile, record, Backlog] -->|scope written first| T[<b>axis-reader</b><br/>goal: triage the Backlog]
  T -->|every card has a verdict| L[lenses<br/>core plus declared domain]
  L -->|lens set named| A[<b>axis-reader</b><br/>goal: findings with evidence]
  A -->|block with Not read| C[<b>critic</b><br/>goal: second read, is it real]
  C -->|confirmed or rejected| R[<b>critic</b><br/>goal: cut the set to the ceiling]
  A -->|lower priority| R
  R -->|every drop has its reason| G[<b>general</b><br/>goal: the audit verdict on each card]
  G -->|exit 0 per card| P[report and record]
  subgraph loaded [skills this procedure loads]
    SK1[hardening-pass]
    SK2[vikunja-board]
    SK3[the skill each lens names]
  end
```

## What it may not do

Fix anything in the repository. Move a card to `Done`, or permanently delete one. Touch a card another
session holds (`Doing`, or a `Validation` card with an unmerged pull request). Read a column other than
`Backlog` — a `Done` card is read only by its id, to check whether a finding is a regression.

## When there is no dispatcher

One session does every step itself, keeping the order: it writes the scope down first, triages the
`Backlog` in priority order posting each comment before its change, reads every lens in turn, still
gives each priority 5 or 3 card its second read, still cuts the set to the ceiling, and says in the
report that it ran inline.

## Instance steps

Filing and auditing cards belongs to the board, which the instance owns: its `AGENTS.md` names the
commands and the project ids. The reading, the lens set and the card text are this repository's.
