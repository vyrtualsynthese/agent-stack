---
name: documentation
description: |
  Use when a page or a runbook is created or rewritten: a new page under `docs/`, a README that grew
  past a quick start, a procedure nobody has run yet, a reference table, an explanation of why
  something is shaped this way. Also use when a page's subject has gone, or when a page reads well
  and tells the reader nothing.
---

# Documentation

A page is one answer to one question a reader arrives with. Nothing else about it matters as much:
the question picks the kind, the kind picks who may edit it, and the reader's goal picks the first
sentence.

## The rules are elsewhere

R1–R16, the four kinds and the banner live in
[the documentation rules](https://github.com/vyrtualsynthese/handbook/blob/main/docs/sessions/documentation-rules.md)
(source `vyrtualsynthese/handbook`, `docs/sessions/documentation-rules.md`; a project checkout does
not carry them). Read that page before the first line. This skill carries only what no rule does —
which kind, which depth, and how the sentences go. A page that restates a rule is the second home R1
forbids.

## 1. Pick the kind, on two axes

- **Axis A — what the reader came for.** To *act* (do a thing to this system), or to *know* (what
  exists, and why it is shaped this way).
- **Axis B — how long the answer lives.** It **changes with the work** (a page rewritten when the
  thing changes), or it is **fixed on a date** (what happened, what was decided, what was measured).

| | changes with the work | fixed on a date |
|---|---|---|
| **to act** | `how-to` | `record` |
| **to know** | `explanation` or `reference` | `record` |

A dated answer is a record whatever axis A says: a procedure that ran once, decided something and will
never run again is a record, not a how-to with a `pending` status.

The `explanation` / `reference` tiebreak: **could a script produce this page from the repository?** A
table of current fact — routes, charts, coverage, a lock file — is `reference`, and it is generated
where a generator exists (R5). What is left is reasoning about why the place is shaped this way:
`explanation`.

These are the trade's four modes, [Diátaxis](https://diataxis.fr/)'s, with `record` in place of its
`tutorial`: this estate writes no tutorials, because a reader never starts from nothing. Where this
skill is thin, Diátaxis is the reference, and its mode names map one-for-one onto ours.

Two more signals, both faster than the table when the page already exists: its banner already says
which kind (read it), and the kind's edit rule is the test of your intent — an `explanation` you mean
to keep re-dating is an explanation; one you mean to freeze is a record.

## 2. Then pick the depth

Kind first, depth second. Both sites read the same Markdown; the depth is the tier.

| the test | where the page goes |
|---|---|
| useless without the code in front of you | the project repository's `docs/` |
| still true if the code were rewritten | the `handbook`, as a card on its board and a pull request against `main` |
| the reasoning behind one change in one repository | that repository's `docs/superpowers/{specs,plans}`, never in a nav |

A handbook page summarises a project page and links down to it. A project page never needs to know
the handbook exists. A page that would need a code listing to make sense belongs in the project at any
depth.

Then, in the same commit: the nav entry (R14). A page that is not in `mkdocs.yml`'s nav is built and
linked from nothing.

The site is built on the homelab side: the docs-site builder reads each repository's `mkdocs.yml`
and renders it there. Do not install or run a local `mkdocs build` to validate a page: run the
repository's own docs check (`hack/check_docs.py` in `config`) and its tests. A local
`mkdocs-material` preview is optional, never the gate.

## 3. The voice: the reader's goal, then the machinery

The voice is not invented here. It is [Google's developer documentation style
guide](https://developers.google.com/style) — second person, active voice, present tense, condition
before instruction — which is the trade's public answer and the one every reader of this estate has
already met elsewhere. Two rules matter enough to restate, because they are the ones an agent breaks:

**The first sentence after the banner gives the reader what they came for.** Name the outcome — the
certificate the reader gets, the failure this prevents, the reason the place is shaped as it is — and
then how it works. A page that opens with the mechanism makes the reader hold it until the point
arrives, and a reader who never arrives leaves.

- **Second person for the reader, imperative for steps.** "You need a dump no older than 14 days",
  "Run the report", never "the operator should" or "it is recommended".
- **Active voice, with the actor named.** "Traefik reloads the Secret without a restart", not "the
  Secret is reloaded". The passive hides the thing that acts, and the thing that acts is what the
  reader is looking for.
- **A condition before the instruction it guards.** The precondition, the check, the `if` — one
  sentence earlier, in the same paragraph or the one above. An instruction followed by its condition
  is an instruction the reader has already run wrongly.
- **One gloss per domain term, the first time it appears** (R8) — in the same sentence, in plain
  words: "a lease (a lock with an expiry, so a dead session frees its card)".
- **One example, real, from this repository.** Two mediocre examples teach less than the path a reader
  can open.

A procedure has four movements, whatever its headings are called: **a check before** the first
step, **the steps**, **a proof** that it worked, and **a way back** for every step that cannot simply
be undone. A step that destroys data or access says what is lost, in plain words, before the reader
can run anything.

These are the headings a new runbook in a deployment repository uses. They are not what every existing one does,
and no existing page is renamed to match them:

```text
# Title: the imperative or the question, one line

> banner (R3: In one line / Use it when / Verified / Kind / Sources)

Destructive.  ← first line if a step destroys data or access; what is lost, in plain words
## Preconditions   ← what must be true, and how to check it
## Step N — verb the outcome
## Verify          ← the command and the output that means success
## Rollback        ← how to get back, for every step that cannot simply be undone
```

Measured in one repository: most of its runbooks carry no verify step, and the way back is named
differently in almost every one. Read the movements in the page beside yours, not its headings, and
copy a sentence from none of them. The destructive warning comes *before* the preconditions, because a
reader who cannot proceed must stop before reading how to check.

## 4. Before the first line

1. **Find the page that already owns the fact** (R1). If one does, edit that one: a second page states
   the fact by link. Two pages on one fact is the failure whichever of them is found first.
2. **Read one page of the same kind in the same repository** and follow its shape: its heading
   levels, its tables, its command blocks. Different repositories have different house shapes; the
   shape is local, the voice is not.
3. **Name the `Sources`.** The list is the files that would make the page wrong if they changed. R15
   dates the page through them, so a page without them is invisible to the staleness report — the one
   check that finds a page nobody re-read.

## 5. The checks, before the pull request

The scripts live in the repository (`hack/check-docs.sh`) and take the repository they sit in as root:
banner, references, nav, secrets, links, and the staleness report. Copy them, never share them.

**Stage the page first.** The banner check reads `git diff` against the base, so an untracked page
passes silently — measured 2026-12-01: `0 documentation problem(s)` on an untracked page, `5` once
`git add`-ed. A green run that never saw the page proves nothing.

The banner is R3's, five lines, and the check compares `Kind:` against exactly the four words in §1's
table: a page that says `Kind: runbook` fails it. Retired labels (`living page`, `snapshot`,
`living procedure`) fail it too, so a page you rewrite adopts its true kind in the same change.

## 6. When the subject is gone

A page whose service, chart, script or host no longer exists is **deleted**: the page, its nav entry
and its inbound links, in one change. It is not refreshed, and it is not converted into a record —
that would keep the reader's wrong answer and stamp a date on it.

The exception is a page that was already a record: what happened, and what was decided, stays true
after the thing is gone, and R10 never rewrites it (R10's own words: a correction is a new record).

Deleting a page is also what a page about something that was *never* built deserves. A page describing
an intention, a plan or a "should" reads exactly like a page describing the system, and nothing in the
banner tells the two apart.

## The failures this prevents

| the page you get without this | why it costs |
|---|---|
| a how-to that is really a record, with a `pending` status nobody will change | the reader waits for a procedure that will never be proved, or runs a guess |
| an explanation that opens with the mechanism | the reader has to finish it to learn whether it answers their question |
| a second page that restates a fact because the first was not found | two answers, and the wrong one is found first |
| a page describing a service that was deleted last month | it reads as true, and it is the only page on the subject |
