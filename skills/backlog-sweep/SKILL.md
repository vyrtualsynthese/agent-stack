---
name: backlog-sweep
description: Use when the operator says "sweep the backlog", "work the backlog", "clear the backlog" or asks for several sessions to work cards at once — the driver's order for running as many card sessions as the operator names, handing each card to a fresh session, refilling a slot as it frees, and what the driver may not do
---

# The backlog sweep

The operator opens one session, says "sweep the backlog", and answers questions on cards as they come
up. This skill is the driver's order: take a card, hand it to a fresh session, and refill that slot
when the session finishes.

**This skill is coupled to one harness.** The launch lines below name this instance's own runner,
because the sweep is what that runner does; the *order* — take, worktree, fresh session, refill — is
portable, the command that starts a session is not. On another harness that command is the *dispatch
a role* action of `adapters/<harness>.md`, and the prompt is the role reference plus the card id. The
`--standalone` trap at the end is a fact about this runner, not about the sweep.

**How many at once.** The operator's request sets the number of card sessions in flight: "sweep, four
at once" means four, and an unqualified "sweep the backlog" means five. Naming zero — "0", "no cap",
"unlimited" — removes the ceiling: keep taking until `vk take` answers nothing startable, and refill
every slot that frees until none is left. Nothing enforces the number, here or in the code; the wallet
is the ceiling, and a larger number spends it faster.

The reason it exists is context. Today a session that works three cards carries all three into every
later decision, and the third is made by a model still holding the first two. Here the card session is
created for one card and dies with it. The context is **discarded**, never compacted.

## The order

1. **Take a card.**

   ```bash
   set -a; . ~/.config/secrets/homelab.env; set +a
   vk take <project> --session "$OPENCODE_SESSION_ID" --slot 1
   ```

   It prints `#<id> priority <n> — <title>`, or `nothing startable in <project>`. Its whole output is
   one card: the picker skips a card that is blocked, parked, or reserved by another sweep. The slot
   number is the one this take fills, from 1 to the count.

   **`vk take` is the only writer of a reservation.** It takes the project lock, runs the picker and
   writes the `Reservation:` comment with a fifteen-minute `until`. Never write that comment yourself
   — not with `vk say`, not with `vk move --comment`, not through an MCP tool: a hand-written hold
   skips the lock and the picker, so it can sit on a blocked or mid-flight card while nothing reserves
   it, and the card then looks taken to every real sweep. `vk say` and `vk move` refuse it. When a
   take cannot happen — it answers `nothing startable`, or the command fails — the driver stops and
   reports exactly that. It never chooses a card by hand to keep a slot busy.

   Add `--dry-run` to ask the same question and write nothing. It takes the lock and runs the same
   picker, so it answers what a real take would, and it reserves no card — which is what to use when
   checking what a sweep would do, rather than spending a comment on somebody's real card.

2. **Create the worktree, from the project's own checkout.**

   ```bash
   cd <entry.path>
   git fetch origin
   git worktree add -b feature/<id>-<slug> ../<workdir>/sweep-<id> origin/develop
   ```

   `entry.path` is the `path` key in `opencode/skills/vikunja-board/ids.json`, not a naming
   convention: `ashuvidz-creator` lives at `scripts/creator`. Cut from `origin/develop`, never from
   whatever the canonical checkout happens to be on, so the card's branch starts where integration
   starts.

   `opencode run --worktree=<name>` does this itself, and it is the wrong tool here: it branches
   from the current checkout, which may be mid-work or on a feature branch.

3. **Start the card session, and keep the slot filled.**

   ```bash
   cd <worktree>
   opencode run --agent controller \
     "Work card #<id> on the <project> board. Read it with vk, claim it, do the work, hand it over."
   ```

   Launch it with `background: true` and do not wait for it. Take the next card the same way, with
   `--slot 2`, `--slot 3` and so on, until the number of card sessions in flight equals the count, or
   `vk take` answers nothing startable. A count of zero removes the first stop and leaves only
   `vk take`.

   **One slot, one reservation identity.** Each take passes its slot number, and `vk take` derives the
   reservation identity `<session>-slot<N>` from it. That is what lets one driver take several cards:
   the picker exempts a session's own live reservation so a crashed sweep can resume the card it took,
   so without a per-slot identity the second take hands back the first take's card. The reservation
   belongs to the slot, not to the card session: once that session claims the card and moves it to
   `Doing`, the claim owns the card and the slot's reservation simply lapses after fifteen minutes.
   The claim names the session that wrote it, so a claim left by a session whose record has stopped
   moving is read as a dead session's and the card is resumed; only a claim from a session still
   writing its record holds a card off the board. A claim written outside `vk`, which names no
   session, keeps the fail-closed answer and waits for the operator.
   If a slot dies before its card session claims, its hold expires the same way and the card comes
   back to the board.

   The prompt names **only** the card id and the project. Anything else is context the card session
   should read for itself from the card, which is the durable record.

4. **A finished card session frees one slot.** Three facts, all on the board:

   - the card is in `Validation`, not `Doing`;
   - a handover comment carries `PR:`, `Cards:` and `Memory:` lines;
   - the pull request it names exists.

   Anything missing stops the sweep: take no card into any slot, not only the one that failed. A
   driver that refills past an incomplete handover is a machine that loses work quietly. A card
   session killed by the wallet has no handover at all, and it stops the sweep for the same reason.

   When all three hold, take the next card into the freed slot: repeat from step 1.

5. **Report and stop** when `vk take` answers `nothing startable` and no card session is in flight.
   Name the cards handed over, the pull requests, and anything that stopped the sweep. Do not invent
   work to fill the gap: "nothing startable" is a complete answer, and the operator decides whether to
   shape more cards.

## Removing a finished card's worktree

A worktree and its branch are removed only after the pull request has merged (so the branch is in
`develop`) and the card session that worked in it has ended. The second condition is the one that bit
(#1190): a cleanup removed `sweep-971` while another session was still in it, and only a saved diff
recovered the work.

The check is a program, not a promise: `worktree-guard` refuses the `worktree_remove` tool and a
`shell` command that removes the directory while a session whose recorded directory is inside it has
written in the last 120 minutes. A refused removal is a wait, not an error to work around; do not
reach for `--force`, and a variable or command-substitution path is refused outright — name the
directory literally or call `worktree_remove` (card #1238). If the session is genuinely gone and the
guard still refuses, the operator removes it by hand.

## What the driver may not do

- **never edits code.** The card session writes. A driver that fixes something itself is carrying
  context it is supposed to discard, and its diff has had no review.
- **never merges.** Not the card's pull request, not its own. Merging is the operator's.
- **never answers a question.** When a card session needs a decision, the question goes on the card
  and the card is parked. The driver surfaces it and moves on. An answer invented by the driver is an
  answer the operator never gave.
- **never moves a card to `Done`.** `Validation` is where a card session stops; `Done` is the
  operator's acceptance.
- **never writes a `Reservation:` and never chooses a card by hand.** Step 1 carries the rule:
  `vk take` is the only writer, and `nothing startable` is an answer to report, not a gap to fill. A
  hand-made hold skips the lock and the picker and can sit on a blocked or mid-flight card that no
  sweep may work.

## The cross-repository hop

A card blocked by a card in another repository is worked, not waited on. The lamp the rule hangs on:
**the driver never leaves its own worktree.** The blocker is `vk take`n on *its* project, given its
own worktree and branch in *its* checkout, and handed to a card session there — its own pull request,
that project's own pack and gates.

```
driver (project A, its own worktree throughout)
  └─ card #12 in A, blocked by card #30 in B
       1. note the relation on #12 and leave it in Backlog
       2. vk take B --session <id>        → B's lock, a worktree in B, a branch in B
       3. #30 → Validation, PR against B's develop
       4. #30 sits in Validation, which releases #12: the blocker is not on
          A's board, so its own card read names the column
```

After step 3 the driver has nothing to come back from: it never left A's worktree, so the next
`vk take` is simply for A.

**Step 4 asks the blocker's own card.** `blocked_by_open` joins a blocker to its project's board
read, and a cross-project blocker is not on it; the relation stub's `bucket_id: 0` names no column.
So for a stub the board does not hold, `vk` reads the blocker with `expand=buckets`, which carries
its buckets across every view, and matches the one whose `project_view_id` is the kanban view
`ids.json` names. That is one card read, not a board read of the other project. `Validation` and
`Done` therefore release a cross-project blocker on the same terms as a local one — `Validation`
only once its handover names no unmerged pull request — and a blocker still in `Backlog` or `Doing`
holds the card. A project `ids.json` does not hold, or a card that names no bucket on the expected
view, keeps the conservative answer: held.

This is legal because of § Project boundaries in `opencode/AGENTS.md`, which allows it on one
condition — the blocker is worked as a session *in that repository*, never edited from the outside.
Report the hop on both cards, so a reader of either one can see why the other was touched.

## The `--standalone` trap

Never pass `--standalone` to `opencode run`. Measured on 2.4.3 and recorded in
`docs/agent/eval-harness.md`: it stops its private server about 30 ms after the session goes idle, so
the `verify` plugin never starts the project's test suite — silently, and the run still reports `ok`.

Without it the shared background service outlives the run, `verify` works, and the session is visible
in the TUI. This is written down because "simplify it to `--standalone`" is exactly the edit a later
session makes when the flag looks tidier.

## Why the card session is fresh

The resume of a parked card starts a **new** session with no memory of the one that parked it. It
re-reads the card, its comments and its branch.

That is deliberate. The answer is on the card, which is the durable record; a context that died loses
nothing that matters, and carrying it forward would reintroduce exactly the accumulation this design
removes.

## Several sweeps at once

Two sweeps on one project are safe: `vk take` serialises on a per-project lock and records a
reservation, so the second sweep to run sees the first one's card and takes a different one. Start
them however you like — the lock waits its turn rather than failing.

An unqualified sweep is five, a named number replaces it and zero lifts the cap; any number is safe,
because the per-project lock serialises the takes. The lock queue grows with the count and is its
only cost. The operator is still the bottleneck — every parked card is a question for them.
