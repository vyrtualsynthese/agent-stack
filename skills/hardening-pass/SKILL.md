---
name: hardening-pass
description: Use when the operator asks for a hardening pass, a step back to sweep the accumulated debt, a board tidy-up, a refactor, optimisation, documentation or security review of a repository, or says "what did we leave behind"
---

# Hardening pass

A pass takes a step back and improves one repository: it triages the cards already open, reads the
project from the points of view that repository actually has, and files what it finds. It changes no
code and no branch. The board is the deliverable.

**Order:** board triage, then the lens reading, then one reviewer that cuts the pass's own cards to
the profile ceiling. Each part loads the skill that owns it; this page carries the order and the gates,
and `references/` carries the tables.

**This skill is coupled to one harness in places.** The dispatch paragraph and the reader's tool denial
list name this instance's agent runner, because lenses are read by dispatched readers. On another
harness, dispatching is the *dispatch a role* action of `adapters/<harness>.md`; the lens list, the
block format and the card rules are portable.

A pass that also fixes things produces a diff nobody chose, and a board that no longer describes the
repository.

## 1. Which board

The Vikunja project whose title equals the **repository's** name. Take that name from the remote
(`git remote get-url origin` → `vyrtualsynthese/<name>.git`), or from the canonical checkout's
directory when there is no remote — never from the working directory, because a worktree's directory
is named after the task and matches no board. A project named in the request wins over the match. No
project and none named: stop, say which project is missing, and file nothing — never create one. An
empty project is not an invitation either: where the standing rule in `AGENTS.md` says a repository is
not boarded, file nothing and say so in the report.

A card filed from a worktree is written to that repository's board, never to the board of the checkout
the worktree was cut from: the two share objects, not a project.

The door and the calls are the `vikunja-board` skill. Columns are `Idea`, `Shaping`, `Backlog`,
`Doing`, `Validation`, `Done`; a pass writes only to `Backlog`.

## 2. What you are actually reading

Before the first command, read the last record. Query the memory store with the `memory` tool in
`search` mode, the query `<repo> hardening pass`, and scope `all-projects`; the newest record for this
repository is the previous pass. It names its date, its profile, the cards it filed, the weight and
what it skipped. Cite its cards in the report, and a finding the record carries is cited by id and
never filed again. If no record answers, say so in the report: one pass does not exhaust a repository,
and "no prior pass" is a fact worth stating before the first finding.

Then four commands, before the first finding. The first counts the tree and picks the profile, whose
thresholds and ceilings are in §8; name the profile in the report. That first count also opens the
weighing in §8: the session takes the four weight numbers before it dispatches, because a reader
cannot weigh for it.

```bash
git -C <repo> ls-files | wc -l
git -C <repo> status --short
git -C <repo> log --oneline -1
git -C <repo> rev-parse --short origin/main
git -C <repo> submodule status
```

The `submodule status` line is the preflight for the checks: a line beginning `-` is an
uninitialised submodule, so initialise it with `git -C <repo> submodule update --init` before
trusting any check failure. An empty vendored tree is not the edit.

A checkout behind its remote is a finding in its own right (Low), and the tree in front of you is not
the application: read the remote with the GitHub MCP, and never quote code the remote no longer has.
This is the failure that starts a pass on the wrong repository.

Then read the repository's `AGENTS.md`: how it is built, which checks it runs, what it already knows is
wrong, and — when the project has domain lenses — the `Lenses:` line. `AGENTS.md` also declares what the
project is wired to: cluster, cloud provider configuration, documentation site, public website, app
APIs, and the access to use for each. Inspect those read-only, with that access and no other. A repo
that declares none gets exactly one Low card asking for the table; do not go looking for a credential
to improvise with. A resource you cannot read with that access is a gap: name it as unread, and never
reach for a wider credential. A finding whose fix lands in another repository says so in the card and
is not edited here: that is a different session, with its own branch and board.

## 3. Board triage

Read `references/board-triage.md` when the `Backlog` is not empty; it holds the scope, the five
verdicts, the comment shape, the guards and the read-back. Act, do not propose: update, merge, split or
trash the card, and post the `Pass <date>:` comment first.

Triaging the cards is the pass's first spend, because a stale card sends the next session after a
problem that no longer exists. An empty `Backlog` proceeds to the lenses, and the report says triage
found nothing.

**Dedupe.** An existing card is cited by id in the report, not filed again. A finding that matches a
`Done` card may be a regression: confirm the problem is back, then say so in the card with the old id.
A resemblance is not a regression. A finding this pass would file that a prior pass already filed is
evidence the first card did not hold: do not file it a second time, file one card whose work is the
gate that would have caught it — a name in the repository's `.opencode/pack.json` and the check behind
it, a script under `hack/` when the check can be run — and cite the prior card in it. The gate refuses
the next session the same silent repeat, which a second card does not.

## 4. Lenses

Read `references/lenses.md` before the dispatch: it holds the seven core lenses, the domain registry,
the selection rule, the reader's brief and block, the shell note and the second read.

Seven core lenses are read every pass — functional, architecture, dev, documentation, security,
observability, maintenance — plus the domain lenses the repository declares. Each lens names the skill
that owns it and loads it; three own none — functional, architecture and dev — and the reference carries
their evidence rows.
A reader returns one block and nothing else, and `Not read:` is mandatory, even when it stops at
its step budget.

Dispatch one reader as a probe first, then the rest of the lens set in one batch, each with the lens
brief, the profile, the repository and its path, the board project id and the prior record's card
titles and weight. A reader that returns nothing, or no `Not read:` line, is dispatched once more; a
second bad block makes that lens `not read` in the report, and the other lenses still file. When the
probe comes back cancelled or fails to start — dispatch is unavailable, not a reader with a bad
block — do not spend the batch on retries: run the remaining lenses in this session, as one context,
load the skill each lens names before reading that lens, and say so in the report.

**The pass weighs the repository and stores the weight** in §8's block; the dev lens consumes the
churn ranking. Every lens passes through `solution-first` before it files a card that adopts or replaces
a tool or dependency: the candidates, the criterion, the licence.

## 5. Triage review

The pass files each lens's clustered card set as its block lands, and then one `critic` reads the set
the pass filed. The critic reviews for priority, and for any drop or merge that clustering missed,
and holds the ceiling; it does not replace the cluster-before-filing rule in §7. It returns keep, drop or merge
per card, with one line of reason; it picks the merge target; it never drops a priority 5 card; the
board-triage guards apply to its drops too. The session applies the verdicts — trash or
merge-and-trash — and the report lists every dropped card with its reason.

**Priority 5 outranks the ceiling.** The ceiling binds cards at 3, 2, 1 and 0; when the confirmed
priority-5 cards alone exceed it, every 5 is kept and the report states the overflow.

**The roll-up takes a slot.** It counts inside the ceiling like any other card, so a reviewer holding
the full ceiling either drops its weakest non-priority-5 finding to make room or, when the ceiling is
already full and candidates remain without a roll-up, the session drops it through this section's
drop-and-trash procedure before filing the roll-up. Priority 5 cards still follow the overflow rule
above.

This replaces any operator-approval gate: the operator's check is the report and the board, and the
ceiling is the reviewer's.

## 6. Priority

| Native `priority` | Meaning |
|---|---|
| 5 — critical | done as soon as it is seen: something is exposed, broken or losing data |
| 3 — high | ahead of any feature work |
| 2 — medium | later, but real |
| 1 — low | tidying; do it when passing nearby |

One per card, and the choice is yours: **5 for critical**, 3 for high, 2 for medium, 1 for low. 4
(Urgent) belongs to the operator, not to a pass. The number is a field in the create body; the
`priority/*` labels are retired, and a pass never attaches one.

## 7. Filing

**Search every status before drafting.** Before a finding is written as a candidate or sent for the
priority 5/3 second read below, search the project's cards in every status — `Idea`, `Shaping`,
`Backlog`, `Doing`, `Validation` and `Done` — for its symptom, by the failing command, error string,
component or file, not just this pass's already-filed cards. An open matching card is updated or cited
instead of filing a duplicate; a matching `Done` card is a regression or duplicate, so confirm the
regression and cite the old id per §3. Record the search and each candidate it dropped, with the
matching card.

**Cluster before filing.** A lens's `Cards:` are candidates, not filings: before the first POST
that block makes, the session clusters its candidates by subject — the same file, component or
failure — against each other and against every card this pass has already filed. File one card per
distinct cluster. A candidate that repeats a filed card's subject adds its evidence and its lens to
that card (a comment on it, or one more evidence line in its description) and is not POSTed again; a
cluster several lenses reported becomes one card that names every lens that reported it. Only a new
cluster is filed. The report names every merged cluster and the lenses it came from, beside the
triage reviewer's drops.

File as you go, one card at a time, and **file each lens's cards before you open the next reader's
report**. Do not accumulate findings to file at the end: the run has a bounded number of steps, and a
pass that reads first and files last runs out with nothing on the board — that is the failure this rule
exists for, and it has happened twice. File with the API, one card per call: create it in `Backlog`
with `POST /projects/{p}/tasks?format=markdown` (title, description, `bucket_id`, `priority`, and a
provisional `position`), attach the `task` label with `POST /tasks/{id}/labels`, post each `blocked`
relation with `POST /tasks/{id}/relations`, then write the real position with
`PUT /tasks/{id}/position` — below what it waits on, or inside its band. The recipes are in the
`vikunja-board` skill.

**Stop at the ceiling before the next `POST`.** Count every card this pass has filed so far,
including the roll-up, against the profile's ceiling in §8 before every create. A pass never files
past its ceiling, except for the priority 5 overflow in §5. When more candidates remain and the count
is one below the ceiling, reserve the last slot for the one priority 1 "Hardening pass `<date>` —
remaining findings" roll-up card instead of filing another finding card. If the count is already the
ceiling, no roll-up exists yet, and candidates remain, first drop the weakest non-priority-5 card
through §5's drop-and-trash procedure to free the slot, then file the roll-up in it. Once the roll-up
exists, append every remaining candidate to it, one line each, instead of issuing another create.
Priority 5 findings follow §5 and outrank the ceiling; the ceiling still bounds the rest.

The order the API accepts is not proof the card sits in its band: a pass that reimplemented the rule
landed a batch upside down on `ashudev-website`, so read the column back, or run the audit in §9, and
require check 11 to pass — priority 5 before 3, then 2, 1 and 0, and a card nothing blocks inside its
own band.

**The token is `$VIKUNJA_MCP_TOKEN`**, the bot's. Who wrote a card is the account that wrote it, so the
pass files as `bot-opencode`; the operator's own token is not the one to use on the board.

The body is an optional `Docs:` line, then what is wrong and the evidence — at most **2,500
characters**, the limit the audit reads. Every URL is a markdown label, never bare text, and a task link
is relative (`[/tasks/704](/tasks/704)`) while a PR link is absolute. A branch name is plain text and
never a link.

```text
Docs: [the page the finding came from](https://github.com/vyrtualsynthese/<repo>/blob/develop/docs/…)

What and why
- Neither `main` nor `develop` is protected, so a force-push or a direct push rewrites shared history
  with nothing at the remote to stop it. The fix is a GitHub repository setting, not a code change.

Evidence
$ GH_TOKEN="$GITHUB_PERSONAL_ACCESS_TOKEN" gh api repos/vyrtualsynthese/config/branches/main --jq .protected
false
```

The title is one imperative sentence: "Protect main and develop on GitHub".

**A priority 5 or 3 card is read a second time before it is filed.** Write the card's title, body and
priority, then dispatch one `critic` with that text and the repository path, and with no sight of the
lens report it came from. The card does not exist on the board yet: hold the text, and do not write the
card until the critic has answered — unchanged on `Confirm:`, corrected on `Reject:`. Filing first and
repairing afterwards leaves the board briefly carrying the high card the pass did not mean to file. It
answers in one line on three questions: whether the finding is still in the tree, whether the evidence
says what the card says, and whether the priority is the one §6 gives it. One call per card at most; a
failed call is recorded `not re-read`. Cards at priority 2 and 1 are not re-read.

## 8. Budget and profile

The profile picked from the count in §2 sets how much of the repository is read and how many cards the
pass may keep; it never lowers the evidence bar or the board's own gates.

| Profile | When | Backlog read | cards kept | lenses |
|---|---|---|---|---|
| `quick` | under 300 tracked files, or a re-run whose prior record is newer than the source | 10 | 4 | core, plus one domain |
| `standard` | 300 to 2,000 tracked files | 25 | 12 | core, plus up to two domain |
| `deep` | over 2,000 tracked files, or a repository where a mistake is expensive (infrastructure, credentials, a public site) | 50 | 12 | core, plus every declared domain |

The count is a floor, not a ceiling: stakes or the operator's request raise the profile, and the pass
says why it raised it. `quick` reads each lens to its strongest finding and stops. `standard` is the
workflow as written. `deep` reads every page, the full churn ranking and every declared linked resource,
and its report names the areas it still did not read.

The ceiling counts the cards filed after the triage review, including the roll-up card, and it is the
pass total, not a share per lens. At the ceiling, stop reading and file; a pass that spends its budget
discovering and never files has produced nothing. Whatever did not fit becomes one card, "Hardening
pass <date> — remaining findings", at native priority 1, listing the rest one line each — when it is
needed it is the last card, so a twelve-card pass is eleven findings plus the roll-up. If you have to
stop before the ceiling, file what is in hand before stopping.

**The weight.** Four numbers go in the closing report and the memory record, so the next pass compares
instead of starting from nothing. `product` is the filter the dev lens defines in `references/lenses.md`:
the tracked files the repository's product takes, in the paths and format chosen for it, not the
tests or the `docs/` pages. The weigh counts only regular tracked files (`git ls-files -s` modes
100644 and 100755, never symlinks 120000 or gitlinks 160000), because `git ls-files` follows a
symlink into a vendored submodule and counts lines the repository does not own. Report both the
regular-only and the `git ls-files` numbers when the delta matters. Define `product` in the same
shell before the two commands — without it both answer a zero line and exit 0, which is a weight
nobody took:

```bash
git ls-files -s | awk '$1=="100644" || $1=="100755" {print $4}' | product | xargs wc -l 2>/dev/null | tail -1
git ls-files -s | awk '$1=="100644" || $1=="100755" {print $4}' | product | xargs wc -l 2>/dev/null | sort -rn | head -6
```

The first line is the product files and their lines; the second is the total, then the five largest
product files; `product` is the filter in `references/lenses.md`. The other two numbers are the
declared runtime dependencies — the manifest or lock file the repository ships, or `none`, never a
dev-only requirements file — and the adopt candidates this pass named. Growth over the previous record
is a finding on its own, even when every file is small, and its card says which number grew and by how
much. A pass whose prior record carries no weight says it is the first to weigh.

## 9. Report back

The report carries the posture list: one line per Scorecard check, each `present`, `gap` or
`not applicable` with its evidence or reason, and the card covering every `gap`. The security lens
answers every line fresh in this pass and returns them as its `Posture:` block, read from
`references/posture.md` when you are the security lens or the report needs the posture list, and the
report copies that block unchanged. Remote settings — branch
protection, review rules, workflow permissions — are re-read in the same pass with the GitHub access
§2 uses; a line from a previous pass or an earlier error is never inherited. A check the pass did not
answer is a check it did not read.

Run `python3 ~/.opencode/skills/vikunja-board/audit.py --project <id>` again after filing — check 11 is
a card's place in the column, and the handover gate refuses a card the audit flags. Name every finding
it prints in the report, filed, cited or in the roll-up, with the card that covers it: a count on its
own leaves the finding nobody filed blind.

Before the report, write the pass's own record to the memory store: the date, the profile, the
repository, the card ids filed and changed, the weight, the card ids triaged, and what was deliberately
skipped, tagged `hardening-pass` and the repository name. The next pass reads that record first, so a
pass that leaves none is the reason December re-files June.

The report's first line names the profile, and it carries counts per priority, the count of cards
this pass filed against the ceiling (for example `Cards filed: 12 of 12 (11 findings + 1 roll-up)`),
the four weight numbers, the product format chosen for the churn filter, the card titles, the triage ledger (card id,
verdict, action), each audit finding and its card, the lenses read and those not read with the
reason, the cards the triage reviewer dropped with its reason, what you deliberately skipped, the
existing cards you cited instead of duplicating, and each candidate the all-status search dropped
with the card that matched it. The report check fails when the count exceeds the ceiling without the
priority-5 overflow named, or when a remaining candidate has no place in the roll-up. It also carries
the second read: one line per card at priority 5 or 3, `re-read — confirm`,
`re-read — rejected, <what changed>` or `not re-read — <why>`, and one line naming the cards at
priority 2 or 1 that were not re-read because severity does not fund it.

## 10. Continuous improvement

The pass does not end with the report. Its last step reads the pass itself: which step was skipped,
reordered or paid for twice, and what would have made this run cheaper or more correct? The answer is
part of the deliverable, not a note left in the session.

- Name the step and its cost in one line, with the evidence: the empty submodule that made 146 tests
  look broken, the card filed before its second read, the lens skill not loaded.
- File a card in the repository that owns the fix, under the same dedupe and priority rules as any
  other finding. A pass mechanic belongs to the board that carries this skill; a board-behaviour defect
  belongs to the `vikunja-board` board; a harness defect belongs to the board that already tracks the
  harness.
- Do not edit this skill in the same pass unless the operator asked for the change. A pass that fixes
  its own rule produces a diff nobody chose. When the operator does ask, make the edit on a branch, run
  the suite, and hand it over like any other change.
- Put the lesson in the memory record's trap line, so the next pass reads it before its first command.

## Gotchas

- **Trash is not delete.** `DELETE /tasks/{id}` moves a card to the trash and the bot gets `403` on
  `/permanent`; the operator empties it. That trash is the only way back from a card the pass replaced,
  which is why the `Pass:` comment comes first.
- **A description edit needs the merge-patch header.** `PATCH /tasks/{id}` with
  `Content-Type: application/merge-patch+json` and `X-Vikunja-Format: markdown`; a merge patch drops the
  query string, so `?format=markdown` is ignored and the text lands as literal Markdown.
- **An empty `Backlog` is not a failed gate.** Triage found nothing; the lenses still run.
- **Priority 5 outranks the ceiling**, and the report says by how many cards it did.
