---
description: Run the suite, push, and open the pull request against develop or main in the handbook
---

Ship this branch. Target: $ARGUMENTS — empty means the current branch against `origin/develop`;
a branch name ships that branch instead.

Follow the handover in `docs/agent/workflows-and-gates.md` and the branch model and commit hygiene
in `AGENTS.md` — fetch, rebase onto `origin/develop`, the full suite
(`uv run --with-requirements requirements-dev.txt coverage run -m pytest -q`), push, pull request
against `develop` — or against `main` in the `handbook`, which has no integration branch
(§ Git workflow). The suite is the gate: a failure stops the ship, and the failing tests are the
report. Never merge the pull request.
