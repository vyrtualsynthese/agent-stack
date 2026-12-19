# Repairing a card body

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
