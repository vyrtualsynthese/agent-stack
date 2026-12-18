# Hardening pass 2026-12-13 remainder Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Close the actionable findings still open on card #1609 and leave each one evidenced.

**Architecture:** Prose-only edits to this public stack tree, plus one invariant test per new rule. The catalogue-row finding was already settled by PR #52 and is cited rather than changed. The public history rewrite is operator-only and is reported, not attempted.

**Tech Stack:** Markdown, Python standard-library `unittest`, GitHub REST API.

**Spec:** card #1609 (nine remaining findings), the handbook's `documentation-rules.md` (R2/R3 five-line banner), and `docs/harnesses/index.md` + `adapters/opencode.md` for the OpenCode agent-path claim.

## Global Constraints

- Every non-`docs/superpowers` page under `docs/` carries the R3 banner: In one line / Use it when / Verified / Kind / Sources.
- No harness-specific tool name appears in the shared `AGENTS.md`.
- `python3 -m unittest discover -s tests -v` exits 0 and `python3 skills/vikunja-board/audit.py --help` exits 0.
- The audit and board-gate stay unchanged; no card moves other than #1609's own claim and handover.

## Review Focus

- Banner blockquotes render on GitHub and keep the existing Capability check blockquote below them.
- `docs/workflows/gates.md` remains discoverable from `docs/workflows/index.md` while marked `Kind: explanation`, not a procedure.
- `coding-spine.md`'s table and Mermaid graph name every skill and role exactly once.
- `AGENTS.md` keeps the same rules and measured edit/write costs with actions instead of raw tool names.
- The catalogue invariant checks names and "does not copy the descriptions" without requiring description prefixes.

---

### Task 1: Banner every docs page, fix gates.md and add the security step

**Files:**
- Modify: `docs/harnesses/index.md`, `docs/skills/index.md`, `docs/skills/skill-authoring-control-arm.md`, `docs/skills/skill-authoring-control-arm-baseline.md`
- Modify: `docs/workflows/index.md`, `docs/workflows/coding-spine.md`, `docs/workflows/gates.md`, `docs/workflows/hardening-pass.md`, `docs/workflows/task-workflow.md`, `docs/workflows/skill-authoring.md`
- Modify: `adapters/opencode.md` (record the verified agent-file paths)

- [x] **Step 1:** Insert the five-line banner after each page's H1, before any prose or capability blockquote.
- [x] **Step 2:** In `gates.md`, replace "The worktree-removal rule below is the second kind." with a self-contained sentence naming the fail-closed worktree-removal guard; keep `Kind: explanation`.
- [x] **Step 3:** In `coding-spine.md`, insert `security-audit` / `auditor` after `requesting-code-review` and before `verification-before-completion`, renumber the later rows, and add the matching node and subgraph entry to the Mermaid graph.
- [x] **Step 4:** In `adapters/opencode.md`, state that OpenCode v2.6.4 discovers agent files at `.opencode/agents/<id>.md` and `~/.config/opencode/agents/<id>.md` (verified 2026-12-18 against a project-file probe).

### Task 2: Remove harness tool names from AGENTS.md and fix the board contract pointer

**Files:**
- Modify: `AGENTS.md`
- Modify: `skills/vikunja-board/SKILL.md`

- [x] **Step 1:** Rewrite the memory, background, reading, editing, subagent and worktree sections in action words; remove `worktree_create`, `session_move`, `worktree_remove`, `background: true`, `memory` tool, `opencode_*`, `quota_*` and backticked raw tool names (`edit`, `write`, `read`, `grep`, `glob`, `list`, `shell`).
- [x] **Step 2:** In `skills/vikunja-board/SKILL.md`, point "Board conventions" at `~/.config/opencode/board-rules.md` instead of `~/.config/opencode/AGENTS.md` §Task board.

### Task 3: Prove the rules with offline tests

**Files:**
- Modify: `tests/test_invariants.py`

- [x] **Step 1:** Update the catalogue invariant (card #1752) to require every skill name on the page and the "does not copy the descriptions" promise, keeping frontmatter name/description checks.
- [x] **Step 2:** Add a test that every non-`docs/superpowers` page under `docs/` starts with the five-part banner and valid `Kind`.
- [x] **Step 3:** Add a test that `AGENTS.md` contains none of the harness tool tokens above.
- [x] **Step 4:** Run `python3 -m unittest discover -s tests -v` and `uvx ruff@0.14.5 check skills/vikunja-board/audit.py`; both clean.

### Task 4: Handover

- [x] **Step 1:** Commit the branch with a Gitmoji message, push, open the pull request against `main`.
- [x] **Step 2:** Write the memory summary, hand over #1609 in Validation, and report the still-operator-only history rewrite.
