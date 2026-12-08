# Handover move past the gate's audit — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a `Doing` card that already carries its handover move into `Validation` through the board gate, without a decoy `Claim:` comment.

**Architecture:** The gate runs `audit.py --task` *before* the move, so the audit judges the card as still in `Doing` and check 16 (a `Doing` card carrying a handover) or check 13 (1.0 in `Doing`) refuses the very move that fixes the card. The audit gains `--moving-to <column>`, valid only with `--task`; for the card about to enter `Validation` it skips checks 13 and 16, while every other check and the whole-board run stay unchanged. The gate passes the flag on the run it already makes. Board card: [#1435](https://vikunja.kub.internal/tasks/1435).

**Tech Stack:** Python 3 (`audit.py`, stdlib only), Node.js ESM (`board-gate` plugin), pytest fixtures that import the vendored `audit.py`.

**Spec:** the card #1435 body (this plan ships no separate spec).

## Global Constraints

- Two repositories, in this order: `agent-stack` (the audit and the skill page), then `config` (the gate, its tests, the docs page, and the `vendor/agent-stack` submodule bump). Neither repo has `develop`; feature branches fork from `main`.
- Only checks 13 and 16 are suppressed, and only for the card named by `--task` when `--moving-to Validation` is given. A whole-project or `--all` run never suppresses anything.
- No behaviour change for any other move or column.

## Review Focus

- A whole-board run must still report a stale `Doing` card that carries a handover (check 16) and a card at 1.0 in `Doing` (check 13).
- `--moving-to` without `--task` must be refused as a usage error, not silently ignored.
- The gate must pass the *target* the move names, not a hard-coded `Validation`, so a future gated column inherits the rule.

---

### Task 1: `--moving-to` in the audit (agent-stack)

**Files:**
- Modify: `skills/vikunja-board/audit.py` (`check_13`, `check_16`, `findings`, `parse_args`, `_run`)
- Modify: `skills/vikunja-board/SKILL.md` (the audit section and the handover recipe)

**Interfaces:**
- Produces: a card dict key `moving_to` (str column title) set only on the card named by `--task`, read by `check_13` and `check_16`.

- [ ] **Step 1: Write the failing test** in `config/tests/test_board_audit.py` (run from the config worktree in Task 3; this step is written here so both sides agree) — a `Doing` card carrying a handover passed through `findings()` with `moving_to="Validation"` yields no finding, and the same card without the key still yields check 16.
- [ ] **Step 2: Run it, expect it to fail.**
- [ ] **Step 3: Implement** `--moving-to` in `audit.py`: `check_13` and `check_16` return `[]` when `card.get("moving_to") == "Validation"`; `parse_args` adds `--moving-to` and errors when `--task` is absent; `_run` sets the key on the card whose id is `args.task`.
- [ ] **Step 4: Run the test, expect it to pass.**
- [ ] **Step 5: Update `SKILL.md`** — the handover recipe says the gate passes `--moving-to Validation`; the audit section documents the flag.
- [ ] **Step 6: Commit** (`🐛 fix(board): let the gating audit accept a handover it is about to land`) and open the PR against `main`.

### Task 2: the gate passes the target (config)

**Files:**
- Modify: `opencode/overlay/plugins/board-gate/index.js` (`runAuditTask`, the Validation branch)
- Modify: `opencode/overlay/plugins/board-gate/index.test.mjs`

**Interfaces:**
- Consumes: `runAudit(project, taskId, target)` — the seam gains a third argument.

- [ ] **Step 1: Extend the harness test** — a `Doing` card carrying a handover moves to `Validation` when the audit answers 0, and the fake `runAudit` records `[project, taskId, "Validation"]`.
- [ ] **Step 2: Run `node --test`, expect failure** (the third element is absent).
- [ ] **Step 3: Implement** — the handler passes `"Validation"` to `seams.runAudit`; `createSeams` forwards it; `runAuditTask` appends `--moving-to <target>` when given.
- [ ] **Step 4: Run `node --test`, expect pass.**

### Task 3: fixtures, docs and the submodule bump (config)

**Files:**
- Modify: `tests/test_board_audit.py` (the Task 1 fixture, plus a whole-board regression)
- Modify: `docs/agent/board-and-worktrees.md` (the audit section, lines ~478-484)
- Modify: `vendor/agent-stack` (submodule pointer to the Task 1 commit)

- [ ] **Step 1: Add the audit fixtures** — per-card `moving_to` suppresses 13/16; a project run with the same card still reports 16.
- [ ] **Step 2: Run `python3 -m pytest tests/test_board_audit.py tests/test_board_gate.py -q`**, expect pass.
- [ ] **Step 3: Run the full suite** `python3 -m pytest -q`, expect zero failures.
- [ ] **Step 4: Update the docs page** so the sentence "the audit run that gates the move therefore cannot refuse the move that fixes the card" is true of the shipped code, naming `--moving-to`.
- [ ] **Step 5: Commit, push, PR against `main`.**
