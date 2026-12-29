# Board triage

Read this when the `Backlog` is not empty, before any lens is dispatched.

Triage is the pass's first spend. A repository's cards are older than its findings, and a stale card
sends the next session after a problem that no longer exists. The pass acts on them rather than
proposing changes nobody reads.

## Scope and order

- Triage and card writes are `Backlog`-only; `Idea`, `Doing`, `Validation` and `Done` are not
  touched. The dedupe search in the skill's §3 may read all six statuses for a finding's symptom, and
  another session's card is never modified.
- At most 10 cards on `quick`, 25 on `standard`, 50 on `deep`.
- Native priority 5 → 0, and within one priority the oldest first.
- An empty `Backlog` makes the gate vacuous: go on to the lenses, and the report says triage found
  nothing.

## Verdicts

| verdict | action |
|---|---|
| **keep** | nothing; the card still matches the repository |
| **update** | patch the title, priority or description, and say in the comment what changed and why |
| **merge** | keep the better card, copy the other's distinct content into it, comment on both, trash the other; the kept card gains `Replaces: card <id> (trash)` |
| **split** | file the slices in `Backlog` in the order below, relate them, comment on the original, trash it |
| **trash** | delete the card, after its comment |

A description is rewritten only when the change is small. A card that needs a new body is trashed and
filed again, and the new card carries `Replaces: card <id> (trash)`: Vikunja keeps no history, so the
trash is the only way back.

## The comment

Every change to an existing card carries one comment, posted before the call:

```text
Pass <YYYY-MM-DD>: <what the card said> → <what it says now, or why it goes>
```

For an update, the comment names the section that changed. For a merge or a split, it names the cards
that carry the content now. For a trash, the comment is the only record, so it says what the card was
for and why it no longer applies.

## Guards

- A card carrying the `waiting` label is skipped, like every session skips it: its condition is outside
  the board and its re-check belongs to the lane that set it.
- A `frozen` card is the operator's date protocol; leave it.
- A `feature` or a `story` is the operator's to shape. A pass files `task` cards only, and it does not
  rewrite or trash the two it never files.
- A card in `Doing`, or in `Validation` with an unmerged pull request, is another session's. Touch
  nothing.
- A card the operator filed in the last 24 hours is not triaged: their own shaping is not the pass's
  to undo.
- Never move a card to `Done`, or out of it.
- Never call `/permanent`; the bot receives `403` there anyway, and the operator empties the trash.
- The comment is posted before the change, and a failed comment stops the change.

## Recording a split

1. File the slices in `Backlog`, each with a kind label, a native priority inherited from the
   original, and `Replaces: card <id> (trash)` in its body.
2. Relate the slices to each other, and move each of the original's `blocked` relations to the slice
   that supersedes that part.
3. Post the `Pass <date>:` comment on the original, naming the slices.
4. Delete the original.

The create, relation, comment and delete calls are the ones in the `vikunja-board` skill; this page
does not repeat them.

## Read-back

Every card the pass filed or moved is positioned by check 11 — above the first card at or below its
own priority, and below every card it waits on. Then:

```bash
python3 ~/.opencode/skills/vikunja-board/audit.py --project <id> --task <card>
```

Exit `0` for that card, or the triage is not finished. A finding on another card is the board's, not
this handoff's.
