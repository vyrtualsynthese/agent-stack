# Creating a project board and fixing its done bucket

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
