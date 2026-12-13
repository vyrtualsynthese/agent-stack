# Hardening pass — redesign

**Status:** design, awaiting approval
**Date:** 2026-12-13

## Intent

A hardening pass takes a step back and improves the quality of a project. Today it reads five fixed
axes and files cards, and it never touches the board it exists to describe. Two failures follow:
findings are filed faster than cards are closed, so the board grows while the project stands still;
and the five axes are the same for every repository, so a video-channel repository and an
infrastructure repository are read through the same lens set and neither is read well.

This redesign makes the pass spend its first budget on the cards already open, then analyse the
project from the points of view that repository actually has, then let one reviewer cut the result
down to what fits. Each point of view loads the skill that owns it.

## Goals

1. **Board triage first.** Read the `Backlog` column only, bounded, in native priority order 5 → 0.
   For each card: keep, update, merge, split or trash. Act, do not propose.
2. **Lens-driven analysis.** A fixed set of core lenses plus the domain lenses the repository
   declares. Each lens is one reader that loads the skill owning that lens.
3. **One triage reviewer** over the pass's own cards, cutting them to the profile ceiling so the
   board is not stuffed.
4. **Maintenance lens.** Whether the parts the repository maintains itself should be replaced by
   something maintained elsewhere, argued through `solution-first`.
5. Keep the skill inside its size budget by splitting tables into references, and keep the procedure
   page in step with the skill.

## Non-goals

- Fixing code, configuration or documentation. The pass files; it does not edit the repository.
- Moving any card to `Done`, or out of `Done`.
- Reading `Doing`, `Validation`, `Done` or `Idea` as columns during board triage; a single
  `Done` card is read by its id when the dedupe rule asks whether a finding is a regression.
- Emptying the trash, or permanently deleting a card.
- Creating a board for a repository that has none.
- A second board, or a second memory store.

## Anti-goals

- A pass that deletes an operator's card without a comment saying what it was and why.
- A pass that files thirty cards, or files and then quietly drops them.
- A lens that re-does another lens's work under a different name.
- A procedure body that restates the security, documentation or observability rules instead of
  loading the skill that owns them.

## Constraints

- `skills/hardening-pass/SKILL.md` is 481 lines against the ~500-line / ~5,000-token budget in
  `skill-authoring`; the redesign cannot add to the body.
- A card body is at most 2,500 characters; `audit.py` runs per project and its check 11 judges a
  card's position against its priority and its blockers.
- `DELETE /tasks/{id}` moves a card to the trash; the bot receives `403` on `/permanent`, so the
  operator empties the trash.
- A card another session holds (`Doing`, or `Validation` with an unmerged pull request) is not
  touched.
- The filing token is the bot's `$VIKUNJA_MCP_TOKEN`.
- One existing, unresolved conflict: `docs/workflows/hardening-pass.md` step 4 says the operator
  approves the card list, and the skill has no such gate. This design settles it.

## Approaches considered

**1. Reorder in place.** Rewrite the sections of one 481-line body. Smallest diff; does not fit,
because the lens registry, the board-action rules and the posture list together add more than the
budget allows.

**2. Procedure body plus references (chosen).** The body keeps only the order — scope, board triage,
lenses, second read, triage review, filing, report — and three tables move to `references/`:
`lenses.md`, `board-triage.md`, `posture.md`. Each reference states when to load it. Fits the budget,
passes the four-part test, and keeps the prompt text where the owning skill already has it.

**3. Two skills,** `board-triage` and `hardening-pass`. Clean separation, but the board triage has no
caller other than the pass, and the operator has to remember two procedures.

## The order

| # | step | role | loads | artefact | gate |
|---|---|---|---|---|---|
| 1 | scope | — | `hardening-pass` | profile, board project id, prior record, Backlog scope | the scope is written before the first card is read |
| 2 | board triage | — | `vikunja-board`, `references/board-triage.md` | triage ledger: card id, verdict, action, comment | every card in scope has a verdict, and every change carries its `Pass:` comment |
| 3 | lenses | — | `references/lenses.md` | the lens list: core plus declared domain lenses | every declared domain lens is named, or the report says none is declared |
| 4 | lens readers, second read, filing | five or more `axis-reader`, one batch; `critic`; `general` files | the skill each lens names, `vikunja-board` | one findings block per lens, and that lens's cards on the board | a block with `Not read:`, or the lens is recorded not read; each priority 5 or 3 card is read once **before** it is filed; each filed card passes `audit.py --task` |
| 5 | triage review | `critic` | — | the kept list, the dropped and merged list | the ceiling holds, and every drop has its line |
| 6 | audit and position | — | `vikunja-board` | the final positions | `audit.py --project <id> --task <card>` exits 0 on every card the pass filed |
| 7 | report and record | — | `hardening-pass`, `vikunja-board` | the report, the memory record, the improvement card | the audit is re-run and every finding it prints has a card |

Steps 1 and 2 are the session's own work. Triage mutates cards and the readers write none, so neither
can be dispatched to `explore` or `axis-reader`. The second read lands before the card is written, not
after: a card on the board is one the pass has already withdrawn. It is a different contract from the
triage review — the second read checks one card's truth, the triage review judges the set.

## Board triage

Reference: `references/board-triage.md`.

Scope: the `Backlog` column, at most 10 cards on `quick`, 25 on `standard`, 50 on `deep`, taken in
native priority order 5 → 0 and, within a priority, oldest first. Triage is bounded on purpose: the
pass may not spend its whole budget on the board.

Verdicts and what each one does:

| verdict | action |
|---|---|
| **keep** | nothing; the card matches the repository |
| **update** | `PATCH` the title, priority or description; the comment names what changed and why |
| **merge** | keep the better card, copy the other's distinct content into it, comment on both, trash the other |
| **split** | file the slices in `Backlog`, relate them, comment on the original, trash it; each slice carries `Replaces: card <id> (trash)`, and the original's `blocked` relations move to the slice that supersedes that part |
| **trash** | `DELETE /tasks/{id}`; the comment says why before the card goes |

A description is rewritten only when the change is small; a card that needs a new body is trashed and
filed again, and the new card carries `Replaces: card <id> (trash)`, because Vikunja keeps no
history. A merge keeps the better card's id and adds a `Replaces:` line naming the trashed one.

An empty `Backlog` makes the step-2 gate vacuous: the pass proceeds to the lenses and the report says
triage found nothing.

Guards: never a card in `Doing` or a `Validation` card with an unmerged pull request; never a move to
`Done`; never `/permanent`; never a card the operator filed in the last 24 hours; the `Pass <date>:`
comment lands before the action, except for a trash, where it lands first by necessity.

## Lenses

Reference: `references/lenses.md`.

Core, always read: **functional**, **architecture**, **dev**, **documentation**, **security**,
**observability**, **maintenance**. Domain lenses are declared by the repository in its `AGENTS.md`
on one line, `Lenses: channel, site`, and chosen from the registry in the reference; absent a
declaration, the pass infers the domain from the tree and the declared resources and names that
inference in the report.

Each lens names the skill that owns it. Documentation loads `documentation`; security loads
`security-audit` and its posture list; observability loads `observability-and-alerting`; maintenance
loads `solution-first`; the domain lenses load `channel-manager`, `site-design`, `chart-rebuild`,
`github-remote`, or the repository's own conventions page where no skill exists.

Two lenses own no skill, and say so rather than pretend: **architecture** and **dev**. Their reading
is written in the reference as what to look for and what counts as evidence — architecture: entry
points, configuration layering, module wiring; dev: the churn ranking, the `ruff` KISS reading, and a
measured optimisation with its before and after. The rule is therefore: every lens names the skill
that owns it, or says it owns none and names its evidence.

**Functional** runs every check the repository's `AGENTS.md` declares, and a failing check is a
finding whose evidence is the command and its output. Where the checks cannot be run — many commands,
no runner, a missing service — the lens records `Not read:` with the reason instead of inspecting the
suite by eye.

Refactor and optimisation stop being axes of their own. The churn ranking, the DRY/KISS reading and
the own-versus-adopt question become the **maintenance** lens; a measured optimisation folds into
**dev** with its before-and-after number.

## Triage review

The pass files each lens's cards before opening the next reader's report — the rule that exists
because two runs read everything and filed nothing. The triage reviewer then works on the pass's own
cards: it returns keep, drop or merge for each, with one line of reason. It picks the merge target,
it never drops a priority 5 card, and the board-triage guards (24 hours, `Pass:` comment) apply to
its drops too. The session applies the verdicts — trash or merge-and-trash, since Act permits it —
and the report lists every dropped card with the reason. The board never carries the uncut set for
more than one step.

**Priority 5 outranks the ceiling.** The ceiling binds cards at 3, 2, 1 and 0; when the confirmed
priority-5 cards alone exceed it, every 5 is kept and the report states the overflow.

This replaces the page's operator-approval gate. The operator's check is the report and the board;
the ceiling is the reviewer's.

## Budget

| profile | Backlog read | cards kept | lenses |
|---|---|---|---|
| `quick` | 10 | 4 | core, plus one domain |
| `standard` | 25 | 12 | core, plus up to two domain |
| `deep` | 50 | 12 | core, plus every declared domain |

The ceiling counts filed cards after triage, including the roll-up card. The weight (product files,
lines, five largest, declared runtime dependencies, adopt candidates) is unchanged and still closed
by the memory record.

## What changes in the files

- `skills/hardening-pass/SKILL.md` — rewritten body: order, gates, board triage summary, lens
  summary, triage review, report, continuous improvement, gotchas. The catch is that today's 481
  lines already sit at the 500-line and ~5,000-token budgets: the body is written, counted and cut
  until both hold, not cut to a guess.
- `skills/hardening-pass/references/lenses.md` — new: the core table, the registry, the selection
  rule, the reader brief and its block format, the second read, the budget. It passes 100 lines, so
  it opens with a table of contents, as the contract requires.
- `skills/hardening-pass/references/board-triage.md` — new: scope, verdicts, calls, guards, comment
  shape, read-back.
- `skills/hardening-pass/references/posture.md` — new: the 18 Scorecard rows, moved verbatim.
- `docs/workflows/hardening-pass.md` — the step table and flow graph for the new order; the
  operator-approval step removed; `What it may not do` updated.
- `docs/skills/index.md` — the catalogue row is copied from the description; the description changes
  to name board triage and the lens reading, so the row changes with it.
- `docs/agent/…` in the instance — not this repository; the `Lenses:` convention is named here and
  the instance adopts it in its own session.

## How it is proved

- **The arms are waived, and this is why:** no control arm, because this is not a choice between a
  hand-written procedure and an existing one; the evidence that the current body fails is in the
  pass records (a page gate the skill forbids, two runs that filed nothing).
- **One dry run** on a real repository with a board, at `quick` profile: board triage acts on a
  handful of cards and comments on each, the eight core-plus-domain readers return blocks (a sample
  of two is read back in the record, not a reduced scope), the triage reviewer drops the set to the
  ceiling, and a forced failing gate refuses its step. Two role calls, against the procedure budget
  in `skill-authoring`.
- **Contract check** of the three references and the body.
