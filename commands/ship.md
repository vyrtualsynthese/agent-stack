---
description: Run the suite, push, and open the pull request against develop, or main if there is none
---

Ship this branch. Target: $ARGUMENTS — empty means the current branch against `origin/develop`, or
`origin/main` where the remote has no `develop` (this stack's own is one); a branch name ships that
branch instead.

Follow the handover in `docs/agent/workflows-and-gates.md` and the branch model and commit hygiene
in `AGENTS.md` — fetch, rebase onto the integration branch (`origin/develop`, or `origin/main` where
there is none), the full suite
(`uv run --with-requirements requirements-dev.txt coverage run -m pytest -q`), push, pull request
against that branch. The suite is the gate: a failure stops the ship, and the failing tests are the
report. Never merge the pull request.
