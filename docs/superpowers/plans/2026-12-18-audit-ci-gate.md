# Audit CI gate Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Restore an offline test and lint gate for `audit.py` and the tree's seven invariants, and fix the audit's `--help` exit code and duplicate stored-body readers.

**Architecture:** Python `unittest` suites run with the standard library and no network. `tests/fixtures/board/` provides the instance board modules `audit.py` imports, so the checks run in any checkout. GitHub Actions runs the suite, `ruff` on the one Python file, and `audit.py --help`.

**Tech Stack:** Python 3.12, `unittest`, `ruff` 0.14.5, GitHub Actions.

**Spec:** Card #1605 (`https://vikunja.kub.internal/tasks/1605`).

## Global Constraints

- Tests make no network calls.
- `uvx ruff@0.14.5 check skills/vikunja-board/audit.py` passes.
- `python3 skills/vikunja-board/audit.py --help` exits 0, including from a checkout with no board modules.
- One reader converts a stored body for descriptions and comments; `check_3` and `check_14` use it.
- Every `skills/<dir>/SKILL.md` frontmatter `name` equals its directory and is lowercase-hyphenated.

## Review Focus

- Plain-text comments containing angle brackets must not be parsed as HTML.
- Stored HTML with multiple paragraphs and a list must keep the block boundaries `Claim:` and `Handover` rules rely on.
- A fixture board module must never satisfy `audit.py`'s ancestor walk in a real checkout.
- A new skill directory with a mismatched or capitalised `name` must fail the invariant suite.
- The README test command must be the one CI runs.

---

### Task 1: Offline audit fixture suite and test harness

**Files:**
- Create: `tests/fixtures/board/{cardstate,cardbody,handover,waiting,client,pager}.py`
- Create: `tests/test_audit.py`

- [x] **Step 1: Add fixture board modules** mirroring the instance's pure rules so `audit.py` imports with `VIKUNJA_BOARD_DIR` pointed at the fixture directory.
- [x] **Step 2: Write failing tests** covering every check 1–18, normalization, exit codes, waivers, the single stored-body reader, and `--help` exiting 0 without board modules.
- [x] **Step 3: Run `python3 -m unittest tests.test_audit -v`** and confirm the new tests fail on the missing help fix and duplicate reader.

### Task 2: Fix `audit.py`

**Files:**
- Modify: `skills/vikunja-board/audit.py`

- [x] **Step 1: Make `_run` return the parser's exit code** (`0` for `--help`), and let `--help` work when no board modules are discoverable.
- [x] **Step 2: Replace `body_text` and `stored_text` with one parser**, updating `check_3` and `check_14` to use it while keeping plain text untouched.
- [x] **Step 3: Run `python3 -m unittest tests.test_audit -v`** and confirm green.

### Task 3: Invariant suite, skill names, CI, README

**Files:**
- Create: `tests/test_invariants.py`
- Create: `.github/workflows/test.yml`
- Modify: `skills/{vikunja-board,github-remote,logseq-notes}/SKILL.md`
- Modify: `README.md`

- [x] **Step 1: Port the README invariants** (roles, agent pointers, adapters, personal paths, catalogue, workflow tables/graphs, README order) plus the skill contract name-equals-directory check into `tests/test_invariants.py`.
- [x] **Step 2: Watch the invariant suite fail** on the three capitalised names, then lowercase `name:` in the three skills.
- [x] **Step 3: Add the GitHub Actions workflow** running the suite, `ruff` 0.14.5 on `audit.py`, and `audit.py --help`.
- [x] **Step 4: Update README** from "No test command" to the test, lint and help commands CI runs.
- [x] **Step 5: Run the full verification** (`unittest`, ruff, help) and confirm zero failures.
