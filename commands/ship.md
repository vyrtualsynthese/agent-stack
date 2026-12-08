---
description: Run the repository's suite, push, and open the pull request
---

Ship this branch. Target: $ARGUMENTS — empty means the current branch against `origin/develop`, or
`origin/main` where the remote has no `develop` (this stack's own is one); a branch name ships that
branch instead.

Follow the handover rule in `AGENTS.md` (§ Git workflow) — fetch, rebase onto the integration branch,
the repository's own suite, push, pull request against that branch. Take the suite command from the
repository being shipped: the one its `README` or CI workflow names. A repository with no suite says
so; the ship does not invent one. The suite is the gate: a failure stops the ship, and the failing
tests are the report. Never merge the pull request.
