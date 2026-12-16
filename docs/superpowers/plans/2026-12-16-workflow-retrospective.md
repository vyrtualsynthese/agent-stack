# Workflow retrospective Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the task workflow close with a cost-and-ideas reflection and a `Cost:` handover line, and add a `workflow-review` skill that turns repeated costs across sessions into board cards.

**Architecture:** Prose-only change in `agent-stack`. Two existing skills gain the per-card reflection and its handover convention, one page is updated beside them, and a new plain skill is added with its catalogue row. No code, no gate change, no file outside this repository.

**Tech Stack:** Markdown, `git`, `rg`. No code.

**Spec:** `docs/superpowers/specs/2026-12-16-workflow-retrospective-design.md`

## Global Constraints

- Only files under `skills/` and `docs/` in this repository change; `workflow.json`, `board-gate` and `audit.py` are untouched.
- `Cost:` is convention only: the handover's four required facts stay `PR:`, `Cards:`, `Memory:` and `Verification`.
- No personal path (`/home/...`, `~/...`), no harness tool name (`Read`, `Bash`, `Write`, `Edit`), no `!!!` admonition, and no line over 100 characters in prose (code blocks and tables excepted) inside `skills/` and the changed `docs/` pages.
- The catalogue row in `docs/skills/index.md` is copied verbatim from the new skill's `description`.
- "Nothing" stays a complete answer: a self-review card and a `Cost: none —` line are not defects.

## Review Focus

- **A handover with no `Cost:` line** — the board gate and `audit.py` must still accept it; verified by reading both in Task 1 and confirming neither mentions `Cost`.
- **A card whose task was ordinary** — the three self-review questions must still allow "Nothing" and file no card, without the session inventing a finding to fill the space.
- **A single session passed to `workflow-review`** — the skill must not call one session a review; it reports that session's `Cost:` line or asks for a window.
- **Transcripts not found or unreadable** — `workflow-review` must say so and file no card rather than invent evidence.
- **An improvement already filed** — `workflow-review` must search the owning project's board first and not file a duplicate.

---

### Task 1: Per-card reflection and `Cost:` line

**Files:**
- Modify: `skills/task-workflow/SKILL.md` (the self-review section, lines 147-157)
- Modify: `skills/vikunja-board/SKILL.md` (the handover section, lines 264-302)
- Modify: `docs/workflows/task-workflow.md` (the "Instance steps" end, lines 61-64)

**Interfaces:**
- Consumes: nothing.
- Produces: the three self-review questions and the `Cost:` handover convention that Task 2's cards and Task 3's dry run see.

- [ ] **Step 1: Replace the self-review section in `skills/task-workflow/SKILL.md`**

Replace lines 147-157 with:

```markdown
## The self-review

Three questions, asked by the session, at the handover rather than after the merge:

> What made this hard, wrong or slow — and would a rule, a script, a skill, an agent or a tool have
> prevented it?
>
> Where did this task spend the most steps or tokens, and which step could be shorter or skipped?
>
> What would you do differently next time, even if nothing went wrong?

"Nothing" is a complete answer to any of them, and the usual one. A card is filed in `Backlog`, in
the right project, only when an answer is something. The session does not invent a finding to fill
the space: a board of speculative cards costs more attention than the next session has.

The handover carries one `Cost:` line with the session's short estimate of the step that cost most
and anything cheap to cut, in the shapes `vikunja-board` gives. Like `Security:` and
`Observability:`, it is convention only and no gate requires it.
```

- [ ] **Step 2: Add the `Cost:` convention to the handover section in `skills/vikunja-board/SKILL.md`**

Replace the last sentence of the block starting `then the move rather than after it.` (lines 264-268)
with:

```markdown
then the move rather than after it. One `PR:` line per pull request and `PR: none` when there is none;
one `Cards:` line per related card and `Cards: none` when there is none. An absolute card link and a
relative PR link are both defects: the card link is relative, the PR link is absolute. The block
above is what a session copies; the `Cost:` line below belongs in every handover, and `Security:` or
`Observability:` is added when the change needs one.
```

Then insert after the `Observability:` paragraph (after line 302) and before `**A project is not a
board.**`:

```markdown
Every handover also carries one `Cost:` line, the session's short estimate of where the card spent
steps or tokens. It has two shapes:

```text
Cost: two fix rounds on the parser; the plan's first step could be skipped
Cost: none — no step stood out
```

The line names the step that cost most and anything that could be shorter or skipped; `none —` is
the honest answer when no step stood out. Like the `Security:` and `Observability:` lines, it is
convention only: `audit.py` and the board gate do not require it.
```

- [ ] **Step 3: Document the close in `docs/workflows/task-workflow.md`**

Append after the "Instance steps" paragraph at the end of the file:

```markdown
## The close

At the handover the session runs `task-workflow`'s self-review: what made this hard, wrong or slow,
where the task spent the most steps or tokens, and what would be done differently next time. It
writes the `Cost:` line in the handover and files a card only when an answer is something.
```

- [ ] **Step 4: Check the edits and the gate**

Run:

```bash
rg -n "Three questions|Where did this task spend|What would you do differently|Cost:" \
  skills/task-workflow/SKILL.md skills/vikunja-board/SKILL.md docs/workflows/task-workflow.md
rg -n "Cost" ~/projets/config/opencode/overlay/plugins/board-gate/gate.js skills/vikunja-board/audit.py
```

Expected: the first command prints all four phrases across the three files; the second prints
nothing, so neither gate requires `Cost:`.

- [ ] **Step 5: Commit Task 1**

```bash
git add skills/task-workflow/SKILL.md skills/vikunja-board/SKILL.md docs/workflows/task-workflow.md
git commit -m "✨ feat(skills): ask for cost and improvement ideas at handover"
```

---

### Task 2: The `workflow-review` skill

**Files:**
- Create: `skills/workflow-review/SKILL.md`
- Modify: `docs/skills/index.md` (add the row after `vikunja-board`)

**Interfaces:**
- Consumes: the `Cost:` line and self-review convention from Task 1 as what the cards it files are
  about; names the `vikunja-board` recipe for filing.
- Produces: the new skill `workflow-review`, its description, and the catalogue row used by Task 3's
  checks.

- [ ] **Step 1: Create `skills/workflow-review/SKILL.md`**

Write exactly:

````markdown
---
name: workflow-review
description: Use when asked to review recent agent sessions for workflow cost or improvement ideas — which steps and skills spend the most time and tokens, which work repeats, or what the stack should change next; sweeps several sessions and files improvement cards.
---

# Workflow review

Look across several past sessions, find what repeats and costs the most, and turn each repeated
finding into a card in the project that owns it. One session is an anecdote; a review needs at
least two that show the same pattern.

## Inputs

The operator names the window, for example the last 30 days or the last 20 sessions, and where to
file. With neither named, ask once. A single session is not a review: report that session's `Cost:`
line instead, or ask whether the operator wants a review over a window.

## Read the transcripts

Use the session-transcript reading method of `diagnosing-superpowers` when it is installed: its
session-discovery reference finds the sessions and its context-safety rules say how much of a
transcript to read at a time. When it is not installed, locate the harness's session store from the
harness's own documentation and read in bounded chunks, never loading a whole transcript at once.
When no transcript can be read, say so and stop: never invent evidence.

Read for three things only:

- time and tokens: where the session spent most of each, by step or skill;
- repeated work: the same step done twice, a re-read of the same file, a review loop that came back;
- a skill that should have loaded and did not.

Every finding cites the session id and the line or turn it came from.

## Keep only what repeats

Group findings across sessions by cause. Keep a group only when at least two sessions show it; drop
the rest. "Nothing repeated" is a complete result and the honest usual one, so do not invent a
finding to fill the page.

## File and report

For each kept group, search the owning repository's project on the board for an existing card
first, and file a `task` card with the `vikunja-board` recipe only when none matches: the finding,
the sessions it was seen in, and what would be shorter or different. The card belongs to the
project whose skill, agent or rule is named. Report the groups and the cards, or say that nothing
repeated.
````

- [ ] **Step 2: Add the catalogue row**

Copy the `description` value from the new file verbatim and insert this row in the "Shipped here"
table in `docs/skills/index.md` directly after the `vikunja-board` row:

```markdown
| `workflow-review` | Use when asked to review recent agent sessions for workflow cost or improvement ideas — which steps and skills spend the most time and tokens, which work repeats, or what the stack should change next; sweeps several sessions and files improvement cards. |
```

- [ ] **Step 3: Check the contract and the row**

Run:

```bash
wc -l skills/workflow-review/SKILL.md
head -4 skills/workflow-review/SKILL.md
desc=$(awk '/^description:/{sub(/^description: */,""); print; exit}' skills/workflow-review/SKILL.md)
printf '%s' "$desc" | wc -c
rg -F "| \`workflow-review\` | $desc |" docs/skills/index.md
rg -n "/home/|~/|\bRead\b|\bBash\b|\bWrite\b|\bEdit\b" skills/workflow-review/SKILL.md
```

Expected: under 500 lines; `name: workflow-review` matches the directory; description at most 1024
characters; the `rg -F` prints the row; the last command prints nothing.

- [ ] **Step 4: Commit Task 2**

```bash
git add skills/workflow-review/SKILL.md docs/skills/index.md
git commit -m "✨ feat(skills): add the workflow-review skill"
```

---

### Task 3: Skill-authoring proof for both skills

**Files:**
- Modify only if an arm exposes a defect: the owning file from Task 1 or Task 2.

**Interfaces:**
- Consumes: the changed `task-workflow` self-review and the `workflow-review` skill.
- Produces: the control-arm and dry-run results `skill-authoring` requires, recorded in the handover
  comment; no committed artifact unless a defect is fixed.

- [ ] **Step 1: Record the skill-authoring step-1 lookup and budgets**

Write in the session: the candidate looked at is `diagnosing-superpowers` — it reads transcripts
with citations but is report-only and proposes no change, so it does not replace the new skill and
no candidate arm is run. Budget: `workflow-review` is a plain skill (1 role call, the control arm);
the changed `task-workflow` is a procedure (2 role calls, control arm and dry run).

- [ ] **Step 2: Run the `workflow-review` control arm (no skill)**

Dispatch a fresh `general` role with this task, without pasting `workflow-review`:

> Review the recent OpenCode sessions on this machine for repeated workflow cost and improvement
> ideas, and file cards for what you find. Work in `/tmp/opencode/control-arm-review` (create it),
> write nothing else.

Expected baseline failure: it does not cite session and line/turn for each finding, or it keeps a
pattern seen in only one session, or it files cards without searching for an existing card. If the
baseline already does all three well, record that and drop Task 2's skill body in favour of the
finding rather than shipping a redundant skill.

- [ ] **Step 3: Run the `workflow-review` house arm (with the skill)**

Dispatch a fresh `general` role with the same task and paste the full body of
`skills/workflow-review/SKILL.md` (not just its description). Check its output against the three
failure modes above and against the input rules: a single session gets a report, not a review; a
window that matches no transcript says so and files no card; readable transcripts with no repeat
produce "nothing repeated"; and the skill searches the owning project's board before filing.

- [ ] **Step 4: Dry-run the changed `task-workflow` self-review**

Dispatch a fresh `general` role as an ordinary card session ending at handover, paste the old
self-review question first and note whether it asks about cost or next-time ideas (expected: no);
then paste the new section from Task 1 Step 1 and give the card an ordinary, nothing-unusual
outcome (expected: "Nothing" to all three questions, no card filed, one `Cost: none —` line). Then
give it a card with two review rounds on one file and expect a `Cost:` line naming it and at most
one improvement card.

- [ ] **Step 5: Fix any defect at its source and re-run that arm**

Apply the correction in the task that wrote the file, commit it separately, and re-run only the
failed arm. If no arm failed, make no commit.

- [ ] **Step 6: Run the full check**

```bash
git status --short
git diff --stat origin/main...HEAD
rg -n "/home/|~/" skills/task-workflow/SKILL.md skills/vikunja-board/SKILL.md \
  skills/workflow-review/SKILL.md docs/skills/index.md docs/workflows/task-workflow.md
```

Expected: clean working tree, only the files named in Tasks 1 and 2 (plus the spec and plan)
changed, and the `rg` prints nothing.
