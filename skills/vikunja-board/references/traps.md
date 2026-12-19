# Traps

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
