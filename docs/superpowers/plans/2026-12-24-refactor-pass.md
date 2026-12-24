# Refactor pass: audit, vjk and the test suite

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove duplicated code in `bin/vjk` and `skills/vikunja-board/audit.py` and cut the test suite from 97 methods to about 60 without losing any assertion.

**Architecture:** Behavior-preserving cleanup. Keep `audit.py` as one self-contained script and keep every file path, CLI flag, exit code and message unchanged. Each duplicated helper moves to a shared function with the existing tests proving it; each test consolidation uses `subTest` so every old assertion still runs and still names its case.

**Tech Stack:** Python 3.12 standard library, `unittest`, `uvx ruff@0.14.5`.

**Spec:** Card #2098 on project 24 and the operator's choice of "Behavior-preserving cleanup".

## Global Constraints

- No behavior change: CLI flags, exit codes, printed messages, audit findings and check numbers stay byte-for-byte equivalent.
- `audit.py` remains a single script at `skills/vikunja-board/audit.py`; CI and docs paths do not change.
- Every existing test assertion survives; tests are grouped with `subTest`, never dropped.
- Docs: no page describes the helpers or test-method internals this pass changes; `README.md` and `docs/tools/index.md` keep naming the same paths and commands, verified by `tests/test_invariants.py`'s docs checks (no page edit unless a test changes those commands or paths).

## Review Focus

- Error and exit-code paths in `bin/vjk` (`HTTPError`, `URLError`, timeout, malformed base, missing token/data file) keep the exact stderr wording and code 1 vs 2.
- `audit.py` checks 5 and 8 keep reporting the same dead task ids, sorted and formatted identically.
- `normalize_task` still turns empty Vikunja dates and nil lists into `""` and `[]`.
- Consolidated tests leave `setUp`/cleanup isolated between `subTest` cases (fake server state reset, temp files fresh).
- The full suite runs offline with no socket to a real host.

---

### Task 1: Deduplicate `bin/vjk` failure reporting

**Files:**
- Modify: `bin/vjk`

**Interfaces:**
- Consumes: nothing new.
- Produces: module-level `fail(message, code)` used by `main`, printing `"vjk: %s" % message` to stderr and returning `code`.

- [ ] **Step 1: Run the existing `vjk` tests as the baseline**

Run: `python3 -m unittest tests.test_vjk -v` (from repo root; expect 22 tests OK).

- [ ] **Step 2: Add `fail` and route the early exits and exception handlers through it**

`def fail(message, code): print("vjk: %s" % message, file=sys.stderr); return code`.
Keep each existing message unchanged; fold the four `return 1` handlers that share the `"METHOD URL failed: err"` shape into one `except (http.client.HTTPException, OSError, ValueError)` after the `TimeoutError`, `HTTPError` and `URLError` handlers, and convert the `return 2` prints to `return fail(..., 2)`.

- [ ] **Step 3: Run tests and lint**

Run: `python3 -m unittest tests.test_vjk -v` → 22 OK; `uvx ruff@0.14.5 check bin/vjk` → All checks passed.

### Task 2: Extract shared helpers in `audit.py`

**Files:**
- Modify: `skills/vikunja-board/audit.py`

**Interfaces:**
- Consumes: existing `Finding`, `TASK_LINK`, `_is_empty_date`.
- Produces:
  - `_date_value(value: Any) -> Any` returning `""` when `_is_empty_date(value)` else `value`.
  - `dead_task_links(text: str, instance_ids: Set[int]) -> List[int]` returning sorted unique ids in `TASK_LINK` matches absent from `instance_ids`.

- [ ] **Step 1: Baseline the audit suite**

Run: `python3 -m unittest tests.test_audit -v` → 47 OK.

- [ ] **Step 2: Replace the three inline empty-date expressions in `normalize_task` with `_date_value`.**

- [ ] **Step 3: Use `dead_task_links` in `check_5` and `check_8`.**

`check_5` keeps the `"dead card link(s): %s"` message; `check_8` keeps the `"handover links dead card(s): %s"` message and still reports a `Cards:` value with no `/tasks/<id>` link separately.

- [ ] **Step 4: Run tests, lint and help check**

Run: `python3 -m unittest tests.test_audit -v` → 47 OK; `uvx ruff@0.14.5 check skills/vikunja-board/audit.py` → All checks passed; `python3 skills/vikunja-board/audit.py --help` → exit 0, usage printed.

### Task 3: Consolidate `tests/test_vjk.py` (22 → ~6 methods)

**Files:**
- Modify: `tests/test_vjk.py`

**Interfaces:**
- Consumes: existing `FakeVikunja`, `run_vjk`, `clean_env`, `vjk_env_names`.
- Produces: test class helper `self.env(**extra)` returning the base env with `VIKUNJA_BASE=self.vikunja.base` and `VIKUNJA_MCP_TOKEN="s3cret"`, overridable.

- [ ] **Step 1: Merge request-shape tests into one subTest-driven method**

One method `test_requests_send_method_headers_and_body` covering: GET path/token/no body; PATCH merge-patch default; POST reading stdin; PUT `--data @file` plus custom header; DELETE 204 with empty stdout. Reset `self.vikunja.calls` and `self.vikunja.reply` per case.

- [ ] **Step 2: Merge token-resolution tests into one method**

`test_token_resolution` covering env token, `BOARD_ENV` file, default secrets file and missing-token exit 2 with guidance; use `subTest`.

- [ ] **Step 3: Merge clean-error tests into one method**

`test_error_paths_exit_cleanly` covering HTTP 422 exit 1, redirect refused exit 1, missing data file exit 2, malformed base URL exit 2, negative timeout exit 2, unknown option exit 2, option-token swallowed exit 2 and mid-read timeout exit 1; reset fake server state per case.

- [ ] **Step 4: Keep `test_data_at_file_expands_user` and merge env-scrub tests**

`test_env_scrub_derives_names_from_source` (new read discovered, dynamic read rejected, imported aliases, known names) plus `test_clean_env_scrubs_unknown_vikunja_and_board_settings` → 2 methods.

- [ ] **Step 5: Run the file**

Run: `python3 -m unittest tests.test_vjk -v` → all pass, method count about 6.

### Task 4: Consolidate `tests/test_audit.py` (47 → ~34 methods)

**Files:**
- Modify: `tests/test_audit.py`

**Interfaces:**
- Consumes: existing `AUDIT`, `raw`, `card`, `project`, `board`, `checks`.
- Produces: no new helper required; `unittest` `subTest` groups.

- [ ] **Step 1: Merge the paired check tests**

- check 1: kindless/priority-zero plus feature/story ignored.
- check 3: removed block lines in markdown/html plus link-wrapped label left alone.
- check 8: link/none/dead-cards plus HTML-stored handover.

- [ ] **Step 2: Collapse `StoredBodyReader`'s eight methods into two**

- `test_html_is_read_back_to_markdown_lines`: table of handover, entities/nbsp, `<br>`, table, list/claim blocks, block-tag plain text.
- `test_plain_text_is_left_alone_and_one_reader_serves_both`: plain-text unchanged and no `body_text`.

- [ ] **Step 3: Merge `AuditMain` startup-error tests into one method**

`test_startup_errors_exit_2`: missing token, transport failure, alerts by name/id and unknown target, each with its own env/fetch setup under `subTest`; keep help/clean/dirty/scoping tests separate.

- [ ] **Step 4: Merge the registry/format/stray-bucket assertions into one method**

`CheckRegistry` becomes two methods: registry-vs-skill page + `format_finding` + stray bucket scope; keep `test_one_registry...` meaningful assertions.

- [ ] **Step 5: Run the file**

Run: `python3 -m unittest tests.test_audit -v` → all pass, count about 34.

### Task 5: Consolidate `tests/test_invariants.py` (25 → ~22 methods)

**Files:**
- Modify: `tests/test_invariants.py`

**Interfaces:**
- Consumes: existing `reference_problems` and fixture directory.
- Produces: no new helper.

- [ ] **Step 1: Merge the four failing-fixture methods in `SkillReferenceContract` into one table-driven test**

`test_fixture_violations_are_reported` with cases (`missing_reference`, `long_reference`, `linked_reference`, `missing_trigger`) and expected substring; keep at-limit and shipped-skills tests separate.

- [ ] **Step 2: Run the file**

Run: `python3 -m unittest tests.test_invariants -v` → all pass, count about 22.

### Task 6: Full verification, commit and handover

**Files:**
- Modify: none beyond Tasks 1–5.
- Test: `python3 -m unittest discover -s tests -v`; `uvx ruff@0.14.5 check bin/vjk skills/vikunja-board/audit.py`; `python3 skills/vikunja-board/audit.py --help`.

- [ ] **Step 1: Run the full verification gate on the tree**

Expect: full suite OK with zero failures and a count around 60; ruff clean; help exits 0; docs invariants green.

- [ ] **Step 2: Commit as one logical change**

`♻️ refactor(tools): extract shared helpers and consolidate tests` on `feature/refactor-pass`.

- [ ] **Step 3: Run review and security conclusion, update card #2098 handover, push and open PR against `main`.**

Security: behavior-preserving refactor of local scripts/tests; no boundary touched → `Security: no boundary touched`. Observability: no metric/exporter/alert added → `Observability: none — refactor adds no runtime surface to watch`.
