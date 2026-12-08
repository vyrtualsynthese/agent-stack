# Shipped Commands Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every shipped slash command names only a file this repository ships, a declared dependency, or a rule the instance supplies at run time, and the suite gate comes from the repository being shipped.

**Architecture:** Three small rewrites of `commands/ship.md`, `commands/handover.md` and `commands/review.md`. No code, no new page. Verification is a grep-and-line-count gate because this repository ships Markdown and has no suite (README, "No test command").

**Tech Stack:** Markdown only; verified with `wc` and `grep`, plus the instance's `tests/test_commands.py` invariants copied as a shell check.

**Spec:** `docs/superpowers/specs/2026-12-08-shipped-commands-design.md`

## Global Constraints

- Each command file stays at or under **20 newlines** (`body.count("\n") <= 20`), the instance's `tests/test_commands.py::LINE_BUDGET`.
- Each command keeps a frontmatter `description:` line.
- `commands/ship.md` must contain `AGENTS.md` and `origin/develop`.
- `commands/review.md` must contain `requesting-code-review` and `origin/develop`.
- `commands/handover.md` must contain `vikunja-board` and `feature/`.
- No shipped command may contain `docs/agent/`, `uv run`, `requirements-dev.txt`, or `~/.opencode`.

## Review Focus

- A session runs `/ship` in a repository with **no** suite: the command must say so, not run a runner it guessed.
- A session runs `/handover` in an instance whose board rules are not AGENTS.md: the command must not claim an AGENTS.md heading that does not exist.
- A reader has superpowers installed but not this repository's skills: `requesting-code-review` must be attributed so its absence from `skills/` is not read as broken.

---

### Task 1: `commands/ship.md` cites a shipped rule and the repository's own suite

**Files:**
- Modify: `commands/ship.md` (whole file, 14 lines now)

**Interfaces:**
- Consumes: nothing.
- Produces: the wording other two commands do not reference.

- [ ] **Step 1: Record the current failure**

Run:
```bash
grep -n 'docs/agent/\|uv run' commands/ship.md
```
Expected: two hits (lines 8 and 10), proving both defects are present before the edit.

- [ ] **Step 2: Replace the file body with the corrected text**

```markdown
---
description: Run the repository's suite, push, and open the pull request
---

Ship this branch. Target: $ARGUMENTS — empty means the current branch against `origin/develop`;
a branch name ships that branch instead.

Follow the handover rule in `AGENTS.md` (§ Git workflow) — fetch, rebase onto the integration branch,
the repository's own suite, push, pull request against that branch. Take the suite command from the
repository being shipped: the one its `README` or CI workflow names. A repository with no suite says
so; the ship does not invent one. The suite is the gate: a failure stops the ship, and the failing
tests are the report. Never merge the pull request.
```

- [ ] **Step 3: Check the constraints**

Run:
```bash
grep -c '' commands/ship.md          # lines: must be <= 20
grep -n 'docs/agent/\|uv run\|requirements-dev' commands/ship.md   # must print nothing
grep -n 'AGENTS.md\|origin/develop' commands/ship.md               # must print both
```
Expected: a count ≤ 20, no defect hit, both required tokens.

- [ ] **Step 4: Commit**

```bash
git add commands/ship.md
git commit -m "🐛 fix(ship): take the suite from the repository being shipped"
```

### Task 2: `commands/handover.md` names the board the instance owns

**Files:**
- Modify: `commands/handover.md` (whole file, 13 lines now)

- [ ] **Step 1: Record the current failure**

Run:
```bash
grep -n 'Task board\|~/.opencode' commands/handover.md
```
Expected: two hits, the absent heading and the personal path.

- [ ] **Step 2: Replace the file body with the corrected text**

```markdown
---
description: Move the card to Validation with its handover comment and memory summary
---

Hand over the card. Target: $ARGUMENTS — empty means the card whose id follows `feature/` in the
branch name.

Follow the "Handing over" recipe in the `vikunja-board` skill, the `Memory` rule in `AGENTS.md`, and
the board rules of the instance that owns the board — this repository ships the skill, not the board.
Write the session's summary first, then move the card to `Validation` with `percent_done` 1.0 and the
handover comment: absolute `PR:` links, relative `Cards:` links. Finish with the `audit.py` beside
the skill — `--project <id> --task <card>` — where a non-zero exit means the handover is not done.
The project-wide run without `--task` is still the full-board pass and is not optional.
```

- [ ] **Step 3: Check the constraints**

Run:
```bash
grep -c '' commands/handover.md      # must be <= 20
grep -n 'Task board\|~/.opencode' commands/handover.md   # must print nothing
grep -n 'vikunja-board\|feature/\|audit.py' commands/handover.md   # all three must print
```
Expected: count ≤ 20, no defect hit, three required tokens.

- [ ] **Step 4: Commit**

```bash
git add commands/handover.md
git commit -m "🐛 fix(handover): point at the instance's board, not a missing heading"
```

### Task 3: `commands/review.md` attributes the superpowers skill

**Files:**
- Modify: `commands/review.md:10` (one sentence)

- [ ] **Step 1: Change the skill reference to name its source**

Replace:
```markdown
Follow the `requesting-code-review` skill.
```
with:
```markdown
Follow the `requesting-code-review` skill (superpowers', a dependency of this stack).
```

- [ ] **Step 2: Check the constraints**

Run:
```bash
grep -c '' commands/review.md        # must be <= 20
grep -n 'requesting-code-review (superpowers' commands/review.md   # must print
grep -n 'origin/develop' commands/review.md                        # must print
```
Expected: count ≤ 20 and both greps print.

- [ ] **Step 3: Commit**

```bash
git add commands/review.md
git commit -m "📝 docs(review): say which lane ships requesting-code-review"
```

### Task 4: Whole-branch verification and the config follow-up card

**Files:** none changed.

- [ ] **Step 1: Run the copied instance invariants**

Run:
```bash
set -e
for f in commands/review.md commands/ship.md commands/handover.md; do
  grep -q '^description: ' "$f"
  [ "$(grep -c '' "$f")" -le 20 ]
done
grep -q 'requesting-code-review' commands/review.md
grep -q 'AGENTS.md' commands/ship.md
grep -q 'vikunja-board' commands/handover.md
grep -q 'origin/develop' commands/ship.md
grep -q 'origin/develop' commands/review.md
grep -q 'feature/' commands/handover.md
! grep -rq 'docs/agent/\|uv run\|requirements-dev\|~/.opencode' commands/
echo "commands: invariants hold"
```
Expected: prints `commands: invariants hold`, exit 0.

- [ ] **Step 2: Prove the suite gate is now repository-owned**

Run:
```bash
grep -n 'suite' commands/ship.md
```
Expected: the line names the repository being shipped and says a repository with no suite says so; no runner name appears.

- [ ] **Step 3: File the `config` follow-up card**

On the `config` project (id 3), file one `task` card in `Backlog`, priority 3: rewrite
`tests/test_commands.py::test_ship_runs_the_suite_the_readme_documents` so it asserts `ship.md`
names no runner, and align the `/ship` row in `docs/agent/rules-and-skills.md`. Body carries
`Verification` naming the command that proves it.
