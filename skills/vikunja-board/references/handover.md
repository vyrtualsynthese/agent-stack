# Handing over a card

**Handing over.** Write the comment body in the session's own worktree — under
`.superpowers/sdd/<plan>/` when a plan owns the work — and never a host-wide path such as
`/tmp/opencode`, which every session on the host shares and another session can overwrite between
writing and posting. Put the four facts in `handover.md` in that directory, wrap it as JSON and post
it with `jq -Rs '{comment: .}' handover.md | vjk POST '/tasks/{id}/comments?format=markdown' --data -`
(the card and PR links are Markdown). If the comment lands on the wrong card, remove it with
`vjk DELETE '/tasks/{id}/comments/{comment}'`, which answers 204 with an empty body. Then move the
card to `Validation`, and set `percent_done` to 1.0 with
`vjk PATCH '/tasks/{id}' --data '{"percent_done": 1.0}'`:

```text
## Summary
Two to four sentences of prose, in plain words: what was asked, what changed and why.
A reader who never opens the diff can judge the change from this paragraph alone.

## What changed
- <the files or behaviour that changed; decisions and traps named>

Verification: <the command you ran and what it printed>

PR: [#123](https://github.com/vyrtualsynthese/config/pull/123)
Cards: [/tasks/704](/tasks/704)
Memory: the hook-surface probe and what it settled
Improvements: <what stood out> — <the improvement you offer>
```

The comment opens with the human-readable part — a Summary paragraph, what changed, and the
Verification line — and ends with the machine facts (`PR:`, `Cards:`, `Memory:`, plus `Security:`,
`Observability:` and `Improvements:` when the change needs them). Tools check shape and presence,
not readability: the audit's `handover-summary` check asks for a Summary prose paragraph of at least
120 characters (wrapped lines count joined; bullets, links alone and code blocks do not). The shared
shape is documented in the handbook:
https://docs.kub.internal/handbook/sessions/handing-over/.

A `Memory:` line names the session's summary, and a `Verification` line names what proved the
change — the command and its result. The specimen puts all four gated facts in the comment, so
following it satisfies the gate and the audit at once. The instance's gate refuses the move into
`Validation` when any of the four is missing or when the audit has a finding on that card, so write
them before the move rather than after it. One `PR:` line per pull request and `PR: none` when there
is none; one `Cards:` line per related card and `Cards: none` when there is none. An absolute card
link and a relative PR link are both defects: the card link is relative, the PR link is absolute.
The block above is what a session copies; the `Improvements:` line belongs in the same comment, and
`Security:` or `Observability:` is added when the change needs one.

A change that had a security pass adds one further line, under those, in one of three shapes:

```text
Security: no boundary touched
Security: 2 findings — medium, low — [/tasks/704](/tasks/704), [/tasks/705](/tasks/705)
Security: 1 finding — high — [/tasks/706](/tasks/706)
Security: not run — the budget could not fund the calls
```

`no boundary touched` for a clean read; `<n> finding` or `<n> findings`, the severities, then the cards
filed for them, for a pass whose candidates were confirmed; and `not run — <reason>` for one that was
refused or skipped — a budget too small to fund the calls, no sandbox for a check that needed one, or
an operator's decision. A clean pass and a pass that never ran are different answers, so silence is
not one of the shapes, and neither is writing the line on a card that had no pass at all. The line is
optional convention: `audit.py` is not changed and does not require it.

Every handover also carries one `Observability:` line, because a change that adds nothing to watch is
an answer too. A change that adds a metric, an exporter or an alert runs the repository's
observability pass first, where the repository has one; the session runs it, not a subagent, and it
is the repository's own observability skill beside its conventions document.
The line has three shapes:

```text
Observability: panel "Node · disk", rule "Disk filling"
Observability: none — the change adds no metric, exporter or alert
Observability: not run — the change landed without cluster access
```

The first names the view and the rule that read the data the change adds, one or both as the change
added them; `none — <reason>` is the honest nothing-to-do, for a pass that ran and found nothing new
to watch — or for a repository with no pass at all; and `not run — <reason>` is for a pass that was
skipped. Like the `Security:` line, it is convention only: `audit.py` and the board gate do not
require it.

Every handover also carries one `Improvements:` line in the same comment as the `PR:` and `Cards:`
links, so the operator reads the result and the reflection together. It pairs the session's observation —
where the card spent steps or tokens, or what made it hard, wrong or slow — with one concrete
solution or improvement the session offers for the next run. It has two shapes:

```text
Improvements: two fix rounds on the parser — add a quoted-key regression test to the plan's first step
Improvements: none — no step stood out, no improvement to offer
```

The left of the dash states what stood out, in the session's short estimate; the right states the
offer: the rule, script, skill, agent or tool to change and how, or the way the operator could
phrase the prompt next time. The session also files that offer as a `task` card in the project that
owns it, even another project's board, and updates an existing matching card there instead of
filing a second: `Backlog` when the work is clear, `Idea` when it still needs refinement. `none —`
stays the honest answer when nothing stood out, and the session invents no offer to fill the space.
Like the `Security:` and `Observability:` lines, it is convention only: `audit.py` and the board
gate do not require it.
