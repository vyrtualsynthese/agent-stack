# Hardening pass redesign — implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the `hardening-pass` procedure so it triages a repository's Backlog first, reads the project through per-repository lenses that load their owning skills, then cuts its own cards to the profile ceiling.

**Architecture:** The skill body keeps the order and the gates; the three bulky tables move to `references/` so both the 500-line and the ~5,000-token budgets hold. The procedure page, the role contracts and the catalogue row follow the new vocabulary (axis → lens). The proof is a `quick` pass on this repository's own board plus a forced failing gate.

**Tech Stack:** Markdown procedures and skills; the Vikunja REST API through the `vikunja-board` skill; `audit.py`.

**Spec:** `docs/superpowers/specs/2026-12-13-hardening-pass-redesign-design.md`

## Global Constraints

- `skills/hardening-pass/SKILL.md` stays under 500 lines **and** under ~5,000 tokens (bytes ÷ 4 is the estimate used here).
- A card body is at most 2,500 characters; a task link is relative (`/tasks/704`), a PR link absolute.
- The pass reads the `Backlog` column only, and never moves a card to `Done` or out of it.
- `DELETE /tasks/{id}` moves a card to the trash; the bot receives `403` on `/permanent`.
- Never touch a card another session holds (`Doing`, or `Validation` with an unmerged pull request), nor one the operator filed in the last 24 hours.
- Every change to an existing card carries a `Pass <date>:` comment posted before the change.
- The filing token is the bot's `$VIKUNJA_MCP_TOKEN`. The board project for this repository is id `3`, its `Backlog` bucket `85`.
- The role keeps the id `axis-reader`; only its description and its prose change to "lens". Renaming the id would break every instance's agent configuration.
- Priority is native 5, 4, 3, 2, 1, 0. A pass never uses 4.
- This repository's remote has no `develop`: the branch is `feature/hardening-pass-redesign`, cut from `origin/main`, and the pull request targets `main`.

## Review Focus

- **A trashed card with no `Pass:` comment** — the operator meets a card that vanished with no record. Expected: comment first, then the trash call.
- **A new card sitting above a higher-priority card** — `audit.py` check 11 fails the handover. Expected: position written with `PUT /tasks/{id}/position` after the create.
- **A lens reader that returns no `Not read:` line** — the axis reads as complete when it was partial. Expected: the line is mandatory; a second failure marks the lens not read.
- **An empty `Backlog`** — the step-2 gate is vacuous and a naive gate stalls the run. Expected: proceed to the lenses, and the report says triage found nothing.
- **Priority-5 cards exceeding the ceiling** — the triage reviewer drops one because the count says so. Expected: 5 outranks the ceiling, the overflow is reported.

---

### Task 1: Extract the posture list

**Files:**
- Create: `skills/hardening-pass/references/posture.md`
- Read: `skills/hardening-pass/SKILL.md` (the 18-row table under `### The posture list comes first`)

**Interfaces:**
- Produces: `references/posture.md`, whose table has 18 rows and whose first check is `Vulnerabilities`. Task 4 replaces the body table with a pointer to this path.

- [ ] **Step 1: Confirm the target is absent**

Run: `test -f skills/hardening-pass/references/posture.md; echo $?`
Expected: `1`

- [ ] **Step 2: Create the reference**

Copy the intro (the three allowed verdicts `present` / `gap` / `not applicable`, and the rule that a posture line is a gap and never a vulnerability finding) and the 18-row table verbatim from the body. Open with one line saying when to load it:

```markdown
Read this when you are the security lens, or when the report needs the posture list.
```

- [ ] **Step 3: Verify the rows and the names**

Run: `grep -c '^| `' skills/hardening-pass/references/posture.md`
Expected: `18`

Run: `grep -oE '^\| `[A-Za-z-]+`' skills/hardening-pass/references/posture.md | tr -d '|` ' | tr '\n' ' '`
Expected: `Vulnerabilities Dependency-Update-Tool Maintained Security-Policy License CII-Best-Practices CI-Tests Fuzzing SAST Binary-Artifacts Branch-Protection Dangerous-Workflow Code-Review Contributors Pinned-Dependencies Token-Permissions Packaging Signed-Releases `

- [ ] **Step 4: Commit**

```bash
git add skills/hardening-pass/references/posture.md
git commit -m "📝 skill: move the posture list to a reference"
```

---

### Task 2: Write the board-triage reference

**Files:**
- Create: `skills/hardening-pass/references/board-triage.md`

**Interfaces:**
- Consumes: nothing from Task 1.
- Produces: the verdict vocabulary `keep` / `update` / `merge` / `split` / `trash`, and the comment prefix `Pass <YYYY-MM-DD>:`. Task 3's triage review reuses both.

- [ ] **Step 1: Confirm the target is absent**

Run: `test -f skills/hardening-pass/references/board-triage.md; echo $?`
Expected: `1`

- [ ] **Step 2: Write the reference with these headings, in this order**

- `## Scope and order` — `Backlog` only; 10 / 25 / 50 cards by profile; native priority 5 → 0, then oldest first; an empty column proceeds to the lenses.
- `## Verdicts` — the five-row table (keep, update, merge, split, trash), each row one line of action. Split names `Replaces: card <id> (trash)` in each slice and the move of the original's `blocked` relations; merge keeps the better card's id and adds `Replaces:`.
- `## The comment` — the `Pass <date>:` shape: what the card said, what changed, why. Posted before the action; for a trash, it is the only record and comes first.
- `## Guards` — the five guards from Global Constraints, as a list.
- `## Recording a split` — file the slices in `Backlog`, one kind label and priority each, relate them, comment on the original, trash it. Name the calls but do not restate them: "the create, relation, comment and delete calls are the `vikunja-board` skill".
- `## Read-back` — position by check 11, then `python3 ~/.opencode/skills/vikunja-board/audit.py --project <id> --task <card>` exits 0.

- [ ] **Step 3: Verify the shape**

Run: `grep -c '^## ' skills/hardening-pass/references/board-triage.md`
Expected: `6`

Run: `grep -c 'POST /tasks\|PATCH /tasks\|curl ' skills/hardening-pass/references/board-triage.md`
Expected: `0` — the calls live in `vikunja-board`, not here

Run: `wc -l < skills/hardening-pass/references/board-triage.md`
Expected: a number below `100`

- [ ] **Step 4: Commit**

```bash
git add skills/hardening-pass/references/board-triage.md
git commit -m "📝 skill: add the board-triage reference"
```

---

### Task 3: Write the lenses reference

**Files:**
- Create: `skills/hardening-pass/references/lenses.md`

**Interfaces:**
- Consumes: `posture.md` (Task 1) and the verdict vocabulary (Task 2) — both named by path, neither restated.
- Produces: the lens names `functional`, `architecture`, `dev`, `documentation`, `security`, `observability`, `maintenance`; the registry names `channel`, `site`, `chart`, `remote`; and the reader return block with the fields `Lens:`, `Findings:`, `Not read:`, `Cards:`, `Posture:`.

- [ ] **Step 1: Confirm the target is absent**

Run: `test -f skills/hardening-pass/references/lenses.md; echo $?`
Expected: `1`

- [ ] **Step 2: Write the reference with these headings, in this order**

Start with a table of contents, because the file passes 100 lines.

- `## Core lenses` — the seven row table. Each row: lens · what it reads · the skill it loads, or `none — evidence below`. Documentation loads `documentation`; security loads `security-audit` and `references/posture.md`; observability loads `observability-and-alerting`; maintenance loads `solution-first`; functional runs the checks `AGENTS.md` declares and records `Not read:` when it cannot; architecture and dev own no skill.
- `## Evidence rows for the two skill-less lenses` — architecture: entry points, configuration layering, module wiring. Dev: the churn ranking command, the `ruff` `C901,PLR0915,ARG,SIM,ERA` reading, and a measured optimisation with its before and after.
- `## Domain lenses` — the registry table (`channel` → `channel-manager`, `site` → `site-design` and `modern-web-guidance`, `chart` → `chart-rebuild`, `remote` → `github-remote`), and the `Lenses: channel, site` line a repository declares in its `AGENTS.md`. Absent a declaration, infer from the tree and the declared resources, and say so in the report.
- `## Selection` — the per-profile lens set: `quick` = core plus one domain; `standard` = core plus up to two; `deep` = core plus every declared domain.
- `## The reader's brief` — what each reader receives (the lens, the profile, the repository and path, the board project id, the prior record's card titles and weight) and the block it returns, quoted in full.
- `## Dispatch` — all readers in one batch; one retry on an empty or `Not read:`-less block, then the lens is recorded not read; the 40-step ceiling; the inline fallback sentence.
- `## The reader's shell` — the accepted-authority paragraph, moved from the body: the lane is read-only by its brief and the tools denied around it, not by its command line, and the handbook decision is cited by link.
- `## Second read` — priority 5 and 3 only, one `critic` per card, `Confirm:` or `Reject:`, one call at most, `not re-read` when the call fails.

- [ ] **Step 3: Verify the shape**

Run: `grep -c '^## ' skills/hardening-pass/references/lenses.md`
Expected: `8`

Run: `grep -c '^| `' skills/hardening-pass/references/lenses.md`
Expected: at least `11` (7 core + 4 registry)

Run: `sed -n '1,5p' skills/hardening-pass/references/lenses.md | grep -c '^1\. \|^- \['`
Expected: `1` — the table of contents is present

Run: `grep -c 'Posture:' skills/hardening-pass/references/lenses.md`
Expected: at least `1` — the block carries the field

- [ ] **Step 4: Commit**

```bash
git add skills/hardening-pass/references/lenses.md
git commit -m "📝 skill: add the lenses reference"
```

---

### Task 4: Rewrite the skill body

**Files:**
- Modify: `skills/hardening-pass/SKILL.md` (whole body)
- Test: the grep and count checks below

**Interfaces:**
- Consumes: `references/posture.md`, `references/board-triage.md`, `references/lenses.md`.
- Produces: the section order below, and the description string that Task 7 copies.

- [ ] **Step 1: Write the failing check**

Run:

```bash
grep -c '^## ' skills/hardening-pass/SKILL.md; grep -c 'five axes' skills/hardening-pass/SKILL.md
```

Expected: the first is `12` today and the second is `2`. Record both numbers in the commit, so the change is visible.

- [ ] **Step 2: Replace the frontmatter description**

```yaml
description: Use when the operator asks for a hardening pass, a step back to sweep the accumulated debt, a board tidy-up, a refactor, optimisation, documentation or security review of a repository, or says "what did we leave behind"
```

- [ ] **Step 3: Rewrite the body to this order**

1. Opening — what the pass does now: it triages the Backlog first, then reads the project through lenses, then cuts its own cards. It changes no code. Keep the harness-coupling paragraph, reworded to say the lenses are read by dispatched readers.
2. `## 1. Which board` — unchanged, plus: an empty `Backlog` proceeds to the lenses.
3. `## 2. What you are actually reading` — the recon commands, the prior memory record, the remote read. Unchanged in substance.
4. `## 3. Board triage` — three sentences of scope, then `references/board-triage.md` named with when to load it: "when the `Backlog` is not empty". The dedupe rule from today's §3 survives here, with its gate rule.
5. `## 4. Lenses` — the core list in one line, the domain declaration in one line, one reader per lens, `references/lenses.md` named with its when-to-load, and the second read as two sentences.
6. `## 5. Triage review` — the reviewer's contract, priority 5 outranks the ceiling, the report lists every drop.
7. `## 6. Priority` — today's table, unchanged.
8. `## 7. Filing` — today's rules: the create call, the kind label, the relations, the provisional then real position, the 2,500-character limit, the bot token.
9. `## 8. Budget and profile` — the new table: Backlog read · cards kept · lenses. The weight block moves here.
10. `## 9. Report back` — the posture line's source becomes `references/posture.md`; the audit re-run and the second-read lines stay as they are.
11. `## 10. Continuous improvement` — unchanged, plus the trap line naming this redesign.
12. `## Gotchas` — four entries: trash is not delete and the bot gets `403`; a description edit needs the merge-patch header; an empty `Backlog` is not a failed gate; priority 5 outranks the ceiling.

Remove today's §4 prose (the five-axis table, the posture table, the refactor and optimisation subsections) and today's §8 ceiling sentence about "all five axes", which the new budget table replaces.

- [ ] **Step 4: Run the checks**

Run: `wc -l < skills/hardening-pass/SKILL.md`
Expected: below `500`

Run: `python3 -c "t=open('skills/hardening-pass/SKILL.md').read(); print(len(t)//4)"`
Expected: below `5000`

Run: `grep -c 'five axes' skills/hardening-pass/SKILL.md; grep -c 'Scorecard' skills/hardening-pass/SKILL.md`
Expected: `0` and `0`

Run: `grep -o 'references/[a-z-]*\.md' skills/hardening-pass/SKILL.md | sort -u | tr '\n' ' '`
Expected: `references/board-triage.md references/lenses.md references/posture.md `

Run: `grep -c 'load it when\|Read this when\|when the ' skills/hardening-pass/SKILL.md`
Expected: at least `3` — each reference says when to load it

- [ ] **Step 5: Commit**

```bash
git add skills/hardening-pass/SKILL.md
git commit -m "📝 skill: reorder the hardening pass around board triage and lenses"
```

---

### Task 5: Speak "lens" instead of "axis" in the role contracts

**Files:**
- Modify: `skills/dispatch-roles/references/axis-reader.md`
- Modify: `skills/dispatch-roles/SKILL.md` (the role table row)
- Modify: `agents/axis-reader.md`
- Modify: `AGENTS.md` (the model-tier table row)

**Interfaces:**
- Consumes: the lens vocabulary (Task 3).
- Produces: role descriptions that read "one lens of a hardening pass". The role id stays `axis-reader`.

- [ ] **Step 1: Count the current wording**

Run: `grep -rn "one axis\|hardening axis\|hardening-pass axis" skills/dispatch-roles agents AGENTS.md | wc -l`
Expected: `5`

- [ ] **Step 2: Change the four occurrences to "one lens", keeping the role id**

In `skills/dispatch-roles/references/axis-reader.md`, the description and the opening paragraph: "You read exactly one lens — the one you were assigned — and nothing else." The rest stands: it proposes cards, it writes none.

- [ ] **Step 3: Verify**

Run: `grep -rn "one axis\|hardening axis\|hardening-pass axis" skills/dispatch-roles agents AGENTS.md | wc -l`
Expected: `0`

Run: `grep -c 'axis-reader' skills/dispatch-roles/SKILL.md skills/dispatch-roles/references/axis-reader.md agents/axis-reader.md`
Expected: a non-zero count in each — the id survives

- [ ] **Step 4: Commit**

```bash
git add skills/dispatch-roles/SKILL.md skills/dispatch-roles/references/axis-reader.md agents/axis-reader.md AGENTS.md
git commit -m "📝 docs: call the hardening pass readers lens readers"
```

---

### Task 6: Rewrite the procedure page

**Files:**
- Modify: `docs/workflows/hardening-pass.md`
- Modify: `docs/workflows/index.md` (the procedures table row)

**Interfaces:**
- Consumes: the body's order (Task 4).
- Produces: the page a reader plans from, with eight steps and no operator-approval gate.

- [ ] **Step 1: Write the failing check**

Run: `grep -c 'operator approves' docs/workflows/hardening-pass.md`
Expected: `1` today

- [ ] **Step 2: Replace the step table**

Eight rows, this order: scope (`explore`), board triage (`axis-reader` + `vikunja-board`), lenses (`hardening-pass`), lens readers and filing (`axis-reader` + the lens's skill + `vikunja-board`), second read (`critic`), triage review (`critic`), audit and position (`general`), report and record. Each row keeps the page's four columns: the step, the skill it loads, the gate, the role.

- [ ] **Step 3: Replace the flow graph**

Seven nodes in the order above, with the board-triage node between scope and lenses, and the triage-review node between the second read and the audit. Keep the `subgraph loaded` block naming `hardening-pass` and `vikunja-board`.

- [ ] **Step 4: Rewrite the two prose sections**

`## What it may not do`: fix anything in the repository; move a card to `Done`; permanently delete a card; touch a card another session holds; read a column other than `Backlog`. `## When there is no dispatcher`: the session writes the scope down, triages the Backlog itself, reads every lens in order, and still gives each priority 5 or 3 card its second read and the set its triage review.

- [ ] **Step 5: Update the index row**

`docs/workflows/index.md`: "triages a repository's backlog, reads it through lenses, files cards; changes no code".

- [ ] **Step 6: Verify**

Run: `grep -c 'operator approves' docs/workflows/hardening-pass.md`
Expected: `0`

Run: `grep -c '^| [0-9]' docs/workflows/hardening-pass.md`
Expected: `8`

Run: `grep -c 'board triage\|triage review' docs/workflows/hardening-pass.md`
Expected: at least `2`

- [ ] **Step 7: Commit**

```bash
git add docs/workflows/hardening-pass.md docs/workflows/index.md
git commit -m "📝 docs: describe the hardening pass in its new order"
```

---

### Task 7: Re-copy the catalogue row

**Files:**
- Modify: `docs/skills/index.md` (the `hardening-pass` row)

**Interfaces:**
- Consumes: the frontmatter description written in Task 4.

- [ ] **Step 1: Compare**

Run: `grep -o 'description: .*' skills/hardening-pass/SKILL.md | cut -c14- | head -1 > /tmp/opencode/hp-desc; grep 'hardening-pass' docs/skills/index.md | cut -d'|' -f3 | sed 's/^ *//; s/ *$//' > /tmp/opencode/hp-row; diff /tmp/opencode/hp-desc /tmp/opencode/hp-row`
Expected: a difference — the row is stale

- [ ] **Step 2: Replace the row's text with the description, verbatim**

- [ ] **Step 3: Verify**

Run: the same two commands, then `diff` again
Expected: no output

- [ ] **Step 4: Commit**

```bash
git add docs/skills/index.md
git commit -m "📝 docs: refresh the hardening-pass catalogue row"
```

---

### Task 8: Dry run on this repository's board

**Files:** none in the tree. This task writes to the board, project id `3`, `Backlog` bucket `85`.

**Interfaces:**
- Consumes: the whole new procedure.
- Produces: a pass record in the memory store and a report pasted into the handover comment.

- [ ] **Step 1: Read the Backlog and count it**

Use the board read in the `vikunja-board` skill (project `3`, view `17`, `Backlog` bucket `85`); the base URL and the token come from that skill's own section. Count the cards in the column.
Expected: a number. If it is `0`, note "empty Backlog" and skip to Step 3.

- [ ] **Step 2: Triage at most 10 cards**

For each, in priority order 5 → 0 then oldest: decide keep, update, merge, split or trash; post the `Pass 2026-12-13:` comment first; apply the change. Skip any card in `Doing` or in `Validation` with an unmerged PR, and any card filed in the last 24 hours.

- [ ] **Step 3: Read the lenses and file**

Run the eight core-and-domain readers at `quick` profile (core plus one domain: `remote`, because this repository is the git workflow). File each lens's cards as its block lands, capped at 4 kept cards for the pass.

- [ ] **Step 4: Force a gate to fail**

Post nothing for one stale card and attempt its update: the board-triage gate must refuse, and the run must stop rather than patch it. Record the refusal in the report.

- [ ] **Step 5: Triage review**

Dispatch `critic` over the pass's own cards with the ceiling of 4. Apply its drops and merges. Confirm the kept count is at or under 4, or that priority-5 overflow is the reason it is above.

- [ ] **Step 6: Audit every card the pass touched**

For each: `python3 ~/.opencode/skills/vikunja-board/audit.py --project 3 --task <id>`
Expected: exit `0` each time.

- [ ] **Step 7: Write the memory record**

Use the `memory` tool: date, profile `quick`, repository, card ids filed and changed, the four weight numbers, what was skipped deliberately, one trap line naming the forced gate, tagged `hardening-pass` and `config`.

---

### Task 9: Handover

**Files:**
- Write: the pull request description

- [ ] **Step 1: Rebase and run every check**

```bash
git fetch origin && git rebase origin/main
```

Then rerun the greps and counts from Tasks 1, 2, 3, 4, 6 and 7, and confirm each expected value. A failure here is a stop, not a note.

- [ ] **Step 2: Push and open the pull request**

```bash
git push -u origin feature/hardening-pass-redesign
```

Then open a pull request against `main` whose body carries the spec link, the dry-run report (cards filed, cards changed, the forced refusal), the weight, and the fact that the arms were waived with the design's reason.

- [ ] **Step 3: Write the session's memory summary**

One summary, English, tagged `hardening-pass`, `skill-authoring`, `vikunja-board`: what was asked, what changed, the two calls that shaped it (Act on card mutation, lenses loading their owning skills), and how the dry run verified it.
