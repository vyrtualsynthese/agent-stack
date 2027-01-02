---
name: vikunja-board
description: Use when reading or writing the Vikunja task board — listing cards, filing a task, moving it between columns, changing its fields, relating it, labelling it, freezing or thawing it, gating it on a condition it waits to be re-checked, handing it over, ordering it, or running its audit — through the REST v2 API with `vjk`, and when a call answers 405, 422 or "unexpected additional properties", or a Markdown description or comment landed as literal text
---

# Vikunja Board

The REST **v2** API is the door. The v1 API is frozen and inverts the verbs (it creates with `PUT`
and updates with `POST`; v2 is the opposite), so a call that answers `405` usually came from the wrong
version. The `vikunja` MCP server was removed in card #1296. The board calls run through `vjk` on
`PATH` — shipped as `bin/vjk` in this repository and linked by the instance — a thin transport over
the Vikunja REST v2 API that holds HTTP, the base URL and the bot token and knows no board verb;
what is left is this page and `audit.py` as the check.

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

**A card whose blocker sits in `Idea` is split, not waited on.** Create the dependent slice in `Idea`
with its own `blocked` relation, then `vjk DELETE '/tasks/{original}/relations/blocked/{idea}'` and
`vjk POST '/tasks/{original}/relations' --data '{"relation_kind": "related", "other_task_id": <new>}'`.
The original keeps its column and its place.

## References: read this when

The full call table, edge moves, handover lines and traps live in these files; load one only when the
job needs it. If a reference cannot be read, the job table above is the fallback: it names every job's
call, the token section covers auth and the audit section below covers the check.

- `references/recipes.md` — read when a job is not in the table above, when a call answers `405`, `422`
  or "unexpected additional properties", or when writing rich text: the full `vjk` recipe table,
  response shapes, `PATCH`/`PUT` rules for Markdown and strict bodies, and the `vjk` options.
- `references/placement.md` — read when filing, moving or ordering a card, before reporting its order,
  or before handing a card over: position bands, the placement snippet, concurrent writers, two
  filings in a batch, and the read-back check.
- `references/body-repair.md` — read when repairing a card's description: the Markdown read and write,
  the budget, dead links and the removed block lines.
- `references/handover.md` — read when handing a card over: the four facts, the `Security:`,
  `Observability:` and `Improvements:` lines, and the move to `Validation` (run the read-back in
  `references/placement.md` first).
- `references/waiting-and-freezing.md` — read when gating a card on an outside condition, or freezing
  or thawing it: the `waiting` label and `Waiting:`/`Woke:` comments, the freeze facts and reminder,
  and the thaw inverse.
- `references/project-setup.md` — read when creating a project's board, its view and six buckets, or
  fixing a view whose `done_bucket_id` is not its own `Done` bucket.
- `references/traps.md` — read when a call answers an unexpected status or a write lands wrong:
  symptoms with their causes, from a redirect to a dangling done bucket.

## The audit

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
one card together with the project-level findings that apply to every card (check 12's bucket order,
check 15's done bucket), so an open finding on another card does not fail the handover being audited; it does not
waive the project audit, which remains `--project <id>` without `--task`. Exit 1 is a finding, 0 is
clean, 2 is a missing token or a target that is not a board. It never fixes anything — the job table
and `references/recipes.md` do. A finding the operator accepted lives in `waivers.txt` beside it.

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
| 19 | `handover-summary` | `Validation` | a new handover without a Summary prose paragraph |
| 20 | `body-summary` | open task cards | a new bot card without a Summary prose paragraph |

## Board conventions

The card contract — one project per repository, labels, native priority, the body budget, creation,
handover and the refusal rule — is the instance's board rules (`~/.config/opencode/board-rules.md`,
copied into the instance from `config/opencode/board-rules.md`); the API enforces none of it and this
skill does not restate it. The project, view, bucket and label ids live in the instance's board file,
`ids.json`; read that file rather than rediscovering an id.
