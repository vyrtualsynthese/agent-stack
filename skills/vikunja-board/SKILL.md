---
name: Vikunja Board
description: Use when reading or writing the Vikunja task board — listing cards, filing a task, moving it between columns, changing its fields, relating it, labelling it, freezing or thawing it, gating it on a condition it waits to be re-checked, handing it over, ordering it, or running its audit — through `vk` or the REST API, and when a call answers 405, 422 or "unexpected additional properties"
---

# Vikunja Board

One door: `vk`, the command below. The REST **v2** API is the fallback for the jobs `vk` does not
cover, and its recipes are further down. The v1 API is frozen and has inverted verbs, so a call that
answers `405` usually came from the wrong version. The `vikunja` MCP server is gone (card #1296):
`vk` is the one door, and there is nothing left to guess a tool name against.

## Which door

| Need | Use |
|---|---|
| anything a verb covers — read, create, update, move, place, relate, comment, label | `vk` |
| freeze a card, or thaw it | REST v2 — the fields and the reminder are a `PATCH` |
| edit or delete one comment | REST v2 |
| trash a card | REST v2 `DELETE /tasks/{id}` |
| create a project with its board | REST v2 — project, view, six buckets |
| check a card or a board | `python3 ~/.opencode/skills/vikunja-board/audit.py` |
| anything these recipes do not cover | `curl -s http://…/api/v2/openapi.json` — the instance serves its own spec, matching the deployed version |

## The command, first

`vk` is `~/.local/bin/vk`, from `opencode/bin/vk` in the `config` repo, and it is the cheap door for
everything the verbs cover. It reads `ids.json` beside this skill, so it never asks the API for a
project, a view or a bucket — that rediscovery was 136 calls in the 30 days to 2026-11-28.

| Job | Call | API calls |
|---|---|---|
| the card to start | `vk next config` | 1 |
| reserve the next card for a sweep | `vk take config --session ses_a [--slot N]` | 1, under a per-project lock; the only writer of a `Reservation:` |
| one card with its labels and comments | `vk card config 999` | card + comments, no board read |
| the board, or one column | `vk board config [--column Backlog]` | 1 |
| the cards, open or assigned to me | `vk ls config [--open] [--mine]` | 1, plus `/user` for `--mine` |
| move a task | `vk move config 950 Doing` | 1 |
| comment on a card | `vk say config 950 "Started."` | 1 |
| gate a card on a condition to re-check | `vk wait config 323 --reason "issue #54192 is open"` | 1 card read, a label, a comment |
| clear that gate after re-checking it | `vk wake config 323 --note "#54192 closed"` | 1 card read, a label delete, a comment |
| rewrite a description, fields kept | `vk body config 950 --body-file -` | 2 |
| change title, priority or progress, fields kept | `vk update config 950 --title "…" --priority 2 --percent 0.5` | 1 (a patch, no read) |
| attach a label, or detach one | `vk label config 950 reviewer` / `vk label config 950 reviewer --remove` | 1 |
| record a relation, or remove it | `vk relate config 950 blocked 973` / `vk relate config 950 blocked 973 --remove` | 1 |
| file a task in `Backlog`, or a split slice in `Idea` | `vk new config "Title" --body-file - --priority 2` / `vk new config "Slice" --idea --blocked-by 973` | 1 + a label, a relation each, and a place |
| place one card under another, or in its band | `vk place config 1008 --below 972` / `--top-of-band` / `--bottom-of-band` | 2 board reads + 1 position write |
| hand a task over | `vk move config 950 Validation --comment-file -` | comment, audit, move, `percent_done` |
| is a parent finished | `vk roll-up config 972` | 1, and it moves nothing |
| the workflow, or its page | `vk workflow` / `vk workflow --write` | 0 |
| what this project adds | `vk gates` | 0 |

The first argument is the project's title as `ids.json` spells it. `--body-file -` and
`--comment-file -` read the text from stdin, which keeps a multi-line body out of the shell quoting.
`vk update` refuses priority 4, which is the operator's, and `vk label` refuses `waiting`, `frozen`,
`feature` and `story`, because each carries a decision or a second write the generic verb cannot make.

A card whose blocker sits in `Idea` is split rather than waited on: file the dependent slice with
`vk new <project> "<slice>" --idea --blocked-by <idea card>`, then move the relation with
`vk relate <project> <original> blocked <idea card> --remove` and
`vk relate <project> <original> related <new card>` to keep the two linked. The original keeps its
column and its place.

`vk workflow` prints `opencode/board/workflow.json` rendered, `--write` rewrites
`docs/agent/board-workflow.md` from it, and `--check` fails when the page is stale. The moves and the
checks a handover must pass live in that one file, and the `board-gate` plugin refuses a move using the
same `requires` list, so one edit changes both. Do not edit the page by hand.

`vk gates` names the shared checks and then whatever the repository's `.opencode/pack.json` adds; see
[Project packs](https://github.com/vyrtualsynthese/config/blob/develop/docs/agent/project-packs.md).

The token comes from the environment, so an agent shell sources it first and in the same command:

```bash
set -a; . ~/.config/secrets/homelab.env; set +a; vk next config
```

Where no verb fits, the recipes below are still the door — and `ids.json` still holds the ids, so a
manual call reads them from the file rather than fetching them again. Freeze, thaw, a comment edit or
delete, a card's trip to the trash, and a new project's view and buckets are recipe-only.

## REST v2 recipes

Verified 2026-11-26 against Vikunja 2.8.0. Base `https://vikunja.kub.internal/api/v2` — the host is
whatever `BASE` holds at the top of `opencode/board/client.py`, not a hostname from memory. The calls
take `Authorization: Bearer $VIKUNJA_MCP_TOKEN` and `Content-Type: application/json`.

`$VIKUNJA_MCP_TOKEN` is the bot `bot-opencode` (id 2). `$VIKUNJA_API_TOKEN` is the operator `ashuv`
(id 1): an agent that uses it writes cards as the operator, which is the defect this rule exists to
prevent. If a write fails with the bot token, report the permission gap; do not borrow the operator's
identity.

| Job | Call |
|---|---|
| read a board, columns **with** cards | `GET /projects/{p}/views/{v}/buckets/tasks?page=N` — the answer is **buckets**, each carrying its own `tasks` and the column's `count`; one page holds at most 100 tasks a column and a larger `per_page` is ignored, so repeat with `&page=2,3,…` until every bucket has its `count` or a page adds nothing. An empty column carries no `tasks` key at all, so read it with `b.get("tasks", [])` |
| create a card in a column, converted | `POST /projects/{p}/tasks?format=markdown` `{"title": "…", "description": "…", "bucket_id": <col>, "position": <float>, "priority": 2}` → 201 |
| move a card to another column | `PUT /projects/{p}/views/{v}/buckets/{col}/tasks` `{"task_id": N}` → 200 |
| order a card inside its column | `PUT /tasks/{id}/position` `{"position": <float>, "project_view_id": <v>}` → 200 |
| comment on a card | `POST /tasks/{id}/comments` `{"comment": "…"}` → 201 |
| attach a label | `POST /tasks/{id}/labels` `{"label_id": N}` → 201 |
| detach a label | `DELETE /tasks/{id}/labels/{label}` → 204 |
| read a card's labels | `GET /tasks/{id}/labels` → `{"items": [...], "total": n}` |
| read a card's comments | `GET /tasks/{id}/comments` → `{"items": [...], "total": n}` |
| read a card's column without reading its board | `GET /tasks/{id}?expand=buckets` → `buckets[]`, each with `title` and `project_view_id` (the view it belongs to) |
| set a card's native state | `PATCH /tasks/{id}` with only the fields that change — `priority`, `percent_done`, `hex_color`, `start_date`, `due_date`, `reminders` → 200. A JSON Merge Patch writes the fields in the body and leaves the rest alone |
| assign the operator | `POST /tasks/{id}/assignees` `{"user_id": 1}` → 201; read them back with `GET /tasks/{id}/assignees` |
| change the title | `PATCH /tasks/{id}` `{"title": "…"}` — only the fields in the body are written; this endpoint cannot convert Markdown, so it never carries a description |
| edit a description without breaking its links | `vk body`, or `GET /tasks/{id}?format=markdown`, edit the text, then `PUT /tasks/{id}?format=markdown` with the whole task → 200. A `PUT` carrying only `description` answers 200 and zeroes `priority` and `percent_done` |
| remove a card | `DELETE /tasks/{id}` → 204 (trash); the bot gets `403` on `/permanent`, so the operator empties the trash |
| record that a card waits on another | `POST /tasks/{id}/relations` `{"relation_kind": "blocked", "other_task_id": N}` → 201; the inverse `blocking` lands on the other card |
| read what a card waits on | `GET /tasks/{id}` → `related_tasks.blocked`; the board read carries `related_tasks` on every card, but **not** inside a nested task |
| create a project | `POST /projects` `{"title": "<repo>", "identifier": "<REPO>", "description": "…"}` → 201 |
| give it a kanban view | `POST /projects/{p}/views` `{"title": "Board", "view_kind": "kanban"}` → 201 |
| add one bucket | `POST /projects/{p}/views/{v}/buckets` `{"title": "Idea"}` → 201 |

**A whole-task write starts from a Markdown read.** `GET /tasks/{id}` answers the description as
HTML (`<p>…</p>`), while `PUT /tasks/{id}?format=markdown` parses what it is sent as Markdown. HTML is
not Markdown, so the body does not survive: verified 2026-11-27 on 2.8.0, the `PUT` answers `200`
and stores an **empty description**. Read with `GET /tasks/{id}?format=markdown`, edit that object,
and `PUT` the same object back. The write
replaces the task, so a payload carrying only the field being repaired writes every other field back
as its zero value; `vk body` sends the whole object for exactly this reason. A read that is not
Markdown never feeds a whole-task `PUT`. That `PUT` also answers with `bucket_id: 0`,
because the write has no view to place the card in, so the body and the move are two calls: write the
body first, then place the card with the bucket endpoint.

**A field change is a patch, not a whole-task write.** `PATCH /tasks/{id}` is a JSON Merge Patch
(`Content-Type: application/merge-patch+json`): it writes the fields in the body and leaves every
other field alone. It needs no read, so it has no read-to-write window in which another session's
change can be put back as its old value. `vk update` and the `percent_done` a move writes take that
route. The whole-task `PUT` is only for a description, whose Markdown the API has to convert; a
`PATCH` ignores `format` and would store the Markdown as literal text.

**Placing a card.** `position` sorts ascending, and it is saved per view, so a create's `position` is
not dependable on its own: create, record the dependency relations, then `PUT /tasks/{id}/position`,
then read the column back. Two rules decide the place. A card sits directly below every card it waits
on in that column, directly or through a chain. A card that waits on nothing in its column sits above
the first card at or below its band — the bands are the native priority, **5 first and 0 last, ties in
either order**. The column's order is its position order: `read_board` keeps whatever order the
bucket endpoint answered and promises nothing, so sort the column by `position` before indexing it —
`vk` and the audit both do:

The column is the authority on whether a card is finished, and `done` is only a hint: a card in
`Done` whose flag lags is finished, and a card in `Doing` whose flag says done is still open (the
audit's check 15 shows how the flag and the column drift apart). `cardstate.py` in `opencode/board/`
is the one implementation, read by `vk` and the audit. Its `blocker_holds(column, flag)` is the
release rule the dependency walks share, so the snippet below imports it rather than restating which
columns release.

Moving one card by hand is `vk place config 1008 --below 972`, or `--top-of-band` /
`--bottom-of-band` to put it at an edge of its own priority band. It writes that card's position and
no other, refuses an anchor in another column, and reads the column back to print the card's new
index. A repair that renumbers the column to fix one card erases every other writer's places.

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
    j = next((n for n, c in enumerate(cards) if band(c) >= band(new)), len(cards))

if not cards:          pos = 1
elif j == 0:           pos = cards[0]["position"] / 2
elif j == len(cards):  pos = cards[-1]["position"] + 1_000_000
else:                  pos = (cards[j - 1]["position"] + cards[j]["position"]) / 2
```

`j` is the index the card goes at. `waiting_on` needs the whole view indexed, because a nested
`related_tasks` comes back empty: the chain is walked through `board`, which is why the board read
comes before the placement, not the single column.

**Two sessions, one column.** v2 has no lock and no conditional write, so a second write that lands
after another session changed the column is not refused. Write one card only: re-read the board
immediately before `PUT /tasks/{id}/position`; write the position, body and labels of the card this
session created or claimed and no other; never renumber a column to tidy it; and when the re-read
shows a card you did not file, a card that changed column or a card that vanished, name it on one
`Concurrent:` line in the handover. The line is best effort.

Two filings in one batch are the case the discipline alone does not cover: a new card sits at a
provisional place near the top of its column until its position write lands, so two `vk new` calls
started together could each read the other's card there and treat a card at or below its own
priority as the head of its band (#1291). `vk new` therefore holds the project's lock — the same one `vk take` holds —
across the create, the board read and the position write, and a batch files one card after another.
A later call can still fail after the create landed — the label, a relation, the board read or the
position write — and leave the card at that provisional place. `vk new` catches it and makes one
recovery write from a fresh board read, placing the card in its band; the command still exits
non-zero and names the card. When the recovery write fails too, the error names a `vk place`
command, and the card stays in its column so that command finds it; until it runs, a later filing can
still read the provisional card. Once the recovery write lands, the next filing reads a placed card,
not a provisional one (#1301).
The long form is `docs/agent/board-and-worktrees.md`.

**Waiting on a condition outside the board.** A card that cannot start until an upstream release or a
fixed tool version is re-checked carries the native `waiting` label and a `Waiting:` comment with the
condition. Do not use a `blocked` relation: that names another card, and there is no card for an
upstream issue. Do not use `frozen`: that is the operator's date-and-reminder protocol. The label is
what `vk take` and `vk next` read from the board, so the card costs no take and no session until the
condition arrives, and it stays in its column with its reason.

```bash
vk wait config 323 --reason "anomalyco/opencode#54192 is still open; re-check when it closes"

# A re-check that still finds it open repeats the command with the new date/reason.
vk wait config 323 --reason "re-checked 2026-12-02 on 2.4.3: #54192 still open"

# The trigger arrived: one command removes the label and records what was found.
vk wake config 323 --note "#54192 closed on 2026-12-10; 2.4.4 carries the fix"
```

A `Claim:` or a `Reservation:` after the marker does not clear it; only `vk wake` writes the `Woke:`
block that does. The audit's check 17 fails a `waiting` label with no reason and a `Waiting:` reason
with no label. Marking an existing card is `vk wait`; there is no separate migration. `vk label`
refuses `waiting` and `frozen` for the same reason: each carries a second write the generic verb
cannot make.

**Freezing a card.** The operator sets `frozen`; an agent does it only on an explicit instruction. The
card then carries the three facts the contract names, and a reminder that brings it back:

1. `POST /tasks/{id}/labels` `{"label_id": 10}` — `frozen`.
2. `PATCH /tasks/{id}` `{"hex_color": "6e7781", "start_date": "<the day it froze>"}` — only the
   fields in the body are written.
3. `POST /tasks/{id}/comments` `{"comment": "Frozen — <why>; ends when <condition>."}`. The comment's
   own timestamp is the second record of the date.
4. `POST /tasks/{id}/relations` `{"relation_kind": "blocked", "other_task_id": N}` when a card holds
   it, and copy that card's `due_date` into this one in the same `PATCH` that sets the rest. No blocker
   with a date, and no date from the operator, means the freeze is incomplete: stop and ask.
5. A second `PATCH` with `"reminders": [{"reminder": "<one day before due, at 09:00>",
   "relative_period": -86400, "relative_to": "due_date"}]`.
6. `POST /tasks/{id}/assignees` `{"user_id": 1}`. Assignment subscribes the operator, and Vikunja
   notifies subscribers and assignees, so this is what makes the reminder reach a human.

**Thawing a card** is the inverse: `DELETE /tasks/{id}/labels/10`, a `PATCH` that clears `hex_color`,
`start_date` and `reminders` by sending `null` for each, and a comment `Unfrozen — <what changed>.`. The relation stays if it is
still true, and the assignee stays: the card is the operator's decision.

**Handing over.** When a card moves to `Validation`, set `percent_done` to 1.0 with a `PATCH` — `vk
move` does it for you — then comment:

```text
Handover
PR: [#123](https://github.com/vyrtualsynthese/config/pull/123)
Cards: [/tasks/704](/tasks/704)
Memory: the hook-surface probe and what it settled
Verification: <what you ran and what it printed>
```

A `Memory:` line names the session's summary, and a `Verification` line names what proved the
change — the command and its result. The specimen puts all four in the comment, so following it
satisfies the gate and the audit at once. The `board-gate` plugin refuses the move into `Validation`
when any of the four is missing or when the audit has a finding on that card, so write them before
the move rather than after it. One `PR:` line per pull request and `PR: none` when there is none; one
`Cards:` line per related card and `Cards: none` when there is none. An absolute card link and a
relative PR link are both defects: the card link is relative, the PR link is absolute. The block
above is what a session copies, and neither a `Security:` nor an `Observability:` line is in it: add
the one your change needs.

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
observability pass first, where the repository has one; the session runs it, not a subagent, and in
`homelab` it is the repository's observability skill beside
[`homelab/docs/observability-conventions.md`](https://github.com/vyrtualsynthese/homelab/blob/develop/docs/observability-conventions.md).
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
GET  /projects/{p}/views/{v}            # read it, keep the whole body
PUT  /projects/{p}/views/{v}            # the same body, with both ids set
     {"default_bucket_id": <Backlog>, "done_bucket_id": <Done>}
```

The audit's check 15 reports a view whose `done_bucket_id` is not its own `Done` bucket. The fix on
an existing board is the same `PUT`; the cards already parked in `Done` behind the dangling id keep
`done: false`, so each one is then marked with `PATCH /tasks/{id}` `{"done": true}` — the move cannot
retroactively mark them.

**Repairing a body.** `vk body config <id> --body-file -` reads the card as Markdown, replaces only
its description and writes the whole card back, so `priority`, `percent_done` and the rest keep their
values. A body over the budget is refused before the read, with the count and the limit, so a repair
cannot leave a card the audit will reject. A description written without `format=markdown` stores
`[label](url)` as characters; a Markdown read hands them back unchanged, and the Markdown write
rewrites them into anchors. A branch link becomes plain text, a dead card link is corrected or
removed, and the block lines `repo`, `site`, `branch` and `pr` are dropped in the same rewrite.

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
the script looks for them in this order: `$VIKUNJA_BOARD_DIR`, then `opencode/board` and `board` at
every ancestor of the skill file (which covers the in-repo checkout and a repository that carries the
skill as a submodule, and is what CI resolves), the `board` directory beside the installed `vk`
command, then `~/.opencode/board`. `vk move` finds the audit the
same way, from its own location. `--project <id|name>` checks one project, `--all` checks every board
project except `alerts`, and `--project <p> --task <id>` checks one card together with the
project-level findings that apply to every card; exit 1 is a finding, 0 is clean, 2 is a missing token
or a target that is not a board. It never fixes anything — the recipes above do. A finding the
operator accepted lives in `waivers.txt` beside it.

**Bodies are strict** (`additionalProperties: false`): one field too many is a `422`. The bucket move
takes `task_id` **only** — the column and the view are in the URL.

**Each shell call is a fresh process.** `VIKUNJA_MCP_TOKEN` has to be sourced inside the command
(`set -a; . ~/.config/secrets/homelab.env; set +a`) or the first calls answer `401`.

## Traps

| Symptom | Cause |
|---|---|
| a `302`, or `jq: Cannot iterate over null` on a board read | the host was `vikunja.kub.local`, which redirects to `.internal`: the 302 body is not JSON, and `curl -L` follows the redirect without the `Authorization` header, so the answer is a `401` whose JSON has no `items`. Use the host in `vk`'s `BASE`. |
| `405 Method Not Allowed` on a create | v1 creates with `PUT` and updates with `POST`; v2 is the inverse. Check the `/api/vN` prefix before the verb. |
| `405` on `GET …/views/{v}/buckets/{b}/tasks` | that path is `PUT` only; read the board with `…/views/{v}/buckets/tasks` |
| a board read hands you buckets where you expected tasks | `…/buckets/tasks` answers the columns, each with a `tasks` list; flatten it |
| `bucket_id` in a create body ignored, card lands in the first column | v1 ignores it; v2 honours it |
| `422 validation failed` on a move | extra fields in the body, `position` for instance |
| a card reads `bucket_id: 0` | it is view-scoped: read it through a view, not `GET /tasks/{id}` |
| v2 lists look empty | v2 wraps lists in `{"items": [...], "total": …}`; v1 returns a bare array |
| a description shows `[label](url)` as characters | it was written without `format=markdown`; the API's default is `html`, and only `format` converts |
| a whole-task `PUT` emptied the description | the read was HTML and the write asked for Markdown; read with `?format=markdown` and `PUT` that same object back |
| a body repair left `priority` and `percent_done` at 0 | the `PUT` carried only `description`; `PUT /tasks/{id}` replaces the task, so use `vk body` or send the whole Markdown-read object back |
| a field another session changed came back as its old value | the write was a whole-task `PUT` from a stale read; write only the field you changed with `PATCH /tasks/{id}`, which leaves the rest alone |
| `bucket_id: 0` in a whole-task `PUT` answer | the write has no view, and the card keeps its column; place a newly created card with the bucket endpoint, but a body edit needs no move |
| the links in a description died after an edit | the edit was a `PATCH`; that endpoint cannot convert, so a description is a `PUT …?format=markdown` |
| `start_date: "0001-01-01T00:00:00Z"` and `null` lists | that is an unset date and an empty list, not data; treat `0001-` as empty and `null` as `[]` |
| `403` on `DELETE /tasks/{id}/permanent` | the bot may trash a card but cannot purge it; the card waits in the project's trash for the operator |
| a card lands above the card it waits on | the relation was written after the move, or the chain was read from the column alone — re-read the whole view and reposition |
| a move into `Done` answers 200 and `done` stays false | the view's `done_bucket_id` is `0` or names a deleted bucket; `PUT` the view with its own `Done` id (check 15) |
| the six contract buckets exist and new cards still avoid `Backlog` | the same dangling `default_bucket_id`, which the six-bucket create leaves at `0` |

## Board conventions

The process is the contract in `~/.config/opencode/AGENTS.md` §Task board, shown with its specimens on
`docs/agent/board-and-worktrees.md` of the `config` repo; the API enforces none of it. One project per
non-archived GitHub repository, created with its first card, and a session uses the project of the
repository it works in:

| project | id | kanban view | Backlog bucket | checkout path |
|---|---|---|---|---|
| `homelab` | 2 | 13 | 13 | /home/vsynthese/projets/homelab |
| `config` | 3 | 17 | 85 | /home/vsynthese/projets/config |
| `ashuvidz-website` | 4 | 22 | 87 | /home/vsynthese/projets/ashuvidz-website |
| `ashudev-website` | 5 | 27 | 89 | /home/vsynthese/projets/ashudev-website |
| `ashuvidz-creator` | 8 | 42 | 95 | /home/vsynthese/projets/scripts/creator |
| `infra-main` | 12 | 71 | 127 | /home/vsynthese/projets/infra-main |
| `handbook` | 14 | 84 | 155 | /home/vsynthese/projets/handbook |
| `vikunja-board` | 23 | 128 | 233 | /home/vsynthese/projets/vikunja-board |
| `agent-stack` | 24 | 133 | 245 | /home/vsynthese/projets/agent-stack |
| `board-workflow` | 25 | 137 | 254 | /home/vsynthese/projets/board-workflow |

The table above is `ids.json` beside this skill, with every column's bucket id as well; its last column
is where the project's checkout lives on disk. Read that file rather than rediscovering an id, and add
the row on the pass that creates a new project. `alerts` (9)
is left out on purpose: Alertmanager's project is never a session's, and the audit refuses it. The
labels are `feature` 1, `story` 2, `task` 3, `implementer` 6, `reviewer` 7, `frozen` 10 for the
operator alone, and `waiting` 16 for the gate described above, also in `ids.json`. The four
`priority/*` labels (11–14) are retired: the tier lives in
the native `priority`, and the labels stay only so `Done` history keeps its chips. The `agent` and
`operator` labels are retired too: `created_by` says who wrote the card.

Native `priority` is the tier: 5 for critical (done as soon as it is seen), 3 for high (ahead of any
feature work), 2 for medium and 1 for low (they wait); 4 (Urgent) is the operator's and 0 is a defect
on a task card. The agent chooses the number, so the operator never has to ask what a tier means.

The body is an optional `Docs:` line, then what and why, then `Verification` — 2,500 characters of
Markdown at most, structure free. A subtask is a `- [ ]` line inside the description, never a card; a
card that cannot start before another records it as a `blocked` relation; a leaf hands over with a
comment carrying `PR:` and `Cards:` links. Agents move **tasks** only — never a feature or story, never
anything into `Done`.

A session creates `task` cards only, and files them in `Backlog`, except the slice split off an `Idea`
blocker, which is filed in `Idea`. A card's parent is its story, or its
feature when it has no stories; its title is an imperative sentence; it carries one kind label and one
native priority. Work that finished outside a session goes `Backlog` → `Validation` with what was
verified and its handover comment. A card that cannot finish stays in `Doing` with a comment naming
what stops it. A report carries no second todo list — no markdown checklist, no "remaining work"
section; if it is work, it is a card.

A refusal turns into work, not into a column for the card. The refused card returns to `Doing` at
`percent_done` 0.5 — the same 0.5 a card the session stops partway carries — and the refusal comment
is what says why; it does not go to `Backlog`, because `Backlog` means nobody has started it, and this
card was started. The operator files the follow-up: each thing they want changed becomes a `task` card
in `Backlog`, filed in the same breath, its body saying what to change and naming the refused card
with a relative `[/tasks/<id>](/tasks/<id>)` link, plus a `blocked` relation when it cannot start
before the refused card is fixed. No command and no plugin files it: a refusal is a judgement, and
what to change is the operator's to say.
