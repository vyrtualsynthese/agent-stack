# Waiting and freezing

**Waiting on a condition outside the board.** A card that cannot start until an upstream release or a
fixed tool version is re-checked carries the native `waiting` label (16) and a `Waiting:` comment with
the condition. Do not use a `blocked` relation: that names another card, and there is no card for an
upstream issue. Do not use `frozen`: that is the operator's date-and-reminder protocol. The label is
what the board read is filtered on, so the card costs no session until the condition arrives, and it
stays in its column with its reason.

```text
vjk POST '/tasks/323/labels' --data '{"label_id": 16}'
vjk POST '/tasks/323/comments' --data '{"comment": "Waiting: anomalyco/opencode#54192 is still open; re-check when it closes"}'

# A re-check that still finds it open posts another Waiting: comment with the new date.
# The trigger arrived: remove the label and record what was found.
vjk DELETE '/tasks/323/labels/16'
vjk POST '/tasks/323/comments' --data '{"comment": "Woke: #54192 closed on 2026-12-10; 2.4.4 carries the fix"}'
```

A `Claim:` after the marker does not clear it; only the label removal and the `Woke:` block do. The
audit's check 17 fails a `waiting` label with no reason and a `Waiting:` reason with no label.

**Freezing a card.** The operator sets `frozen`; an agent does it only on an explicit instruction. The
card then carries the three facts the contract names, and a reminder that brings it back:

1. `vjk POST '/tasks/{id}/labels' --data '{"label_id": 10}'` — `frozen`.
2. `vjk PATCH '/tasks/{id}' --data '{"hex_color": "6e7781", "start_date": "<the day it froze>"}'` —
   only the fields in the body are written.
3. `vjk POST '/tasks/{id}/comments' --data '{"comment": "Frozen — <why>; ends when <condition>."}'`.
   The comment's own timestamp is the second record of the date.
4. `vjk POST '/tasks/{id}/relations' --data '{"relation_kind": "blocked", "other_task_id": N}'` when a
   card holds it, and copy that card's `due_date` into this one in the same `PATCH` that sets the
   rest. No blocker with a date, and no date from the operator, means the freeze is incomplete: stop
   and ask.
5. A second `vjk PATCH '/tasks/{id}' --data '{"reminders": [{"reminder": "<one day before due, at 09:00>", "relative_period": -86400, "relative_to": "due_date"}]}'`.
6. `vjk POST '/tasks/{id}/assignees' --data '{"user_id": 1}'`. Assignment subscribes the operator, and
   Vikunja notifies subscribers and assignees, so this is what makes the reminder reach a human.

**Thawing a card** is the inverse: `vjk DELETE '/tasks/{id}/labels/10'`, a `vjk PATCH '/tasks/{id}'`
that clears `hex_color`, `start_date` and `reminders` by sending `null` for each, and a
`vjk POST '/tasks/{id}/comments'` with `{"comment": "Unfrozen — <what changed>."}`. The relation stays
if it is still true, and the assignee stays: the card is the operator's decision.
