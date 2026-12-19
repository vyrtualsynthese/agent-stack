---
name: vikunja-board
description: Use when reading or writing the Vikunja task board — listing cards, filing a task, moving it between columns, changing its fields, relating it, labelling it, freezing or thawing it, gating it on a condition it waits to be re-checked, handing it over, ordering it, or running its audit — through the REST v2 API with `vjk`, and when a call answers 405, 422 or "unexpected additional properties", or a Markdown description or comment landed as literal text
---

# Vikunja Board

The REST **v2** API is the door. The v1 API is frozen and inverts the verbs (it creates with `PUT`
and updates with `POST`; v2 is the opposite), so a call that answers `405` usually came from the wrong
version. The `vikunja` MCP server was removed in card #1296. The board calls run through `vjk` on
`PATH`, a thin transport over the Vikunja REST v2 API that holds HTTP, the base URL and the bot token
and knows no board verb; what is left is this page and `audit.py` as the check.

The ids live in the instance's board file, `~/.config/opencode/board/ids.json`, or wherever
`$VIKUNJA_BOARD_IDS` points. It holds the project, its view, its six buckets and the label ids. Read it
rather than rediscovering an id — that lookup cost 136 calls in the 30 days to 2026-11-28. The base
URL is the instance's, `https://vikunja.kub.internal/api/v2` here, unless `VIKUNJA_BASE` overrides it;
another instance reads its own.

## The token

`VIKUNJA_MCP_TOKEN` is the bot `bot-opencode`. `vjk` resolves the token itself: it uses
`VIKUNJA_MCP_TOKEN` when it is set, else reads only that key from the file named by `$BOARD_ENV`
(default `~/.config/secrets/homelab.env`). Never source a secrets file — that exports every secret it
holds into the shell — and never add a token header by hand. If the token is still missing, ask the
operator for the path rather than guessing:

```bash
vjk GET '/projects/3/views/17/buckets/tasks?page=1'
```

`$VIKUNJA_API_TOKEN` is the operator: `vjk` does not use it, and a call that did would write cards as
them, which is the defect this rule prevents. If a write fails with the bot token, report the
permission gap; do not borrow the operator's identity.

## The jobs, and the call that does each

| job | `vjk` recipe |
|---|---|
| the card to start | the board read, then the picker rule: the first open `Doing` card that is not `waiting`, else the first `Backlog` task with no open blocker and no `waiting` label — a `waiting` card is skipped in every column, `Doing` included |
| one card with its labels and comments | `vjk GET '/tasks/{id}'`, `vjk GET '/tasks/{id}/comments'`, `vjk GET '/tasks/{id}/labels'` |
| the board, or one column | `vjk GET '/projects/{p}/views/{v}/buckets/tasks?page=N'` — 100 tasks a column per page |
| move a task | `vjk PUT '/projects/{p}/views/{v}/buckets/{col}/tasks' --data '{"task_id": N}'` |
| comment on a card | `vjk POST '/tasks/{id}/comments?format=markdown' --data '{"comment": "…"}'` — the format is required when the text carries Markdown, as the handover links do |
| delete a comment | `vjk DELETE '/tasks/{id}/comments/{comment}'` → 204, empty body |
| change title, priority or progress | `vjk PATCH '/tasks/{id}' --data '{"priority": 2}'` — writes only the fields in the body |
| rewrite a description, fields kept | `vjk PATCH '/tasks/{id}' --header 'X-Vikunja-Format: markdown' --data '{"description": "…"}'` |
| attach a label, or detach one | `vjk POST '/tasks/{id}/labels' --data '{"label_id": N}'` / `vjk DELETE '/tasks/{id}/labels/{label}'` |
| record a relation, or remove it | `vjk POST '/tasks/{id}/relations' --data '{"relation_kind": "blocked", "other_task_id": N}'` / `vjk DELETE '/tasks/{id}/relations/{kind}/{other}'` |
| file a task | `vjk POST '/projects/{p}/tasks?format=markdown' --data '{…}'`, then the label, the relations and the position |
| hand a task over | the four facts as a comment, the move, then `vjk PATCH '/tasks/{id}' --data '{"percent_done": 1.0}'` |
| check a card or a board | `python3 ~/.opencode/skills/vikunja-board/audit.py` |

The recipes below are the calls in full. A job the recipes do not cover — freezing, thawing, editing
one comment, a card's trip to the trash, a new project's view and buckets — is spelled out in the
section that names it, and the instance serves its own spec at `/api/v2/openapi.json`.

**A card whose blocker sits in `Idea` is split, not waited on.** Create the dependent slice in `Idea`
with its own `blocked` relation, then `vjk DELETE '/tasks/{original}/relations/blocked/{idea}'` and
`vjk POST '/tasks/{original}/relations' --data '{"relation_kind": "related", "other_task_id": <new>}'`.
The original keeps its column and its place.


## REST v2 recipes

Verified 2026-11-26 and measured again 2026-12-07 on the live 2.8.0 instance. Its spec at
`/api/v2/openapi.json` is the reference for shapes, but it is wrong about the bucket read's
pagination — it calls the read "not paginated", and the instance slices 100 tasks a column — so where
the two disagree, the measured instance wins. Base `https://vikunja.kub.internal/api/v2` —
`vjk` uses that unless `VIKUNJA_BASE` overrides it; never a hostname from memory.

`vjk` resolves the bot token itself (see **The token** above). It sends `Content-Type: application/json`
when a body is present and defaults `PATCH` to `application/merge-patch+json`; `--content-type`
overrides it. Its options are in its usage (run it with no arguments): `--data '<json>'`,
`--data @file` or `--data -` (stdin), `--content-type TYPE`, and repeatable `--header 'Name: Value'`.
It refuses redirects, so the token is never forwarded to another host. It signs with the bot token
only, never the operator's `$VIKUNJA_API_TOKEN` (see **The token**).

| Job | `vjk` recipe |
|---|---|
| read a board, columns **with** cards | `vjk GET '/projects/{p}/views/{v}/buckets/tasks?page=N'` — the answer is `{"items": [bucket, …], "total": <bucket count>}`; `total` counts **buckets, not cards**. Each bucket carries its `count` and its `tasks`, but only **100 tasks a column per page**: page 2 gives the next 100 of a long column and none of a short one, so repeat with `&page=2,3,…` until every bucket has its `count` or a page adds nothing. `per_page` is ignored (measured 2026-12-07: `Done` had `count: 301`, 100 on page 1 and a different 100 on page 2). An empty column carries `tasks: null` or no `tasks` key, so read it with `b.get("tasks") or []` |
| create a card in a column, converted | `vjk POST '/projects/{p}/tasks?format=markdown' --data '{"title": "…", "description": "…", "bucket_id": <col>, "position": <float>, "priority": 2}'` → 201 |
| move a card to another column | `vjk PUT '/projects/{p}/views/{v}/buckets/{col}/tasks' --data '{"task_id": N}'` → 200 |
| order a card inside its column | `vjk PUT '/tasks/{id}/position' --data '{"position": <float>, "project_view_id": <v>}'` → 200 |
| comment on a card | `vjk POST '/tasks/{id}/comments?format=markdown' --data '{"comment": "…"}'` → 201; without `format=markdown` the text is stored as HTML and `[label](url)` stays literal |
| attach a label | `vjk POST '/tasks/{id}/labels' --data '{"label_id": N}'` → 201 |
| detach a label | `vjk DELETE '/tasks/{id}/labels/{label}'` → 204 |
| read a card's labels | `vjk GET '/tasks/{id}/labels'` → `{"items": [...], "total": n}` |
| read a card's comments | `vjk GET '/tasks/{id}/comments'` → `{"items": [...], "total": n}` |
| read a card's column without reading its board | `vjk GET '/tasks/{id}?expand=buckets'` → `buckets[]`, each with `title` and `project_view_id` (the view it belongs to) |
| set a card's native state | `vjk PATCH '/tasks/{id}' --data '{…}'` with only the fields that change — `priority`, `percent_done`, `hex_color`, `start_date`, `due_date`, `reminders` → 200. A JSON Merge Patch writes the fields in the body and leaves the rest alone |
| assign the operator | `vjk POST '/tasks/{id}/assignees' --data '{"user_id": 1}'` → 201; read them back with `vjk GET '/tasks/{id}/assignees'` |
| change the title | `vjk PATCH '/tasks/{id}' --data '{"title": "…"}'` — only the fields in the body are written; a description is the same call with `--header 'X-Vikunja-Format: markdown'` |
| edit a description without breaking its links | `vjk PATCH '/tasks/{id}' --header 'X-Vikunja-Format: markdown' --data '{"description": "…"}'` → 200; the merge patch writes that one field and leaves `priority`, `percent_done` and the rest alone. The header is required: a merge patch drops the query string, so `?format=markdown` is ignored and the Markdown is stored as literal text |
| remove a card | `vjk DELETE '/tasks/{id}'` → 204 (trash); the bot gets `403` on `/permanent`, so the operator empties the trash |
| record that a card waits on another | `vjk POST '/tasks/{id}/relations' --data '{"relation_kind": "blocked", "other_task_id": N}'` → 201; the inverse `blocking` lands on the other card |
| read what a card waits on | `vjk GET '/tasks/{id}'` → `related_tasks.blocked`; the board read carries `related_tasks` on every card, but **not** inside a nested task |
| create a project | `vjk POST '/projects' --data '{"title": "<repo>", "identifier": "<REPO>", "description": "…"}'` → 201 |
| give it a kanban view | `vjk POST '/projects/{p}/views' --data '{"title": "Board", "view_kind": "kanban"}'` → 201 |
| add one bucket | `vjk POST '/projects/{p}/views/{v}/buckets' --data '{"title": "Idea"}'` → 201 |

**A rich-text field is written by `PATCH`, with the format in a header.** Descriptions, project
descriptions and comments are stored as HTML: a read without `format` answers HTML, and a write
without `format` treats what it is sent as HTML. `?format=markdown` converts a read; on a `PATCH` the
query string is dropped with the rest of the URL query, so the conversion is asked for in a header
instead: `Content-Type: application/merge-patch+json` with `X-Vikunja-Format: markdown`, body
`{"description": "…"}`. That writes the one field and leaves `priority`, `percent_done` and every
other field alone, so it needs no read and has no read-to-write window. This is the corrected recipe:
a `PATCH` carrying `?format=markdown` is silently treated as a query-less JSON Merge Patch, and the
Markdown lands as literal text.

**A whole-task `PUT` replaces the resource and is lossy for rich text.** The spec says a full `PUT`
or `PATCH` round-trips the whole resource, so send `format=html` unless the rich-text fields were the
ones actually edited: a Markdown round-trip drops formatting Markdown cannot express (underline, for
example). A `PUT` whose body carries only `description` answers `200` and writes every other field
back as its zero value. That `PUT` also answers with `bucket_id: 0`, because the write has no view to
place the card in, so a body edit never moves the card. `PUT` is only for a resource that must be
rewritten whole; a description edit is the `PATCH` above.

**A field change is a patch, not a whole-task write.** `PATCH /tasks/{id}` is a JSON Merge Patch
(`Content-Type: application/merge-patch+json`): it writes the fields in the body and leaves every
other field alone. It needs no read, so it has no read-to-write window in which another session's
change can be put back as its old value. A field change takes that route, and so does the
`percent_done` a handover writes; a description adds `X-Vikunja-Format: markdown` to it.

**Placing a card.** `position` sorts ascending, and it is saved per view, so a create's `position` is
not dependable on its own: create, record the dependency relations, then `PUT /tasks/{id}/position`,
then read the column back. A written position below the API's minimum spacing makes the server
recalculate **every** position in the view, so the value stored may differ from the one sent and other
sessions' places can move under them; that is the second reason the column is read back. Two rules
decide the place. A card sits directly below every card it waits
on in that column, directly or through a chain. A card that waits on nothing in its column sits above
the first card at or below its band — the bands are the native priority, **5 first and 0 last, ties in
either order**. The column's order is its position order: `read_board` keeps whatever order the
bucket endpoint answered and promises nothing, so sort the column by `position` before indexing it —
the audit does:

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

**Two sessions, one column.** Single-resource `GET` carries an `ETag`, and `If-None-Match` answers
`304`. The docs say `If-Match` and `If-Unmodified-Since` preconditions are supported, but the spec
declares them only on that read, so no board write is refused because another session changed the
column first. Write one card only: re-read the board
immediately before `PUT /tasks/{id}/position`; write the position, body and labels of the card this
session created or claimed and no other; never renumber a column to tidy it; and when the re-read
shows a card you did not file, a card that changed column or a card that vanished, name it on one
`Concurrent:` line in the handover. The line is best effort.

Two filings in one batch are the case the discipline alone does not cover: a new card sits at a
provisional place near the top of its column until its position write lands, so two creates started
together can each read the other's card there and treat a card at or below its own priority as the
head of its band (#1291). File one card at a time: create, label, relate and position it, then read
the column back before the next create. A create can also fail after the task landed — the label, a
relation, the board read or the position write — leaving the card at that provisional place; finish
it with a fresh board read and one position write, and do not file the next card until it is placed
(#1301). The long form is `docs/agent/board-and-worktrees.md`.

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

**Handing over.** Write the comment body in the session's own worktree — under
`.superpowers/sdd/<plan>/` when a plan owns the work — and never a host-wide path such as
`/tmp/opencode`, which every session on the host shares and another session can overwrite between
writing and posting. Put the four facts in `handover.md` in that directory, wrap it as JSON and post
it with `jq -Rs '{comment: .}' handover.md | vjk POST '/tasks/{id}/comments?format=markdown' --data -`
(the card and PR links are Markdown). If the comment lands on the wrong card, remove it with
`vjk DELETE '/tasks/{id}/comments/{comment}'`, which answers 204 with an empty body. Then move the
card to `Validation`, and set `percent_done` to 1.0 with
`vjk PATCH '/tasks/{id}' --data '{"percent_done": 1.0}'`:

```text
Handover
PR: [#123](https://github.com/vyrtualsynthese/config/pull/123)
Cards: [/tasks/704](/tasks/704)
Memory: the hook-surface probe and what it settled
Verification: <what you ran and what it printed>
Improvements: <what stood out> — <the improvement you offer>
```

A `Memory:` line names the session's summary, and a `Verification` line names what proved the
change — the command and its result. The specimen puts all four gated facts in the comment, so
following it satisfies the gate and the audit at once. The instance's gate refuses the move into
`Validation` when any of the four is missing or when the audit has a finding on that card, so write
them before the move rather than after it. One `PR:` line per pull request and `PR: none` when there
is none; one `Cards:` line per related card and `Cards: none` when there is none. An absolute card
link and a relative PR link are both defects: the card link is relative, the PR link is absolute.
The block above is what a session copies; the `Improvements:` line belongs in the same comment, and
`Security:` or `Observability:` is added when the change needs one.

A change that had a security pass adds one further line, under those, in one of three shapes:

```text
Security: no boundary touched
Security: 2 findings — medium, low — [/tasks/704](/tasks/704), [/tasks/705](/tasks/705)
Security: 1 finding — high — [/tasks/706](/tasks/706)
Security: not run — the budget could not fund the calls
```

`no boundary touched` for a clean read; `<n> finding` or `<n> findings`, the severities, then the cards
filed for them, for a pass whose candidates were confirmed; and `not run — <reason>` for one that was
refused or skipped — a budget too small to fund the calls, no sandbox for a check that needed one, or
an operator's decision. A clean pass and a pass that never ran are different answers, so silence is
not one of the shapes, and neither is writing the line on a card that had no pass at all. The line is
optional convention: `audit.py` is not changed and does not require it.

Every handover also carries one `Observability:` line, because a change that adds nothing to watch is
an answer too. A change that adds a metric, an exporter or an alert runs the repository's
observability pass first, where the repository has one; the session runs it, not a subagent, and it
is the repository's own observability skill beside its conventions document.
The line has three shapes:

```text
Observability: panel "Node · disk", rule "Disk filling"
Observability: none — the change adds no metric, exporter or alert
Observability: not run — the change landed without cluster access
```

The first names the view and the rule that read the data the change adds, one or both as the change
added them; `none — <reason>` is the honest nothing-to-do, for a pass that ran and found nothing new
to watch — or for a repository with no pass at all; and `not run — <reason>` is for a pass that was
skipped. Like the `Security:` line, it is convention only: `audit.py` and the board gate do not
require it.

Every handover also carries one `Improvements:` line in the same comment as the `PR:` and `Cards:`
links, so the operator reads the result and the reflection together. It pairs the session's observation —
where the card spent steps or tokens, or what made it hard, wrong or slow — with one concrete
solution or improvement the session offers for the next run. It has two shapes:

```text
Improvements: two fix rounds on the parser — add a quoted-key regression test to the plan's first step
Improvements: none — no step stood out, no improvement to offer
```

The left of the dash states what stood out, in the session's short estimate; the right states the
offer: the rule, script, skill, agent or tool to change and how, or the way the operator could
phrase the prompt next time. The session also files that offer as a `task` card in the project that
owns it, even another project's board, and updates an existing matching card there instead of
filing a second: `Backlog` when the work is clear, `Idea` when it still needs refinement. `none —`
stays the honest answer when nothing stood out, and the session invents no offer to fill the space.
Like the `Security:` and `Observability:` lines, it is convention only: `audit.py` and the board
gate do not require it.

**A project is not a board.** A new repository gets a project on its first card, and the project needs
its view and buckets or the card shows only in a default list. `POST /projects` already creates the
four default views, one of them a manual kanban seeded with `To-Do`, `Doing` and `Done` — so read the
view list and keep the kanban the project already has. Do **not** `POST /projects/{p}/views` a second
one: the audit reads the first kanban view in list order, and a board built on the second is a board
nobody checks.

Write the six contract buckets into that view in this order: `Idea`, `Shaping`, `Backlog`, `Doing`,
`Validation`, `Done`. Then delete the three seeded buckets — six first, because Vikunja refuses to
remove a view's last bucket (`412 You cannot remove the last bucket on this project view`), and a
create that deletes them first fails on the third. Record the seeded ids before adding anything: two
of the six are named `Doing` and `Done` as well, so a delete keyed by title removes the new ones.
File the first card into `Backlog`.

**Then point the view at its two buckets, or Done never marks anything.** The kanban view the project
came with has `default_bucket_id` and `done_bucket_id` naming two of its three seeded buckets. Once
those are deleted the ids name buckets that no longer exist — `default_bucket_id` reads `0`,
`done_bucket_id` keeps the dead id if its bucket was the last one removed. Vikunja marks a card done
from the move alone, by comparing the target bucket to `ProjectView.DoneBucketID`, so a dangling id
means `PUT …/buckets/{done}/tasks` answers `200`, the card sits in `Done`, and every later read still
says `done: false`. Measured 2026-12-01 on 2.8.0, a board left in that state for hours. Both ids are
writable on the same view, so the create has one last step:

```text
vjk GET '/projects/{p}/views/{v}'          # read it, keep the whole body as view.json
vjk PUT '/projects/{p}/views/{v}' --data @view.json
                                           # the same body, with both ids set:
                                           # "default_bucket_id": <Backlog>, "done_bucket_id": <Done>
```

The audit's check 15 reports a view whose `done_bucket_id` is not its own `Done` bucket. The fix on
an existing board is the same `PUT`; the cards already parked in `Done` behind the dangling id keep
`done: false`, so each one is then marked with `vjk PATCH '/tasks/{id}' --data '{"done": true}'` — the
move cannot retroactively mark them.

**Repairing a body.** Read the card as Markdown (`vjk GET '/tasks/{id}?format=markdown'`), edit only
its description, and write that one field back with
`vjk PATCH '/tasks/{id}' --header 'X-Vikunja-Format: markdown' --data '{"description": "…"}'`, so `priority`, `percent_done` and the rest are never in the request and
cannot be zeroed. Keep the description within the budget — 2,500 characters of Markdown — so a repair
cannot leave a card the audit will reject. A description written without `format=markdown` stores
`[label](url)` as characters; a Markdown read hands them back unchanged, and the Markdown write
rewrites them into anchors. A branch link becomes plain text, a dead card link is corrected or
removed, and the block lines `repo`, `site`, `branch` and `pr` are dropped in the same rewrite. If a
whole-task `PUT` is unavoidable, send `format=html` unless the rich-text fields were the ones edited:
the spec calls a Markdown round-trip lossy.

**Reading it back.** Fetch the column again through the view — not `GET /tasks/{id}`, which cannot see
the bucket — and check six things: `created_by.username` is `bot-opencode`; one kind label is attached;
the native priority matches the tier; every link is a clickable label, a task link relative and a PR
link absolute; the position sits below every card it waits on in that column, or inside its band when
it waits on none; and the description is **within the budget**, 2,500 characters counted
on the Markdown body, so a link costs its label and not its `<a href>`. Then
run `python3 ~/.opencode/skills/vikunja-board/audit.py --project <id> --task <card>` and
require `exit 0` for that card. `--task` judges the card being handed over together with the
project-level findings that apply to every card (check 12's bucket order, check 15's done bucket),
so an open finding on another card does not fail this handover. This scopes the check, it does not
waive the project audit: `--project <id>` without `--task` still judges the whole board and remains
the full-board pass.

**The audit.** `skills/vikunja-board/audit.py` is read-only. From a session in the instance it is
`python3 ~/.opencode/skills/vikunja-board/audit.py`. The board modules it imports — `cardstate`,
`cardbody`, `client`, `handover`, `pager` and `waiting` — stay in the instance's `opencode/board`, so
the script looks for them in this order: `$VIKUNJA_BOARD_DIR`, then `~/.config/opencode/board`, then
`opencode/board` at every ancestor of the resolved skill file outside this repository's own tree — so
the config checkout that carries the skill as a submodule is searched, this repository is not — then
`~/.opencode/board`. The excluded root is the directory above `skills/` in the file's own layout, so
no `.git` marker is needed; a bare `board` directory and any ancestor candidate inside this
repository are never searched, so a `board/` committed here cannot be imported.
`--project <id|name>` checks
one project, `--all` checks every board project except `alerts`, and `--project <p> --task <id>` checks
one card together with the project-level findings that apply to every card; exit 1 is a finding, 0 is
clean, 2 is a missing token or a target that is not a board. It never fixes anything — the recipes above
do. A finding the operator accepted lives in `waivers.txt` beside it.

**The checks.** Each finding prints its check number and name. The audit's table
`CHECKS` in `audit.py` is the one registry of their number, name, predicate and
the buckets each applies to:

| # | name | applies to | reports |
|---|---|---|---|
| 1 | `kind-and-priority` | open task cards | no kind label, or priority 0 |
| 2 | `markdown-links` | every card except `Done` | Markdown stored as characters instead of links |
| 3 | `removed-block-lines` | open task cards | a removed `repo:`, `site:`, `branch:` or `pr:` block line |
| 4 | `branch-links` | every card except `Done` | a link to a short-lived branch |
| 5 | `task-links` | every card except `Done` | an absolute task link, or a link to a missing card |
| 6 | `frozen-record` | every card except `Done` | a frozen card missing a date, reminder, colour or assignee |
| 7 | `freeze-reason` | every card except `Done` | a frozen card with no relation and no freeze comment |
| 8 | `handover-links` | `Validation` | no handover, a non-clickable `PR:` link, or a dead `Cards:` link |
| 9 | `done-handover` | `Done` | moved to `Done` after 2026-11-26 with no handover |
| 10 | `body-budget` | open task cards | body over 2,500 characters |
| 11 | `card-order` | open task cards | above a blocker, or below a lower-priority card in its band |
| 12 | `contract-buckets` | the project | not the six contract buckets in order |
| 13 | `column-progress` | open task cards | `percent_done` does not match the column |
| 14 | `handover-facts` | `Validation` | a recent handover missing a required fact |
| 15 | `done-bucket` | the project | the view's done bucket is not its own `Done` bucket |
| 16 | `stale-handover` | `Doing` | carries a handover and was not claimed or parked since |
| 17 | `waiting-label` | every card except `Done` | the `waiting` label and its `Waiting:` reason disagree |
| 18 | `placeholder-body` | open task cards | the body is only the Markdown placeholder |

**Bodies are strict** (`additionalProperties: false`): one field too many is a `422`. The error body is
`application/problem+json` (RFC 9457) carrying `title`, `status`, `detail`, `code` and usually an
`errors` array that names every invalid field, so read `detail` and `errors` rather than the status
alone. The bucket move takes `task_id` **only** — the column and the view are in the URL; `bucket_id`
and `project_view_id` in its body are ignored. `DELETE` answers `204` with an empty body. A `PATCH`
takes `application/merge-patch+json` (`application/json-patch+json` takes an RFC 6902 operation list
instead); a plain JSON body is documented as a merge patch, but the spec advertises the merge-patch
type, so name it explicitly.

**Each shell call is a fresh process.** `vjk` resolves the bot token on every call (see **The token**
above), so no recipe needs to source the secrets file or pass a token header by hand. A missing token
exits `2` rather than sending an unauthenticated call.

## Traps

| Symptom | Cause |
|---|---|
| a `302`, or `vjk: GET … returned 302` on a board read | the host was `vikunja.kub.local`, which redirects to `.internal`: `vjk` returns `302` and exits 1 rather than following it, where an earlier `curl -L` would drop the `Authorization` header and answer a `401` whose JSON has no `items` (so `jq: Cannot iterate over null`). Use `vikunja.kub.internal`. |
| `405 Method Not Allowed` on a create | v1 creates with `PUT` and updates with `POST`; v2 is the inverse. Check the `/api/vN` prefix before the verb. |
| `405` on `GET …/views/{v}/buckets/{b}/tasks` | that path is `PUT` only; read the board with `…/views/{v}/buckets/tasks` |
| a board read hands you buckets where you expected tasks | `…/buckets/tasks` answers `{"items": [bucket, …], "total": <bucket count>}`, each bucket with a `tasks` list; flatten `items[*].tasks`, and read `total` as the column count, not the card count |
| a column shows 100 cards but its `count` is higher | the read slices 100 tasks a column per page; read `&page=2,3,…` until each bucket has its `count`, or the long `Done` column is silently truncated |
| a page-2 loop never ends | the server slices per column, so a page adds cards only while a column still has them; stop when a page adds nothing, and never trust `per_page` to raise the 100 |
| `bucket_id` in a create body ignored, card lands in the first column | you called v1, which ignores it; v2 honours it |
| `422 validation failed` on a move | extra fields in the body, `position` for instance; the `errors` array names the field |
| `422` on a position write | `PUT /tasks/{id}/position` needs `project_view_id` as well as `position`; code `4026` names it |
| a card reads `bucket_id: 0` or `position: 0` | both are view-scoped: read the card through a view, not `GET /tasks/{id}` |
| a position you wrote is not the one stored, or other cards moved | the value fell below the API's minimum spacing and the server recalculated every position in the view; re-read the column |
| v2 lists look empty | v2 wraps lists in `{"items": [...], "total": …}`; v1 returns a bare array. `GET /info` reports `max_items_per_page`, the real per-page cap |
| a description shows `[label](url)` as characters | it was written without `format=markdown`; the API's default is `html`, and only `format` converts |
| a `PATCH …?format=markdown` stored the Markdown literally | a merge patch drops the query string; send `X-Vikunja-Format: markdown` in the header instead |
| a whole-task `PUT` emptied the description or dropped underline | the read was HTML, or the Markdown round-trip was lossy; send `format=html` unless the rich-text fields were edited, and use a `PATCH` for one field |
| a description reads empty with `?format=markdown` while `GET /tasks/{id}` answers `<!-- raw HTML omitted -->` | a read-modify-write wrote the reader's answer back: every HTML block the Markdown read will not render reads as that comment, and the write then stores the comment alone (the audit's check 18 catches an open card holding it). A body written empty through the same header stores the same comment. The text is gone — rewrite it, or take it back from the session that held it |
| a body repair left `priority` and `percent_done` at 0 | the `PUT` carried only `description`; `PUT /tasks/{id}` replaces the task, so use a `PATCH` with `X-Vikunja-Format: markdown` |
| a field another session changed came back as its old value | the write was a whole-task `PUT` from a stale read; write only the field you changed with `PATCH /tasks/{id}`, which leaves the rest alone |
| `bucket_id: 0` in a whole-task `PUT` answer | the write has no view, and the card keeps its column; place a newly created card with the bucket endpoint, but a body edit needs no move |
| the links in a description died after an edit | the edit was a `PATCH` without `X-Vikunja-Format: markdown`; the header is what converts |
| a comment shows `[#123](url)` literally | comments are stored as HTML; post with `?format=markdown` when the text carries Markdown |
| re-adding a label answers `403` | code `8001`, "this label already exists on that task" — it is already attached, not a permission failure |
| `PUT /tasks/{id}/labels/bulk` dropped a label another session added | that write replaces the whole label set, it does not merge; send the full desired set or use the per-label endpoints |
| re-creating a relation answers `409` | code `4008` (already exists) or `4023` (would create a cycle); treat an existing relation as done |
| moving into a bucket answers `412` | code `10004` means the bucket's task limit is reached; a second done bucket is `10005` |
| reading a `DELETE` answer dies on an empty body | `DELETE` answers `204` with no body; do not parse it |
| a `PUT` of the task moved it to another project | `project_id` is writable on update and moves the task; a write carrying a stale `project_id` does the same |
| `start_date: "0001-01-01T00:00:00Z"` and `null` lists | that is an unset date and an empty list, not data; treat `0001-` as empty and `null` as `[]` |
| `403` on `DELETE /tasks/{id}/permanent` | the bot may trash a card but cannot purge it; the card waits in the project's trash for the operator |
| a card lands above the card it waits on | the relation was written after the move, or the chain was read from the column alone — re-read the whole view and reposition |
| a move into `Done` answers 200 and `done` stays false | the view's `done_bucket_id` is `0` or names a deleted bucket; `PUT` the view with its own `Done` id (check 15) |
| the six contract buckets exist and new cards still avoid `Backlog` | the same dangling `default_bucket_id`, which the six-bucket create leaves at `0` |

## Board conventions

The card contract — one project per repository, labels, native priority, the body budget, creation,
handover and the refusal rule — is the instance's board rules (`~/.config/opencode/board-rules.md`,
copied into the instance from `config/opencode/board-rules.md`); the API enforces none of it and this
skill does not restate it. The project, view, bucket and label ids live in the instance's board file,
`ids.json`; read that file rather than rediscovering an id.
