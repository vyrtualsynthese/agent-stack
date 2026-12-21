---
name: skill-authoring
description: Use when writing a new skill or changing an existing one — its SKILL.md body, frontmatter, description, reference files, or the test that proves it works — whether the skill is a plain skill, a procedure that orders several skills and roles, or a skill for another harness that reads the Agent Skills layout.
---

# Skill authoring

A good skill does three things: it loads when its description matches the work, it reads the same on
every harness, and something proves it earned its place. This skill covers the second and third and
the file contract behind all three; the first is a design decision made from real work, not from a
template.

## What each piece owns

One fact, one home. Read the row that owns your question, not the whole list.

| piece | owns | load it when |
|---|---|---|
| `superpowers` → `writing-skills` | the process: a failing test before the skill, baseline pressure scenarios, the form that matches the failure, rationalization tables, red flags | you are deciding *whether* and *how* a rule is worded |
| this skill | the portable file contract, harness-agnostic authoring, and the test recipes for the kinds of skill `writing-skills` leaves untested | you are writing or reviewing the files |
| `agentskills.io/specification` | the published contract every client reads | the two disagree with this page: the spec wins |
| `dispatch-roles` | the twelve actions a skill may name | your body wants to say "tool" |

## Pick the test before the words

A skill's kind decides its main proof. Writing the body first is how a skill ships untested. One row
is the kind's test; the last two rows apply to **every** skill whatever its kind. Read
[references/evals.md](references/evals.md) when the row names it.

| kind of skill | the main test that proves it |
|---|---|
| a rule or discipline the agent skips under pressure | pressure scenarios: 3+ combined pressures, run without the skill first, then with it, then close the loopholes — `writing-skills` |
| a technique or pattern applied to new work | task evals: 3 scenarios, a baseline run without the skill, a list of expected behaviours — [references/evals.md](references/evals.md) |
| a reference table or API guide | retrieval scenarios: a question whose answer is in the file, scored on whether the agent finds it and applies it — [references/evals.md](references/evals.md) |
| every skill's `description` | trigger evals: 20 queries, near-miss negatives, a trigger rate above 0.5 — [references/evals.md](references/evals.md) |
| every skill's files | the contract check: frontmatter, name against the directory, links, size — [references/contract.md](references/contract.md) |

A skill with no test is a guess. If the honest answer is "it is obvious", run a baseline first: an
agent given the same task without the skill tells you whether the skill adds anything at all.

## Where the words come from

Do the task once with an agent, correcting it as you go, and write the skill from that transcript.
The steps that worked, the corrections you made, the shapes the data went in and came out: those are
the skill. A body synthesized from general knowledge reads like advice and is worth about as much —
it tells the agent what it already knew and leaves out the one fact that cost you an hour.

That is also the only honest source for gotchas and for a baseline: a correction you made is a gotcha
you have already observed, and the same task run without the skill is the comparison its test needs.
A skill written before its task has been run carries no gotchas, and should not invent any.

## The contract, short

Read [`references/contract.md`](references/contract.md) when you need the full table, the optional fields or what varies per client. The parts an author gets wrong:

- `name` is lowercase, hyphens only, no leading, trailing or doubled hyphen, and **matches its
  directory**.
- `description` is at most 1,024 characters, third person, and carries **when to use, never the
  workflow**. A description that summarizes the process is followed instead of the skill.
- The body is under 500 lines and about 5,000 tokens. Past that, move detail out.
- References are **one level deep** from `SKILL.md`, named for their content, with a table of contents
  once they pass about 100 lines.
- Say **when** to load a reference: "read `references/<topic>.md` if the API returns a non-200"
  beats "see `references/` for details".

## What this stack adds

- **Actions, not tools.** Name `read a file`, `run a shell command`, `dispatch a role`; the adapter
  page translates. A body that says `Read` or `subagent` reads on one harness only.
- **No personal path.** A body names no one machine's directory — no home path, no user's checkout.
  A path inside the skill's own repository is not personal; a home directory, a username or an OS
  profile folder is. The repository's reviewers check this invariant.
- **The body stands alone.** Some clients read bundled files on demand and some do not. When a
  reference cannot be read, the body still has to be enough to act on: name the fallback in one line.
- **One coherent unit.** Querying a database and formatting the result is one skill; adding database
  administration makes it two. Too narrow forces several skills to load for one task.
- **No README beside a skill.** `SKILL.md` is the index; a second file describing it is a second
  routing key that can disagree.
- **The catalogue row is plain words, never a copy.** `docs/skills/index.md` carries each skill's
  plain-words when-to-load written from the `description`, never the description itself; the
  `SKILL.md` is the routing key, and a row that contradicts it is the defect. Add the
  `*(project-scoped)*` or `*(harness-coupled)*` marker only when the skill is one of those; the
  definitions are the paragraphs under the catalogue table.

## Gotchas earn their lines

The highest-value content in most skills is not advice but corrections to what an agent would assume:
an environment fact, a naming trap, a healthy-looking endpoint that hides the real check. Keep them in
`SKILL.md`, where the agent reads them before meeting the situation — a reference file works only if
the agent recognizes the trigger.

Whenever you correct an agent, add that correction as a gotcha before you close the task. It is the
cheapest test evidence a skill can carry.

## Before you ship

- [ ] The kind picked a test, and the test ran.
- [ ] The body was written from a task that was actually run, not from memory.
- [ ] `name` matches the directory; `description` says when, not how.
- [ ] The body names actions, not harness tools, and no personal path appears.
- [ ] Each reference is one level deep and says when to load it.
- [ ] Gotchas holds every correction made while writing it.
- [ ] The catalogue row in `docs/skills/index.md` is present, with a plain-words when-to-load that copies no description and a scope marker where one applies.
- [ ] An agent given the task without the skill has been compared to one with it.
- [ ] A third-party skill was scanned with `skillspector scan <dir> --no-llm` before it is declared; a finding is a lead for the reader, not a verdict.

## The four-part test

A page is written only when all four parts hold. A procedure that fails any part keeps its order in
its body and gets no page: nothing describes it from outside.

1. **Ordered steps**, each with an artefact it produces and a gate that lets the next start.
2. **At least one step is a role** — a subagent with a contract, not a step the same session does.
3. **At least one step loads a skill the procedure does not own.**
4. **No prompt text** — the instruction lives in the step's skill, once.

The third part is what stops a page that would only copy its own skill; the second is what makes the
page describe a hand-off rather than a session. `task-workflow`, `coding-spine`, `hardening-pass` and
this skill pass and have a page; `security-audit` is an external dependency and has no page in this
repository.

## The order

| # | step | path | role | loads | gate | artefact |
|---|---|---|---|---|---|---|
| 1 | Look, then choose the kind: a plain skill, a procedure, or nothing. It is a procedure when its body is an order that hands each step to another skill, names the role that runs it, and states the gate between steps; a body that states a rule or a technique is a plain skill; nothing, when the look finds a tool or a skill already installed here that does the whole job. Look with `skills find <need>` first — the `skills` CLI, searched through the `find-skills` skill it ships — and only then by hand: the index ranks a candidate by installs, so a skill that already authors this kind of skill is named from evidence, not from memory. For a procedure, say which case it is in — work with a card (`task-workflow`) or without one (`coding-spine`) | both | `explore` | `solution-first`, `find-skills` | a named candidate with licence and release date, or "looked in X, Y, Z, found none"; the kind is written down against that definition; a candidate that needs a component the reader does not already run has not removed the need | the candidate list and the kind |
| 2 | Control arm: the task with no candidate skill in play, run by the baseline method | both | fresh `general` | `writing-skills` | the no-skill run got the task wrong or needed a correction, and the transcript is kept | the baseline transcript, from a fresh role when the harness has one |
| 3 | Candidate arm: the same task with the external skill, only when step 1 found one | both | fresh `general` | `writing-skills` | its result and cost on the same task, model and effort; cost is the run's token spend, or its tool calls where no spend is reported | the comparison row |
| 4 | House arm: our draft, written from steps 2 and 3, corrections included | both | — | `writing-skills` | it beats both arms on the task's own check — the behaviour the baseline got wrong — and does not cost more than the candidate arm, or it is dropped and its transcript is the record; the body below the frontmatter follows `writing-skills`' form rules | the skill body |
| 5 | Procedure shape: the authored procedure's step table, the roles, the gates, the gate tier | procedure | — | `dispatch-roles` | all four parts of § The four-part test hold; every step names an artefact and a gate | the step table |
| 6 | Write the page describing the skill you authored when step 5's four parts held, then dry-run the order with one gate forced to fail | procedure | fresh `general` | — | the flow completes and the failing gate refuses the step | the dry-run record, completed at step 8, and the page when step 5 passed |
| 7 | Contract check, frontmatter included | both | — | — | `references/contract.md` passes | the check result |
| 8 | Catalogue row — one row naming the skill with a plain-words when-to-load and a scope marker where one applies in `docs/skills/index.md`, and for a procedure its row in the procedures table | both | — | — | no description copied; the role calls are at or under § Budget | the rows in `docs/skills/index.md` |

Steps 6 to 8 read this skill's own references; no second skill is loaded. A plain-skill run skips
steps 5 and 6 and goes from 4 to 7. A failed gate sends the run back to the step that produced the
failing artefact — step 4 for a bad draft, step 5 for a shape that fails the test — not to the
checking step.

Four outcomes end a run early, and each is a result, recorded, not a failure: step 1 when a tool
already removes the need for a skill; step 2 when the baseline already does the task well, so the
skill would add nothing; step 3 when the external candidate is the one to adopt; step 4 when the
draft loses to its arms. A fifth, at step 5, costs the run its page and not its dry run: a part of
the test failed, so the body carries the order and nothing describes it from outside. Any other
failed gate follows the return rule above, and the count in § Budget covers the re-run.

Step 1 is never waived. The arms are waived with a sentence saying so — a description change or a
one-line body fix owes none of them.

## Budget

The arms are the cost, so the count is written down per kind and checked at step 8. A run above its
count stops and asks; it does not silently spend. The count is the arms and the dry run: the lookup
at step 1 is a search, not an arm, and is not counted.

| authoring run | role calls | notes |
|---|---|---|
| plain skill | 1 — the control arm | no candidate arm unless step 1 found one, no dry run |
| procedure | 2 — control arm and dry run | a procedure's proof is end-to-end, so the second call stays |
| any run where step 1 found a candidate | +1 | the candidate arm is the only reason to spend a third |
| description change, or a one-line body fix | 0 | the arms are waived with one sentence saying so |

Two rules cut it further:

- **Reuse the control transcript.** Keep it beside the skill's commit and reuse it when the same
  skill is edited later: do not re-measure what did not change.
- **Cheap lane for the arms.** A baseline or a dry run is `general` work, not `implementer` work; an
  authoring run never reaches for a strong lane of its own.

A run records its role-call count beside its result, against this table. A role call is one dispatch
of one role; a run with no dispatcher records the roles it played and the single call that ran them.

Below that, two standing rules:

- Read `references/procedures.md` only when the order needs a shape the body does not cover: a
  branch, a loop, fan-out and fan-in, a barrier.
- A step that spends tokens talking to a tool names the recipe skill it loads; it never restates the
  call.

## Common mistakes

| what happened | the fix |
|---|---|
| the description summarizes the workflow, and the agent does one review instead of two | cut it to triggers; let the body carry the order |
| the skill is loaded and the agent still guesses | the body explained what the agent already knew and skipped what it did not |
| a reference file was never read | the main body never said **when** to read it |
| the skill works on this harness and nowhere else | a tool name or a personal path reached the body |
| the skill is right but nobody can find it | the description describes the topic, not the moment to load it |
| the check passed and the skill did nothing | the test measured the procedure, not the outcome; run the baseline |
