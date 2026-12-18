---
name: task-workflow
description: Use when the operator hands over a technical task by pasting a Vikunja card URL or naming a card to work on — the standard order for reading it, checking its prerequisites, claiming it, planning it, building it and handing it back, with the stop at each step
---

# Task workflow

Reading a large file follows the shared AGENTS rules' reading rule, written there once and not
restated here.

One order for a technical card, from the read to the hand-back. It is written once, in the instance's
`config` repository at `opencode/overlay/plugins/board-gate/workflow.json`, beside the `board-gate`
plugin that enforces it; that file carries
the stop at each step and the skill each step loads, so the order is never restated here. This page
says what a step **means** and where the judgement sits.

A step id is stable, and a project appends after one of them: nothing renames, reorders or removes a
core step, so the order printed in one repository is comparable with another.

## Before any code: read, list, check, claim

**Read the card** — the card, the cards it is blocked by and blocks, and its parent. Then answer one
question: is this specific enough to plan from, and do the related cards agree with it? If not, stop
and ask. The session never guesses at what a card means, and never re-scopes: deciding what a card
should say belongs to `Shaping`. Repairing a fact that is simply wrong — a dead link, a path that
moved, a count that no longer holds — is the session's, and it is a correction, not a decision.

**List the prerequisites**, then **check** each one against something real. Four kinds, and none of
them is an assertion:

| kind | what makes it checked |
|---|---|
| a document or page | cited by path or URL, read, quoted in one line |
| data from an API or service | the exact command or endpoint, and its answer |
| access or a credential | the identity to use, and a check that it works |
| another card | its id, and a `blocked` relation so the board enforces the order |

**Claim** last, in one comment on the card. The claim is a comment rather than a body edit because it
is also the record of when this session took the card, and the card's description keeps its 12-line
budget:

```text
Claim: Prerequisites:
- docs/agent/board-and-worktrees.md, read: the stops and which ones a machine enforces
- the board read, answered: #950 priority 2 — …
- another card: #948, recorded as a blocked relation
```

A card that genuinely needs nothing says so, and says why: `Claim: Prerequisites: none — <why>`. The
reason is the whole answer, so `none` alone is refused. The instance's gate reads the first comment
block that opens with `Claim:` when a card is moved into `Doing` by a shell command, answers with at
least one `- ` item or with `none` and a reason after a dash, and refuses the move otherwise. A card
already in `Doing` is exempt: it was claimed when it got there, so the stop-partway move,
`Doing → Doing`, asks for nothing. `none — <why>` counts on the `Prerequisites:` line or on any line
under it.

A claim carries `session=$OPENCODE_SESSION_ID` on its first line as a convention, so a later session
can see whose it was. Nothing reads it now that the picker is gone: a session resumes a card it can see
is unfinished and leaves the one another session is working on.

## When a prerequisite is missing

Another card is not a judgement call: the board refuses the move by itself, and the session starts
that card instead and leaves this one where it is. Only `Done` and `Validation` release a card;
`Backlog` and `Doing` hold. `Validation` releases because the work is written and pushed there — to
wait for the operator's acceptance would queue the whole backlog behind their review queue — unless
its handover names a pull request that has not merged, in which case the work is not on the
integration branch yet and the card keeps holding.

One exception: a blocker in `Idea` is not work in flight but a decision nobody has made. The session
files the dependent slice as a new `task` card in `Idea` — the create with its priority, the `blocked`
relation to the idea card, then the position — drops the `blocked` relation from the original, keeps a
plain `related` link, trims the original body to what remains, and works the rest. If nothing remains,
it parks the card with a `Parked:` comment and asks.

Anything else — a document that is not there, an API that answers nothing, an access the session does
not hold — is a question to the operator, naming the exact thing to provide. The card stays in
`Backlog` with a comment saying what is missing. It was never claimed, so there is no half-started
card to explain, and no branch is left open.

That comment opens with `Parked:` too, and it is not a formality: a sweep reads the marker and skips
the card. Without it nothing distinguishes "waiting on an answer" from "free to take", so the next
`take` would hand out the same card every round, and each round would spend a session rediscovering
the same missing prerequisite.

## Parked for an answer

A card whose work is already under way and then needs a decision is parked where it got to, not moved
back: it stays in `Doing` at `percent_done` 0.5, and its newest comment says what is needed. That is
the `stuck-comment` check, and nothing has to move backwards to satisfy it.

The question is written as a block opening `Parked:`. That marker is what tells the next session the
card is waiting on a person rather than free to take:

- while no later comment follows the marker, the card is not started;
- the operator's answer is a block in a **later comment from another account**, and then the card may
  be started again. The blocks after the marker inside the parking comment are the message itself —
  the page to rate, the steps to store the keys — and never count as an answer; neither does a later
  note from the session that parked the card.

A marker is not the only bot comment on a working card — the card session also wrote its `Claim:` to
move it here — so that does not count as an answer either. Only something else does.

The resume starts a **new** session with no memory of the one that parked the card. It re-reads the
card, its comments and its branch, and carries on. That is deliberate rather than a limitation: the
answer is on the card, which is the durable record, so a context that died loses nothing that
matters.

That session **writes a fresh `Claim:`** as its first act, exactly as it would on a new card. The
claim is what makes the card somebody's again: cards take hours, and a resumed card carrying a claim
written after its park marker is visibly taken until the work is done and it lands in `Validation`.

## Claim first, then plan

Planning is work, and it happens after the claim. `brainstorming` and `writing-plans` write a design
and a plan file to the branch, so two sessions planning one card collide in exactly the way `Doing`
exists to prevent. The claim is what makes this session the only one on that branch; the plan follows
it, never the other way round.

## Shaping: what already exists, before what to build

Shaping carries `solution-first` beside `brainstorming`. The design is where the alternatives are laid
out, so the reuse-versus-build call is decided there and never inside the plan's first task. The
answer in the design or the reply is two or three lines: the candidates, the criterion that decided,
and the licence with a link to it. A bespoke build is the answer only when the business standard for
the need and an existing tool both fail, and it says why in the same breath.

A card that arrives as "write a script that does X" is a card to shape, not one to build. That is the
failure the step exists for: the trade has usually answered it already, and a card that skips the
question hides the answer.

The stop belongs to `shape-it`: nothing is built before the operator approves the design.

## The checks before handover

In this order, and one line each:

- **the security pass**, when the change touches a trust boundary — the session keeps the judgement
  and sends one reading to `auditor`, and the conclusion becomes the `Security:` line. This is the
  `security-audit` skill in guidance mode: one reading, not a full audit. A full audit is sized in
  advance and spends a budget on hunters and critics, which is not what one card's change needs;
- **the review**, whose brief carries the two lenses: duplication, and the simplest thing that does
  the job;
- **the documentation**, because a page that contradicts the code is the next reader's wrong answer;
- **the card**, when a fact in its description turned out to be wrong during the work;
- **the self-review**, below.

Then the handover itself, whose four facts, links and move are the `vikunja-board` recipe.

## The self-review

Three questions, asked by the session, at the handover rather than after the merge:

> What made this hard, wrong or slow — and would a rule, a script, a skill, an agent or a tool have
> prevented it?
>
> Where did this task spend the most steps or tokens, and which step could be shorter or skipped?
>
> What would you do differently next time, even if nothing went wrong?

"Nothing" is a complete answer to any of them, and the usual one. When an answer offers an
improvement, the session files a `task` card in the project that owns the rule, skill, agent or
tool it names, even when that is another project's board, and updates an existing matching card
there instead of filing a second. It files the card in `Backlog` when the work is clear, and in
`Idea` when it still needs refinement. The session does not invent a finding to fill the space: a
board of speculative cards costs more attention than the next session has.

The handover comment that carries the PR and card links also carries one `Improvements:` line, in
the shapes `vikunja-board` gives: the observation of what stood out, then one concrete solution or
improvement the session offers for the next run — the rule, script, skill, agent or tool to change
and how, or the way the operator could phrase the prompt next time.
`none —` remains the honest answer when nothing stood out. Like `Security:` and `Observability:`, it
is convention only and no gate requires it.

## What no program enforces

The order of the steps, whether the analysis was any good, whether a prerequisite was really checked,
and whether the plan was read are prose. Three things are gates — the card is a `task` with its
blocker `Done`, the claim comment exists, and the handover facts are present — and the rest is the
session's reading and the operator's eye.

The claim check is deliberately shallow: it proves an answer exists, never that it is true. So a move
the shell gate lets through says the card was claimed and nothing more — not that the claim was
honest, and not that the work will finish.
