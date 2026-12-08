# Design: the shipped slash commands point at what exists

Card: [/tasks/1338](https://vikunja.kub.internal/tasks/1338) · 2026-12-08

## Intent

Three slash commands (`commands/review.md`, `ship.md`, `handover.md`) are installed into every
instance. Each named something that does not exist where it runs: an instance page that is not
installed, an AGENTS.md heading this repository does not have, or a fixed test command that belongs
to one repository. A command that dead-ends is worse than no command, because a session follows it.

The rule is the repository's own (README, "No test command"; `docs/workflows/gates.md`, "this
repository ships the rule and the order; the instance ships the gate"): a shared file names only
what this repository ships, a declared dependency, or a fact the instance supplies at run time.

## What is wrong, measured at `main` c86bf8d

| file | defect |
|---|---|
| `commands/ship.md:8` | `docs/agent/workflows-and-gates.md` is a `config` page, installed nowhere (`~/.config/opencode/docs` does not exist). |
| `commands/ship.md:10` | Hardcodes config's suite `uv run --with-requirements requirements-dev.txt coverage run -m pytest -q`. This repository's own suite was dropped in PR #18, so shipping it here fails immediately. |
| `commands/handover.md:8-9` | Names AGENTS.md's "Task board" section — absent (the board rules are the instance's `~/.opencode/board-rules.md`); carries the personal path `~/.opencode/skills/vikunja-board/audit.py`. |
| `commands/review.md:10` | Names `requesting-code-review`, which is a superpowers skill — a declared dependency (README, "Dependencies"), so it exists, but the command does not say where it comes from. |
| `AGENTS.md` (4 lines) | Same class of dead pointer to `docs/agent/*`. Out of scope: separate card. |

## Approaches

- **A. Point at the rule, let the repository supply the command (chosen).** Each command cites
  shipped files or the declared dependency and defers the runner to the shipped repository. Smallest
  diff, no duplication.
- **B. A runner ladder inside `ship.md`.** Self-contained, but copies `verify`'s detection ladder
  (config `docs/agent/rules-and-skills.md:232`), breaks the 20-line thin-prompt budget, and drifts.
- **C. Move the commands into `config`.** Contradicts the settled design
  (`docs/superpowers/specs/2026-12-04-harness-agnostic-skills-design.md` §6.6: the commands are the
  shared entry points).

## The change

**`commands/ship.md`** — cite `AGENTS.md` § Git workflow (exists here) instead of the instance page;
make the suite the repository's own:
`the suite command the repository being shipped names in its README or CI workflow; a repository
with none says so, and the ship does not invent one`. Keep the branch sentence, the gate sentence
and "never merge".

**`commands/handover.md`** — keep the `vikunja-board` skill and the `Memory` rule in `AGENTS.md`
(both exist); replace "the 'Task board' rules in AGENTS.md" with "the board rules of the instance
that owns the board" (this repository ships the skill, not the board, per
`docs/workflows/index.md:37`); replace the absolute audit path with "the `audit.py` beside the
skill".

**`commands/review.md`** — keep `requesting-code-review` and say it is superpowers', a declared
dependency. No other change.

**Invariants kept** so the instance's `tests/test_commands.py` keeps passing except for the one test
that pins the suite line: description present, `AGENTS.md`/`vikunja-board`/`requesting-code-review`
named, `origin/develop` still in `review`/`ship`, `feature/` in `handover`, at most 20 lines each.

## Consequences outside this repository

`config/tests/test_commands.py::test_ship_runs_the_suite_the_readme_documents` reads config's README
and asserts its pytest line is inside `ship.md`. The pin moves with the release, so config turns red
until that test is rewritten (assert the command names no runner instead) and its
`docs/agent/rules-and-skills.md` `/ship` row is aligned. That is a `config` card, opened from this
session, ordered after this pull request is merged and the pin bumped.

## Not this card

- `AGENTS.md`'s four `docs/agent/*` pointers (same defect, different file).
- `skills/vikunja-board/SKILL.md`'s own instance paths and its "AGENTS.md §Task board" line.
- Any documentation page: this repository has no command catalogue, and the change adds no page.

## What is left to the builder

The exact wording, inside the 20-line budget and the invariants above.
