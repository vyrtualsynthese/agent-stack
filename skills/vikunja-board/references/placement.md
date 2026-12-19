# Placing, ordering and reading back cards

## Contents

- [Placing a card](#placing-a-card)
- [Two sessions, one column](#two-sessions-one-column)
- [Two filings in one batch](#two-filings-in-one-batch)
- [Reading it back](#reading-it-back)

## Placing a card

`position` sorts ascending, and it is saved per view, so a create's `position` is
not dependable on its own: create, record the dependency relations, then `PUT /tasks/{id}/position`,
then read the column back. A written position below the API's minimum spacing makes the server
recalculate **every** position in the view, so the value stored may differ from the one sent and other
sessions' places can move under them; that is the second reason the column is read back. Two rules
decide the place. A card sits directly below every card it waits
on in that column, directly or through a chain. A card that waits on nothing in its column sits above
the first card at or below its band — the bands are the native priority, **5 first and 0 last, ties in
either order**. The column's order is its position order: `read_board` keeps whatever order the
bucket endpoint answered and promises nothing, so sort the column by `position` before indexing it —
the audit does.

The column is the authority on whether a card is finished, and `done` is only a hint: a card in
`Done` whose flag lags is finished, and a card in `Doing` whose flag says done is still open (the
audit's check 15 shows how the flag and the column drift apart). `cardstate.py` in `opencode/board/`
is the one implementation, read by the audit. Its `blocker_holds(column, flag)` is the
release rule the dependency walks share, so the snippet below imports it rather than restating which
columns release.

Moving one card by hand takes the column read, the two rules above and one `PUT /tasks/{id}/position`:
write that card's position and no other, and read the column back to check its new index. A repair
that renumbers the column to fix one card erases every other writer's places.

```python
from cardstate import blocker_holds   # `opencode/board/cardstate.py`, the one release rule

def band(card):
    return -card["priority"]          # 5 → -5 (first), 0 → 0 (last)

def column_of(card):
    return BUCKETS.get(card.get("bucket_id"))   # board read id → title; None if unplaced

def waiting_on(board, task):
    """Every card this one waits on, direct or through a chain."""
    by_id = {c["id"]: c for c in board}
    by_id[task["id"]] = task                 # the new card may not be in the read yet
    seen, todo = set(), [task["id"]]
    while todo:
        nested = by_id.get(todo.pop()) or {}     # the task inside related_tasks is not expanded
        for other in (nested.get("related_tasks") or {}).get("blocked") or []:
            if other["id"] == task["id"] or other["id"] in seen:
                continue
            real = by_id.get(other["id"]) or other
            if not blocker_holds(column_of(real), real.get("done") or other.get("done")):
                continue
            seen.add(other["id"]); todo.append(other["id"])
    return seen

# cards: the target column · board: every card in the view
cards = sorted(cards, key=lambda c: c["position"])   # the read's order is not promised
waits = waiting_on(board, new)
below = [n for n, c in enumerate(cards) if c["id"] in waits and column_of(c) != "Done"]
if below:                                                   # under what it waits on, whatever the bands
    j = below[-1] + 1
else:                                                       # nothing holds it here: the band decides
    j = next((n for n, c in enumerate(cards) if c["id"] != new["id"] and band(c) >= band(new)), len(cards))

if not cards:          pos = 1
elif j == 0:           pos = cards[0]["position"] / 2
elif j == len(cards):  pos = cards[-1]["position"] + 1_000_000
else:                  pos = (cards[j - 1]["position"] + cards[j]["position"]) / 2
```

`j` is the index the card goes at. `waiting_on` needs the whole view indexed, because a nested
`related_tasks` comes back empty: the chain is walked through `board`, which is why the board read
comes before the placement, not the single column. The band scan skips `new` because a create
usually leaves its own card in that column at a provisional position near the top: without the
guard the scan meets the new card and sets `j` to its own index (0 when the provisional row sorts
first), above every higher-priority card, so this bites a single create even when cards are filed
one at a time.

## Two sessions, one column

Single-resource `GET` carries an `ETag`, and `If-None-Match` answers
`304`. The docs say `If-Match` and `If-Unmodified-Since` preconditions are supported, but the spec
declares them only on that read, so no board write is refused because another session changed the
column first. Write one card only: re-read the board
immediately before `PUT /tasks/{id}/position`; write the position, body and labels of the card this
session created or claimed and no other; never renumber a column to tidy it; and when the re-read
shows a card you did not file, a card that changed column or a card that vanished, name it on one
`Concurrent:` line in the handover. The line is best effort.

## Two filings in one batch

Two filings in one batch are the case the discipline alone does not cover: a new card sits at a
provisional place near the top of its column until its position write lands, so two creates started
together can each read the other's card there and treat a card at or below its own priority as the
head of its band (#1291). File one card at a time: create, label, relate and position it, then read
the column back before the next create. A create can also fail after the task landed — the label, a
relation, the board read or the position write — leaving the card at that provisional place; finish
it with a fresh board read and one position write, and do not file the next card until it is placed
(#1301). The long form is `docs/agent/board-and-worktrees.md`.

## Reading it back

Fetch the column again through the view — not `GET /tasks/{id}`, which cannot see
the bucket — and check six things: `created_by.username` is `bot-opencode`; one kind label is attached;
the native priority matches the tier; every link is a clickable label, a task link relative and a PR
link absolute; the position sits below every card it waits on in that column, or inside its band when
it waits on none; and the description is **within the budget**, 2,500 characters counted
on the Markdown body, so a link costs its label and not its `<a href>`. Then
run `python3 ~/.opencode/skills/vikunja-board/audit.py --project <id> --task <card>` and
require `exit 0` for that card; the flags and exit codes are in `SKILL.md` § The audit.
