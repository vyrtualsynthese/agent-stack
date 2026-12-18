# Skill authoring

> **In one line.** The order for making a skill or procedure: candidate search and a controlled
> comparison first, then the body, test, dry run and catalogue row.
>
> **Use it when** you are authoring or changing a skill or procedure page, or checking what
> evidence lets it ship · **Verified** 2026-12-18 · **Kind:** how-to
>
> **Sources** `skills/skill-authoring/SKILL.md`, `skills/skill-authoring/references/`,
> `skills/dispatch-roles/SKILL.md`

How a skill comes to exist: a candidate search first, then a controlled comparison, then the body,
the test and the catalogue row. Which test a skill needs depends on its kind — pressure scenarios for
a rule, and task or retrieval evals for everything else — and that split belongs to the
`skill-authoring` body and its `references/evals.md`, not here. This page is the order and what each
step hands on.

> **Capability check.** Dispatch a role when this harness has one. When it does not, say once
> "running inline — this procedure works better with subagents", then do each step yourself in this
> session, keeping the order, the gates and the report.

## Steps

| step | skill it loads | path | gate | artefact | role |
|---|---|---|---|---|---|
| 1 | `solution-first` | both | a named candidate with its licence and release date, or "looked in X, Y, Z, found none"; the kind is written down; a candidate that needs a component the reader does not already run has not removed the need | the candidate list and the kind | `explore` |
| 2 | `writing-skills` | both | the no-skill run got the task wrong or needed a correction, and the transcript is kept; a fresh role when the harness has one | the baseline transcript | `general` |
| 3 | `writing-skills` | both | its result and cost on the same task, model and effort; cost is token spend, or tool calls where no spend is reported | the comparison row | `general` |
| 4 | `writing-skills` | both | it beats both arms on the task's own check and costs no more than the candidate arm, or it is dropped; the body below the frontmatter follows `writing-skills`' form rules | the skill body | — |
| 5 | `dispatch-roles` | procedure | all four parts of the test hold | the step table | — |
| 6 | — | procedure | the flow completes and the failing gate refuses the step | the dry-run record, completed at step 8, and the page when step 5 passed | `general` |
| 7 | — | both | `references/contract.md` passes, frontmatter included | the check result | — |
| 8 | — | both | each row carries a plain-words when-to-load and a scope marker where one applies, never a copy of its description; the role calls are within budget | the rows in `docs/skills/index.md` | — |

The `skill-authoring` body holds these eight steps' authority; this table is their shape, and the
body wins where the two disagree. The path column marks the steps only a procedure runs: a plain
skill goes from step 4 to step 7. A failed gate sends the run back to the step that produced the
failing artefact, not to the checking step.

## Flow

```mermaid
flowchart TD
  A[the need] -->|"kind chosen at step 1"| E[<b>explore</b><br/>goal: the candidate list and the kind]
  E -->|"candidate named, or a search recorded"| G[<b>general</b><br/>goal: the baseline transcript]
  E -->|"a tool already removes the need"| X1[stop: no skill]
  G -->|"baseline passes"| X2[stop: nothing to add]
  G -->|"baseline failed"| Q{"did step 1 find a candidate?"}
  Q -->|yes| C[<b>general</b><br/>goal: the comparison row]
  Q -->|no| H[the house arm<br/>goal: the skill body]
  C -->|"the candidate wins"| X3[stop: adopt it]
  C -->|"the house arm beats it"| H
  H -->|"the draft loses"| X4[stop: dropped]
  H -->|"beats both arms"| P{"procedure?"}
  P -->|no| K[the contract check<br/>goal: the check result]
  P -->|yes| S[the shape<br/>goal: the step table]
  S -->|"a part of the test fails"| N[no page — the body carries the order]
  N --> D
  S -->|"four parts hold"| D[<b>general</b><br/>goal: the page and the dry-run record]
  D -->|"the forced gate refuses"| K
  K -->|passes| R[the catalogue rows<br/>goal: the rows in docs/skills/index.md]
  R -->|"plain words, within budget"| Z[instance: the catalogue and the pull request]
  subgraph loaded [skills this procedure loads]
    SK1[solution-first]
    SK2[writing-skills]
    SK3[dispatch-roles]
  end
```

## Budget

The role-call count for each kind of run is `skill-authoring`'s own table; this page keeps no copy of
it, so the two cannot disagree.

## The stops

The procedure stops where the skill says it stops: the four ends and the page refused at step 5,
both under § The order — no need for a skill at step 1, a baseline that already works, an external
candidate to adopt, a draft that loses, a page the test refuses — and the catalogue rows. A gate that
fails for any other reason sends the run back to its step and is re-run, and the skill's budget count
already covers that re-run.

## When there is no dispatcher

One session does every step in the same order, and it still stops at each gate: the arms are still
run and their transcripts kept, the four-part test still decides whether a page is written, and the
gate forced to fail in the dry run still refuses its step.
