# Skill authoring

How a skill comes to exist: a candidate search first, then a controlled comparison, then the body,
the test and the catalogue row. The process itself — the failing test, the pressure scenarios, the
form that matches the failure — is `writing-skills`; this page is the order and what each step hands
on.

> **Capability check.** Dispatch a role when this harness has one. When it does not, say once
> "running inline — this procedure works better with subagents", then do each step yourself in this
> session, keeping the order, the gates and the report.

## Steps

| step | skill it loads | gate | artifact | role |
|---|---|---|---|---|
| 1 | `solution-first` | a named candidate with its licence and release date, or "looked in X, Y, Z, found none"; the four-part test says which path | the candidate list and the kind | `explore` |
| 2 | `writing-skills` | the baseline failed, and the transcript is kept | the baseline transcript | `general` |
| 3 | `writing-skills` | its result and cost, same task, model and effort | the comparison row | `general` |
| 4 | `writing-skills` | it beats both arms, or it is dropped; the body follows `writing-skills`' form rules | the skill body | — |
| 5 | `dispatch-roles` | all four parts of the test hold | the step table | — |
| 6 | `skill-authoring` | the flow completes and the failing gate refuses the step | the page and the dry-run record | `general` |
| 7 | `skill-authoring` | `references/contract.md` passes | the check result | — |
| 8 | `skill-authoring` | the rows are verbatim; the role calls are within budget | the rows in `docs/skills/index.md` | — |

The `skill-authoring` body holds these eight steps' authority; this table is their shape, and the
body wins where the two disagree.

## Flow

```mermaid
flowchart TD
  A[the need<br/>a skill or a procedure] -->|candidate named, path chosen| E[<b>explore</b><br/>goal: the candidate list and the kind]
  E -->|baseline failed, transcript kept| G[<b>general</b><br/>goal: the baseline transcript]
  G -->|step 1 found a candidate| C[<b>general</b><br/>goal: the comparison row]
  G -->|no candidate| H[the house arm<br/>goal: the skill body]
  C --> H
  H -->|beats both arms| S[the shape<br/>goal: the step table, on the procedure path]
  S -->|its gates refuse| P[<b>general</b><br/>goal: the page and the dry-run record]
  P -->|page holds| K[the contract check<br/>goal: the check result]
  K -->|passes| R[the catalogue rows<br/>goal: the rows in docs/skills/index.md]
  R -->|within budget| Z[instance: the catalogue and the pull request]
  subgraph loaded [skills this procedure loads]
    SK1[solution-first]
    SK2[writing-skills]
    SK3[dispatch-roles]
    SK4[skill-authoring]
  end
```

## Budget

The role-call count for each kind of run is `skill-authoring`'s own table; this page keeps no copy of
it, so the two cannot disagree.

## The stops

The procedure stops where the skill says it stops: at step 1 when a tool already removes the need for
the skill, at step 3 when the external candidate is the one to adopt, at a draft that loses to its
arms, and at the catalogue rows. A candidate arm that step 1 found nothing for is skipped, not
invented.

## When there is no dispatcher

One session does every step in the same order, and it still stops at each gate: the arms are still
run and their transcripts kept, the four-part test still decides whether a page is written, and the
gate forced to fail in the dry run still refuses its step.
