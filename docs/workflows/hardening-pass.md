# Hardening pass

> **In one line.** The shape of a hardening pass: scope and budget, backlog triage, the declared
> lenses, a budgeted card set, and a report.
>
> **Use it when** you are running a hardening pass on a repository's board, or checking the order
> its lenses and cards take · **Verified** 2026-12-19 · **Kind:** how-to
>
> **Sources** `skills/hardening-pass/SKILL.md`, `skills/hardening-pass/references/`,
> `skills/vikunja-board/SKILL.md`

Triages a repository's open cards, reads the project through the lenses that repository has, and
files cards. It changes no code. The lenses, the budget and the card rules are the `hardening-pass`
skill; this page is its shape.

> **Capability check.** Dispatch a role when this harness has one. No dispatcher? Say
> "running inline" once, then run the step inline — see `dispatch-roles` § When there is no
> dispatcher.

## Steps

| step | skill it loads | gate | artifact | role |
|---|---|---|---|---|
| 1 | `hardening-pass` | the scope, the profile and the prior record are written before a card is read | the scope and the budget | — |
| 2 | `vikunja-board`, `hardening-pass` | every card in the `Backlog` scope has a verdict, and every change carries its `Pass:` comment | the triage ledger | — |
| 3 | `hardening-pass` | every declared domain lens is named, or the report says none is declared | the lens list | — |
| 4 | `vikunja-board`, the skill each lens names | a block carries `Not read:`; every candidate's symptom is searched across all project card statuses before it is drafted or sent for a second read; each priority 5 or 3 card is read once **before** it is filed; overlapping findings are clustered by subject into one card per distinct cluster before a block's POSTs; each filed card passes `audit.py --task` | one findings block per lens, and one card per cluster | `axis-reader`, `critic`, `general` |
| 5 | `hardening-pass` | the ceiling holds, including the roll-up, and every drop has its reason | the kept cards, the dropped and merged ones | `critic` |
| 6 | `vikunja-board` | `audit.py --project <id> --task <card>` exits 0 on every card the pass touched | the final positions | `general` |
| 7 | `vikunja-board`, `hardening-pass` | the audit is re-run, every finding it prints has a card, and the report states the cards filed against the ceiling | the report, the memory record, the improvement card | — |

## Flow

```mermaid
flowchart TD
  S[scope<br/>profile, record, Backlog] -->|scope written first| T[session<br/>goal: triage the Backlog]
  T -->|every card has a verdict| L[lenses<br/>core plus declared domain]
  L -->|lens set named| A[<b>axis-reader</b><br/>goal: findings with evidence]
  A -->|block with Not read| C[<b>critic</b><br/>goal: second read, is it real]
  C -->|priority 5 or 3 confirmed| F[<b>general</b><br/>goal: file the lens's cards]
  A -->|priority 2, 1 or 0| F
  F -->|one card per distinct cluster| R[<b>critic</b><br/>goal: cut the set to the ceiling]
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
session holds (`Doing`, or a `Validation` card with an unmerged pull request). Work in another
column: the all-status search reads every column only to match a finding's symptom, and a `Done` card
is otherwise read by its id when the dedupe rule asks whether a finding is a regression.

## When there is no dispatcher

One session does every step itself, keeping the order: it writes the scope down first, triages the
`Backlog` in priority order posting each comment before its change, reads every lens in turn loading
the skill each lens names before reading it, still gives each priority 5 or 3 card its second read
before filing it, still cuts the set to the ceiling, and says in the report that it ran inline. When
a probe dispatch comes back cancelled or fails to start, the session drops the batch and runs the
rest inline the same way.

## Instance steps

Filing and auditing cards belongs to the board, which the instance owns: its `AGENTS.md` names the
commands and the project ids. The reading, the lens set and the card text are this repository's.
