---
name: hardening-pass
description: Use when the operator asks for a hardening pass, a step back to sweep the accumulated debt, a refactor, optimisation, documentation or board review of a repository, or says "what did we leave behind"
---

# Hardening pass

A pass reads one repository and everything it is wired to, then files what it finds as cards. It
changes nothing else: no branch, no pull request, no edit or move of a card that already exists. The
board is the deliverable.

**This skill is coupled to one harness in places.** The dispatch paragraph and the reader's tool
denial list name this instance's agent runner, because the five axes are read by dispatched readers.
On another harness, dispatching is the *dispatch a role* action of `adapters/<harness>.md`; the axis
list, the block format and the card rules are portable.

That is not modesty. A pass that also fixes things produces a diff nobody chose, and a board that no
longer describes the repository.

## 1. Which board

The Vikunja project whose title equals the repository's directory name. A project named in the request
wins over the match. No project and none named: stop, say which project is missing, and file nothing —
never create one. An empty project is not an invitation either: where the standing rule in `AGENTS.md`
says a repository is not boarded, file nothing and say so in the report.

The door and the calls are the `vikunja-board` skill. Columns are `Idea`, `Shaping`, `Backlog`,
`Doing`, `Validation`, `Done`; a pass writes only to `Backlog`.

## 2. What you are actually reading

Before the first command, read the last record. Query the memory store with the `memory` tool in
`search` mode, the query `<repo> hardening pass`, and scope `all-projects`; the newest record for this
repository is the previous pass. It names its date, its profile, the cards it filed, the weight and
what it skipped. Cite its cards in the report, and a finding the record carries is cited by id and
never filed again — the gate rule in §3 is what replaces a second filing. If no record answers, say so
in the report: one pass does not exhaust a repository, and "no prior pass" is a fact worth stating
before the first finding.

Then four commands, before the first finding. The first counts the tree and picks the profile, whose
thresholds and card ceilings are in §8, and every axis is read at that breadth; name the profile in
the report.

That first count also opens the weighing in §4: the session takes the four weight numbers before it
dispatches, because a reader cannot weigh for it.

```bash
git -C <repo> ls-files | wc -l
git -C <repo> status --short
git -C <repo> log --oneline -1
git -C <repo> rev-parse --short origin/main
```

A checkout behind its remote is a finding in its own right (Low), and the tree in front of you is not
the application: read the remote with the GitHub MCP, and never quote code the remote no longer has.
This is the failure that starts a pass on the wrong repository.

Then read the repository's `AGENTS.md` — how it is built, which checks it runs, what it already knows
is wrong — and the board page it names, `docs/agent/board-and-worktrees.md` in `config`.

## 3. Dedupe first

Read the whole `Backlog` and `Done` column, the known-issues section of `AGENTS.md`, and the board
page.
An existing card is cited by id in your report, not filed again. A finding that matches a `Done` card
may be a regression: confirm the problem is actually back before filing, and then say so in the card
with the old id. A resemblance is not a regression.

Filing thirty cards over three passes is how a board stops being read.

A finding this pass would file that a prior pass already filed is evidence the first card did not
hold. Do not file it a second time: file one card whose work is the gate that would have caught it —
a name in the repository's `.opencode/pack.json` and the check behind it, a script under `hack/` when
the check can be run — and cite the prior card in it. A finding filed twice becomes a gate; the
second filing is never a second card for the finding. The gate refuses the next session the same
silent repeat, which a second card does not.

## 4. The five axes

In this order, and for this reason: security first, because it is the only axis where time is exposure;
documents second, because a false claim there makes every later reading wrong; the board third,
because its stale cards mislead exactly this pass; then structure; then cost.

**Each axis is read by its own worker.** The pass dispatches five `axis-reader` workers, one per axis,
all five in one batch, each with the axis brief below, the profile, the repository and its path, the resolved
board project id (a reader cannot stop to ask which board, and the board axis runs `audit.py
--project <id>`), and the prior record's card titles and weight. The reader returns one block and
nothing else:

```text
Axis: <name>
Findings:
- <one line> — evidence: <file:line, or the command and its output>
Not read: <what was skipped and why; "none — <reason>" only when the axis was read whole>
Cards:
- <imperative title> — priority <n> — <one-line evidence>
Posture: (the hardening reader only, when the security-audit skill is read)
- <Scorecard check>: <present|gap|not applicable> — <evidence or reason>
```

`Posture:` is the one field only the hardening reader fills, because the 18 Scorecard checks are that
axis's own reading and cannot be reconstructed from a finding list. A reader that proposes no card
writes `Cards: none`, and that is a complete answer. The fixed order above stays the order of the
report, not of the reading. A reader that returns no `Not read:` line, or nothing, is dispatched once
more; a second failure makes that axis `not read` in the report, with the reason, and the other four
still file. A reader that hits its 40-step ceiling returns the block early with `Not read:` naming
what it dropped. A session that cannot dispatch runs the five axes itself, as one context, and its
report says so.

**The reader's shell is the session's shell.** `axis-reader` keeps `shell` because every axis runs
commands: `git` for the churn and the history, `uvx ruff` for the structure, `audit.py` for the board,
`check_docs_staleness.py` for the pages. The lane is read-only by its brief and by the tools denied
around it — `edit`, `subagent`, the board, the harness and the cluster MCP servers — not by its
command line. A shell command can still write a file, run `vk new`, `git commit` or `kubectl`, and
read any credential the session's environment carries, because a tool shell runs with the session's
authority. `cat .env` in that shell asks nothing: the ask is a rule on the `read` tool. That is
accepted rather than fenced. A narrow allowlist cannot cover `git`, `ruff` and the Python scripts
without denying an axis its own evidence, and a denylist a prefix defeats is a boundary that does not
exist — [the handbook's decision](https://github.com/vyrtualsynthese/handbook/blob/main/docs/decisions/2026-12-01-agent-shells-are-admin.md)
says a tool shell is admin and must not be described as a boundary. The reader writes nothing because
the brief says so and the session files every card: a proposal that arrives as a filed card is a
failed reading.

| Axis | What to look for | Evidence a reader can check |
|---|---|---|
| Hardening | exposure of the live thing, auth gates, secrets in config or history, workflow permissions, unpinned actions, upload and input paths | the configuration that sets the headers, the rendered rule, the workflow file, the check that prints it |
| Documentation | the page's kind, its voice and its runbook shape against the `documentation` skill; every count, path, command and step a page claims against what the repository does; dead links; pages absent from the nav | the file and line, the command and its output |
| Board | cards that no longer match reality, wrong column, missing parent, duplicates, cards that have not moved | the card id and the line in the repo that contradicts it |
| Refactor | weighs the repository and asks whether to own it at all: DRY, KISS and modularity, duplication, abandoned files, conventions it states and breaks, read in order of how often each file changes | the two paths, the file and its second reason, or the rule and the commit count `git log --since=6-months` gives it |
| Optimisation | cost, image size, slow checks, redundant jobs | the number, the thing it is compared to, and where the comparison comes from |

**The security axis is the `security-audit` skill.** Load it and run its Guidance mode — no output
directory, no artifacts — over the repository, its exposure surface and the linked resources; run full
audit mode only when the operator asks for one. Its findings become cards here — the findings file is
not the deliverable.

**The posture list comes first.** Before the vulnerability reading, answer one line for every check
OpenSSF Scorecard publishes — 18 on 2026-12-02, and
[the published page](https://scorecard.dev/#the-checks) wins if it changes. Scorecard is a published
checklist of repository security practices, not a scanner this repository has to run. The table below
says what each line looks at. Each line is one of:

- `present — <evidence>`: the file, setting or command that shows it;
- `gap — <evidence>`: the same, showing what is missing, and it becomes a card;
- `not applicable — <reason>`: why the check cannot apply to this repository.

A pass that leaves a check out has not read it. A posture line is a hardening gap, never a
vulnerability: the security-audit skill's first anti-pattern keeps a missing best practice out of a
finding, so the card says what is missing and the vulnerability reading stays with the boundary work.

| Scorecard check | What the line looks at |
|---|---|
| `Vulnerabilities` | the dependency files and the report of the tool that scans them; `not applicable` when the repository ships no dependencies |
| `Dependency-Update-Tool` | `.github/dependabot.yml`, `renovate.json`, or the updater the repository actually runs |
| `Maintained` | the last commit date (`git log -1 --format=%cs`) and whether the repository is still in use |
| `Security-Policy` | `SECURITY.md` at the root or under `.github/` |
| `License` | the licence file, or the licence field in the package manifest |
| `CII-Best-Practices` | a bestpractices.dev badge and the level it claims — OpenSSF's badge for a project's security process |
| `CI-Tests` | the workflow that runs the suite in CI; `not applicable` when the repository states its tests run by hand |
| `Fuzzing` | a fuzz target or an OSS-Fuzz integration; `not applicable` when nothing parses untrusted input |
| `SAST` | a CodeQL workflow or another static analyser in CI — a tool that reads the source for bad patterns |
| `Binary-Artifacts` | tracked executables, wheels or minified bundles: `git ls-files` filtered by file type |
| `Branch-Protection` | the protected state and rules of `main` and the integration branch, read with the GitHub access §2 already uses |
| `Dangerous-Workflow` | `pull_request_target`, an event field inside `run:`, or a checkout of an untrusted ref — a workflow pattern that gives a pull request the repository's secrets |
| `Code-Review` | whether the branch settings require a review, and whether changes actually arrive by pull request |
| `Contributors` | contributors from at least two organisations; `not applicable` for a single-operator repository |
| `Pinned-Dependencies` | actions by full commit SHA, images by digest, and dependencies fixed to an exact version |
| `Token-Permissions` | the `permissions:` block of every workflow, and the default it inherits — what the job's GitHub token may write |
| `Packaging` | a package published from CI; `not applicable` when the repository publishes none |
| `Signed-Releases` | a signature or attestation on the release assets; `not applicable` when there are no releases |

The evidence is the repository, its settings and its published artefacts. It is never a request to the
live thing: `security-audit`'s universal execution safety says "Do not probe deployed endpoints,
external services, shared infrastructure", and that rule wins over a live probe of the deployed
thing. A header, a cookie flag or an exposure that can only be seen on the running service is a
`needs_validation` line on a card, for the operator to check with their own access.

**Every axis passes through `solution-first` before it files a card that builds or replaces something.**
Load the skill when the pass starts, not when a finding appears. A card that says "write a script to
collect X", "add a wrapper for Y" or "build a dashboard that shows Z" is the failure it
exists to prevent: the trade has an answer, and the pass owes it two or three lines — the candidates,
the criterion that decided, the licence with a link. The same holds for code the repository already
owns: a card that would hand-roll a collector, keep a script where the stack already ships the tool,
or maintain an application a product does, owes those lines too. A missing collector is checked
against a published exporter and the mixin the stack already ships, a missing alert against the rule
set its Prometheus already runs, a missing gate against the plugin the harness already loads. When
nothing exists, the card says what the pass looked at and where it looked, and that sentence is what
makes the rest credible. Check
`https://github.com/vyrtualsynthese/handbook/blob/main/docs/sessions/solution-first.md` first: a need settled there is not searched again. The skill's own
exception holds here too — a bug, a refactor, a configuration change or a version bump inside what the
stack already runs is not this pass's question, because that decision was made when it was adopted.

**The documentation axis is the `documentation` skill.** Load it and read every page under `docs/` the
way it reads them, read-only: nothing is rewritten in the pass, and a finding becomes a card naming the
file and the line, the same way the security axis's findings do. It gives four finding types:

- **The wrong kind**: the banner's `Kind:` is not the one the reader's question needs, or there is no
  banner at all — an `explanation` that is a how-to, a how-to that is a dated record nobody will
  re-date, a page placed in the handbook that only makes sense next to the code.
- **The wrong voice**: prose that instructs where it should describe — an `explanation` or `reference`
  written as numbered steps.
- **The unsafe runbook**: a procedure that destroys data or access with no way back beside the
  destructive step, or that starts without a check the reader runs first — the skill's `## Rollback` and
  `## Preconditions`, under whatever heading the page calls them. A runbook is the one page a reader
  runs without stopping to doubt it.
- **The dead subject**: the service, chart, script or host the page describes is gone. That is a delete
  card — the page, its nav entry and its inbound links — never a refresh.

A page under `docs/` that is in no nav entry is a finding of its own: nothing on the site links to it
(R14, in the rules page linked below).

`docs/superpowers/` is a record directory, not a page set: a design or plan stays only while a live
page, a test or code cites its path (the rule is in `docs/development.md`). Count the records no file
outside the directory names and file one card to retire the uncited ones — never delete one in the
pass, which changes nothing. A record carrying the pass's own date was written by a running session
and is left out of the count.

**The documentation axis has a report.** In a project repository that carries the scripts,
`python3 hack/check_docs_staleness.py` prints every page whose sources moved after the date the page
was verified; file one card per pair it prints, and never refresh the page in the pass. The rule is R15
in
[the handbook's documentation rules](https://github.com/vyrtualsynthese/handbook/blob/main/docs/sessions/documentation-rules.md),
which every repository shares, and its `Freshness` paragraph sets the priority: native priority 1 for a
newer source, native priority 3 for a page about a restore, a rollback or a credential rotation. When
the script or the rules page is absent, read every page in `mkdocs.yml`'s nav against the source it
describes, and say in the report which pages were read.

**The board axis is the audit.** Run
`python3 ~/.opencode/skills/vikunja-board/audit.py --project <id>` read-only when the axis
starts — the absolute path, because the pass runs in another repository's checkout — and file its
strongest one or two findings as cards — or cite the card that already covers one, under the same
dedupe as every other axis — putting every other finding it prints into the roll-up card (§8). The
audit is the axis's reading, not only the count in the closing report, because its checks
are board findings: check 11 is a card's place in the column, above a card it waits on or below a
higher-priority one, and `vk move` refuses a card the audit flags. A pass that leaves those unnamed
leaves the next session stuck on a board the pass said was clean.

**The refactor axis starts from churn, and weighs what the repository owns.** A small flaw in a file
edited weekly costs more than a large one nobody opens, which is how SonarQube and CodeScene rank
debt. Rank the **product** files — the tracked files a library could replace, so not the tests, the
`docs/` pages, or the data and documentation formats the filter names — by the commits that touched
each in the last six months. Write the filter once and use it for the ranking and for the weight:

```bash
product() {
  grep -Ev '(^|/)(tests?|docs)/|(^|/)test_' \
    | grep -Ev '\.(md|json|ya?ml|txt|toml|lock|cfg|ini|patch|png|svg|jpg|jpeg|gif|ico|woff2?|ttf|pdf)$|(^|/)\.'
}
```

An extensionless file stays in, and that is the point: no extension marks it, so a ranking limited
to one language's suffix never sees the code that costs the most. `opencode/bin/vk` is the case that
taught this: it carried 2,610 lines before card #1288 split it, and the old `*.py` filter never
ranked it. Change the extension list for the tree in front of you, and say so in the report when you
do.

```bash
git log --since=6-months --name-only --format= --diff-filter=d \
  | product | sort | uniq -c | sort -rn \
  | while read -r n f; do [ -f "$f" ] && echo "$n $f"; done | head -10
```

Run it from the repository root: `--diff-filter=d` drops a file deleted inside the window, the `-f`
test resolves each path against the working directory, and `git log` still lists a rename's old name,
so a path that no longer exists is dropped before the list is read.

Three principles shape the reading, and each carries the evidence a reader reruns:

| Principle | What the pass reads | The evidence |
|---|---|---|
| DRY | one fact in two places | the two paths |
| KISS | a function with too many branches or statements, a module longer than its job | `C901` and `PLR0915` for a function, the file's line count for a module |
| modularity | a module with one consumer, or two reasons to change | the file and its second reason |

```bash
uvx ruff@0.14.5 check --select C901,PLR0915,ARG,SIM,ERA <the paths, most churn first>
```

The `ARG` hits in tests are unused arguments on the stubs a test passes instead of the real function,
not findings, so a pass reads the list before filing. `SIM` is KISS at the level of one expression;
`ERA` and `uvx vulture@2.14` ([vulture](https://github.com/jendrikseipp/vulture), MIT) cover code
nothing calls, when the pass wants them.

**Then ask whether to own it at all.** For each file in the churn top 10 and each component the pass
opened for another reason, look for a maintained library, a dependency the stack already ships, or a
whole product that would do the job. `solution-first` sets the evidence: the candidate with its link,
the licence, a release in the last year, the features adopting it would lose, and the criterion that
decided. A candidate that fails one of them is reported as looked at and refused, in one line. A file
that is at least 400 lines **and** in the churn top 10 is one simplification card even when no
candidate exists; a file that is large but cold is a report line, because size alone is not a cost.
The adopt card is a `task` titled "Adopt `<candidate>` for `<component>`", or, where the component is
an application, "Evaluate `<candidate>` as a replacement for `<thing>`" — the switch itself is a
`feature`, and the operator's.

**The pass weighs the repository and stores the weight.** Four numbers go in the closing report and
into the memory record, so the next pass compares instead of starting from nothing:

```bash
git ls-files | product | xargs wc -l 2>/dev/null | tail -1
git ls-files | product | xargs wc -l 2>/dev/null | sort -rn | head -6
```

The first line is the product files and their lines; the second is the total, then the five largest
product files. The other two numbers are the declared runtime dependencies — the manifest or lock
file the repository ships, or the word `none` when it ships none, and never a dev-only requirements
file — and the adopt candidates this pass named. Growth over the previous record is a finding on its
own, even when every file is small, and its card says which number grew and by how much. A pass whose
prior record carries no weight says it is the first to weigh.

**An optimisation finding carries its comparison.** "The measurement" is half a finding: 40 s for the
suite or 200 MB for an image passes or fails against what? One line per finding gives three parts a
reader can check — the number, the thing it is compared to, and where the comparison comes from: the
last release, the upstream default, another project in the stack, or the threshold this card proposes.
The three fit the 2,500-character body budget that §7 enforces, so a card that says only
that something is slow is not filed.

## 5. Linked resources

`AGENTS.md` declares what the project is wired to — cluster, cloud provider configuration, documentation
site, public website, app APIs — and the access to use for each. Inspect them read-only, with that
access and no other. A repo that declares none gets exactly one Low card asking for the table; do not
go looking for a credential to improvise with. A resource you cannot read with that access is a gap:
name it in the report as unread, and never reach for a wider credential.

A finding whose fix lands in another repository says so in the card and is not edited here: that is a
different session, with its own branch and board.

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

**Severity decides the second read.** A card at priority 5 or 3 is read a second time by a lane that
did not write it before it is filed (§7); 2 and 1 are not. The cost is one call per such card at
most, on `critic` — the candidate verifier the security audit already uses — because a wrong
critical or high card sends a session after a problem that is not there, or past one that is.

## 7. Filing

File as you go, one card at a time, and **file each axis's cards before you open the next reader's
report**. Do not accumulate findings to file at the end: the run has a bounded number of steps, and
a pass that reads first and files last runs out with nothing on the board — that is the failure this
rule exists for, and it has happened twice. File with `vk new`, one call per card:

```bash
vk new config "Protect main and develop on GitHub" --body-file - --priority 3
```

It posts the card into `Backlog` with the native `priority` you give it, attaches the `task` label,
records each `--blocked-by` relation, and places the card through the same `place()` the board uses —
below what it waits on, or inside its band. Do not recompute a midpoint or carry the `Backlog` bucket
id — the command settles all of it. The order the API accepts is not proof the card sits in its band:
a pass that reimplemented the rule landed a batch upside down on `ashudev-website`, so read the
column back, or run the audit in §9, and require check 11 to pass — priority 5 before 3, then 2, 1
and 0, and a card nothing blocks inside its own band.

**The token is `$VIKUNJA_MCP_TOKEN`**, the bot's. Who wrote a card is the account that wrote it, so the
pass files as `bot-opencode`; the operator's own token is not the one to use on the board.

The body is an optional `Docs:` line, then what is wrong and the evidence — at most
**2,500 characters**, and `vk new` refuses a body over that budget. Keep it to what is wrong and
the evidence: headings, blank lines and a command's output cost nothing beyond their characters.

Every URL is a markdown label, never bare text, and a task link is relative (`[/tasks/704](/tasks/704)`)
while a PR link is absolute. A branch name is plain text and never a link.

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
axis report it came from. The card does not exist on the board yet: hold the title, body and priority
in the session, and do not run `vk new` until the critic has answered — unchanged on `Confirm:`,
corrected on `Reject:`. Filing first and repairing the card afterwards leaves the board briefly
carrying the high card the pass did not mean to file, which is the failure the second read exists to
prevent. It is read-only and has no shell, so the text has to carry the evidence it is asked to
check; it answers in one line, `Confirm:` or `Reject: <reason>`, on three questions:
whether the finding is still in the tree it can read, whether the evidence the card cites says what
the card says, and whether the priority is the one §6 gives it.

A `Confirm:` files the card with `vk new` unchanged. A `Reject:` is the session's to act on before
filing — correct the body or the priority, or drop the card and say so in the report — and it buys no
second call: the corrected card is filed on the session's judgement, and the correction is not a
second read. One call per card at most: a `critic` that returns nothing or fails is recorded as
`not re-read` rather than retried. Cards at priority 2 and 1 are not re-read; severity is where a
wrong card costs a session, and one call per card at most is the ceiling this section sets.

The `critic` is not another axis reader: the axis reader still finds and proposes, and this lane only
verifies one proposal after the fact. It never sees the reader's report, so its answer is an
independent reading rather than an agreement with a summary.

## 8. Budget and profile

The profile picked from the count in §2 sets how much of the repository is read and how many cards
the pass may file; it never lowers the evidence bar in §4 or the board's own gates. These thresholds
pick it:

| Profile | When | Cards |
|---|---|---|
| `quick` | under 300 tracked files, or a re-run whose prior record is newer than the source | 4 |
| `standard` | 300 to 2,000 tracked files | 12 |
| `deep` | over 2,000 tracked files, or a repository where a mistake is expensive (infrastructure, credentials, a public site) | 12 |

The count is a floor, not a ceiling: stakes or the operator's request raise the profile, and the pass
says why it raised it. `quick` reads each axis to its strongest finding and stops. `standard` is the
workflow as written. `deep` reads every page, the full churn ranking and every declared linked
resource, and its report names the areas it still did not read.

Twelve cards is the ceiling for `standard` and `deep`; a `quick` pass stops at four. At the ceiling,
stop reading and file; a pass that spends its budget discovering and never files has produced
nothing. Whatever did not fit becomes one card, "Hardening pass <date> — remaining findings", at
native priority 1, listing them in one line each.

The ceiling is the pass total, not a share per axis. The readers propose at most five cards each; the
session files at most the profile's number across all five axes, and the "remaining findings" card
counts inside that total — when it is needed it is the last card, so a twelve-card pass is eleven
findings plus the roll-up.

The ceiling buys the reading the operator asked for, and board meta-work never takes it. The board
axis's cap is in §4: its overflow goes to the roll-up card even when the pass is far under the
ceiling, one line each, never cards of its own, and it counts inside the total like every other card.

If you have to stop before the ceiling, file what is in hand before stopping.

## 9. Report back

The report carries the posture list: one line per Scorecard check, each `present`, `gap` or
`not applicable` with its evidence or reason, and the card that covers every `gap`. The hardening
reader returns those lines as its `Posture:` block, and the report copies them unchanged. A check the
pass did not answer is a check it did not read.

Run `python3 ~/.opencode/skills/vikunja-board/audit.py --project <id>` again after filing, and
name every finding it prints in the report, filed, cited, or in the roll-up, with the card that
covers it: a count on its own leaves the finding nobody filed blind, which is how a column came to
refuse moves.

Before the report, write the pass's own record to the memory store: the date, the profile, the
repository, the card ids filed, the weight, and what was deliberately skipped, tagged `hardening-pass`
and the repository name. The next pass reads that record first, so a pass that leaves none is the
reason December re-files June.

The report's first line names the profile, and it carries counts per priority, the four weight numbers,
the card titles, each audit finding and its card, what you deliberately skipped and why, and the
existing cards you cited instead of duplicating. It also carries the second read: one line per card at
priority 5 or 3, `re-read — confirm`, `re-read — rejected, <what changed>` or `not re-read — <why>`,
and one line naming the cards at priority 2 or 1 that were not re-read because severity does not fund
it. A pass with three priority-5 cards therefore spends three extra calls and says so in three lines.

## 10. Continuous improvement

The pass does not end with the report. Its last step reads the pass itself: which step was skipped,
reordered or paid for twice, and what would have made this run cheaper or more correct? The answer is
part of the deliverable, not a note left in the session.

- Name the step and its cost in one line, with the evidence: the empty submodule that made 146 tests
  look broken, the card filed before its second read, the axis skill not loaded.
- File a card in the repository that owns the fix, under the same dedupe and priority rules as any
  other finding. A pass mechanic belongs to the board that carries this skill; a `vk` behaviour
  belongs to the `vikunja-board` board; a harness defect belongs to the board that already tracks the
  harness.
- Do not edit this skill in the same pass unless the operator asked for the change. A pass that fixes
  its own rule produces a diff nobody chose, which is the rule at the top of this page. When the
  operator does ask, make the edit on a branch, run the suite, and hand it over like any other change.
- Put the lesson in the memory record's trap line, so the next pass reads it before its first command.
