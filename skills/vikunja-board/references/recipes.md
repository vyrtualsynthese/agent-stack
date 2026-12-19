# REST v2 recipes

A job the recipes do not cover — freezing, thawing, a new project's view and buckets — is spelled out in the reference that names it, and the instance serves its own spec at `/api/v2/openapi.json`. Editing a comment in place is not a recipe here: delete it (`vjk DELETE '/tasks/{id}/comments/{comment}'`) and post the corrected text.

Verified 2026-11-26 and measured again 2026-12-07 on the live 2.8.0 instance. Its spec at
`/api/v2/openapi.json` is the reference for shapes, but it is wrong about the bucket read's
pagination — it calls the read "not paginated", and the instance slices 100 tasks a column — so where
the two disagree, the measured instance wins. Base `https://vikunja.kub.internal/api/v2` —
`vjk` uses that unless `VIKUNJA_BASE` overrides it; never a hostname from memory.

`vjk` resolves the bot token itself (see **The token** in `SKILL.md`). It sends `Content-Type: application/json`
when a body is present and defaults `PATCH` to `application/merge-patch+json`; `--content-type`
overrides it. Its options are in its usage (run it with no arguments): `--data '<json>'`,
`--data @file` or `--data -` (stdin), `--content-type TYPE`, and repeatable `--header 'Name: Value'`.
It refuses redirects, so the token is never forwarded to another host. It signs with the bot token
only, never the operator's `$VIKUNJA_API_TOKEN` (see **The token** in `SKILL.md`).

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

**Bodies are strict** (`additionalProperties: false`): one field too many is a `422`. The error body is
`application/problem+json` (RFC 9457) carrying `title`, `status`, `detail`, `code` and usually an
`errors` array that names every invalid field, so read `detail` and `errors` rather than the status
alone. The bucket move takes `task_id` **only** — the column and the view are in the URL; `bucket_id`
and `project_view_id` in its body are ignored. `DELETE` answers `204` with an empty body. A `PATCH`
takes `application/merge-patch+json` (`application/json-patch+json` takes an RFC 6902 operation list
instead); a plain JSON body is documented as a merge patch, but the spec advertises the merge-patch
type, so name it explicitly.

**Each shell call is a fresh process.** `vjk` resolves the bot token on every call (see **The token**
in `SKILL.md`), so no recipe needs to source the secrets file or pass a token header by hand. A missing token
exits `2` rather than sending an unauthenticated call.
