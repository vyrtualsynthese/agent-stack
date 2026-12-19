# Reference-contract check for skills Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a reference-contract test beside the skill frontmatter test so every shipped skill's SKILL.md and references obey the portable skill contract.

**Architecture:** A pure helper in `tests/test_invariants.py` reads a skill directory and reports violations: SKILL.md references that resolve nowhere, references with no when-to-read mention, references over 100 lines without a contents list, and references that link to another file. Fixture skills prove each violation fails, and the shipped skills are corrected to pass.

**Tech Stack:** Python 3 standard library `unittest`, `re`, `pathlib`, Markdown files.

**Spec:** Card #1775 and `skills/skill-authoring/references/contract.md`.

## Global Constraints

- Checks live in `tests/test_invariants.py` beside the frontmatter contract.
- Threshold for a contents list: over 100 lines.
- Every shipped skill passes; fixtures that name a missing reference or a >100 line reference without contents fail.
- No new runtime dependency.

## Review Focus

- A SKILL.md path that is an illustrative placeholder (with angle brackets) is not a reference that must exist.
- A mention of a reference inside a wrapped paragraph still carries its when-to-read trigger.
- Links inside code spans or fenced examples are examples, not links to another file.
- Internal `#anchor` links and external URLs are not links to another file.
- A reference of exactly 100 lines does not need a contents list.

---

### Task 1: Add the reference-contract tests and helper

**Files:**
- Modify: `tests/test_invariants.py`
- Create: `tests/fixtures/skill_contract/missing_reference/SKILL.md`
- Create: `tests/fixtures/skill_contract/long_reference/SKILL.md`
- Create: `tests/fixtures/skill_contract/long_reference/references/long.md`
- Create: `tests/fixtures/skill_contract/linked_reference/SKILL.md`
- Create: `tests/fixtures/skill_contract/linked_reference/references/a.md`
- Create: `tests/fixtures/skill_contract/linked_reference/references/b.md`
- Create: `tests/fixtures/skill_contract/missing_trigger/SKILL.md`
- Create: `tests/fixtures/skill_contract/missing_trigger/references/plain.md`

- [ ] Write the fixtures and failing tests calling `reference_problems(skill_dir)`.
- [ ] Run `python3 -m unittest tests.test_invariants -v` and watch them fail.
- [ ] Implement `reference_problems` and run the tests again.

### Task 2: Correct shipped skills to pass the contract

**Files:** six references get a Contents section; `skills/skill-authoring/references/contract.md` drops its sibling link; five SKILL.md files gain when-to-read trigger wording; `dispatch-roles/SKILL.md` names its role pages and `skill-authoring/SKILL.md` makes its missing-path example a placeholder.

- [ ] Run the new shipped-skill test and fix each reported violation minimally.
- [ ] Run `python3 -m unittest discover -s tests` and `uvx ruff@0.14.5 check tests/test_invariants.py`.

### Task 3: Commit, push, PR and handover

- [ ] Rebase onto `origin/main`, run the full suite, commit, push, open PR against `main`, hand the card to `Validation`.
