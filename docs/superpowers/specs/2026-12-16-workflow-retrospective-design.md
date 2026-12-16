# Workflow retrospective design

## Intent

The task workflow ends with one self-review question at the handover: what made this hard, wrong or
slow, and would a rule, a script, a skill, an agent or a tool have prevented it? "Nothing" is the
expected answer, so the workflow never asks where time and tokens went, nor what could be improved
when nothing went wrong. Two things are added: a per-card reflection with a short cost record
(A1 + A3), and a periodic review across recent sessions that turns repeats into improvement cards
(B1).

## Goals

- The self-review asks two more questions: where this task spent the most steps or tokens and what
  could be shorter or skipped, and what would be done differently next time even if nothing went
  wrong. "Nothing" stays a complete answer; a card is filed only when there is something.
- Every handover carries an optional `Cost:` line, the session's short estimate of the step(s) that
  cost most and anything cheap to cut. It is convention, like `Security:` and `Observability:`.
- A new `workflow-review` skill looks across recent session transcripts, finds expensive patterns
  that repeat, and files improvement cards in the owning project.

## Non-goals

- No script that measures tokens or time per card; the `Cost:` line is the session's estimate.
- No change to the board gate or `audit.py`: `Cost:` is convention only.
- No schedule or cron in this repository; wiring the periodic run belongs to `config`, in another
  card and session.

## Constraints

- Only this repository (`agent-stack`) is written here.
- `workflow-review` is a plain skill, held to the `skill-authoring` contract: description says
  when, body names actions not tools, no personal path, catalogue row copied verbatim.
- `diagnosing-superpowers` reads transcripts with cited evidence but stops before proposing a
  change. `workflow-review` owns the proposing; it reuses the transcript-reading method or cites its
  references rather than restating them.

## Approaches

| choice | alternatives | picked |
|---|---|---|
| A | A1 two self-review questions, A2 a measuring script, A3 a handover cost line | A1 + A3 |
| B | B1 a periodic review of transcripts, B2 a periodic review of the board | B1 |

A1 + A3 costs no new step per card; B1 has the real numbers that a per-card estimate cannot show.

## Design

- `skills/task-workflow/SKILL.md`: the self-review section carries the two added questions and
  states the `Cost:` line is written at the handover.
- `skills/vikunja-board/SKILL.md`: the handover comment documents the optional `Cost:` convention
  line beside `Security:` and `Observability:`.
- `skills/workflow-review/SKILL.md`: a plain skill triggered when asked to review recent sessions
  for workflow cost or improvement ideas. It resolves recent sessions from disk, reads the
  cost-and-time evidence, keeps a pattern only when it repeats across sessions, and files `task`
  cards in the project that owns the skill or workflow it concerns. "Nothing repeated" is a valid
  end.
- `docs/skills/index.md`: a row for `workflow-review` copied from its description.
- `docs/workflows/task-workflow.md`: the closing step names the two questions and the cost line.
- Tests follow `skill-authoring`: a control arm for the new skill and for the changed
  `task-workflow` body, per its budget.

## What is left to the builder

- The exact wording of the two questions and the `Cost:` line shapes.
- Where `workflow-review` reads the session contract from, given `diagnosing-superpowers` carries
  the harness-specific discovery references.
