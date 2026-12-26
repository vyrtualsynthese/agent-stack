# Lenses

Read this when the scope is written and the Backlog is triaged: it holds the lens set, the reader's
brief and the dispatch rules.

- [Core lenses](#core-lenses)
- [The three lenses without a skill](#the-three-lenses-without-a-skill)
- [Per-lens detail](#per-lens-detail)
- [Domain lenses](#domain-lenses)
- [Selection](#selection)
- [The reader's brief](#the-readers-brief)
- [Dispatch](#dispatch)
- [The reader's shell](#the-readers-shell)
- [Second read](#second-read)

## Core lenses

Every pass reads all seven. A lens names the skill that owns it, or says it owns none and names its
evidence.

| lens | what it reads | the skill it loads |
|---|---|---|
| functional | does the thing it claims work: the declared checks run, the documented behaviour holds | none — runs the checks |
| architecture | entry points, configuration layering, module wiring | none — evidence below |
| dev | DRY, KISS and modularity, read in churn order; a measured optimisation | none — evidence below |
| documentation | every page under `docs/` against the `documentation` skill | `documentation` |
| security | exposure, auth gates, secrets, workflow permissions, unpinned actions | `security-audit`, and `references/posture.md` |
| observability | metrics, logs, dashboards, alert rules, what is watched and what is not | `observability-and-alerting`, or none — evidence below where the repository does not load it |
| maintenance | whether an adopted tool, dependency or service is unmaintained or replaceable by a better-maintained one | `solution-first` |

The board's own reading is the triage step, not a lens. It runs before these and it runs again as the
audit at the end.

## The three lenses without a skill

**Functional** runs every check the repository's `AGENTS.md` declares, and a failing check is a
finding whose evidence is the command and its output. Where the checks cannot be run — many commands,
no runner, a missing service — the lens records `Not read:` with the reason instead of inspecting the
suite by eye.

**Architecture** reads entry points, configuration layering and module wiring: where the program
starts, which file owns which setting, and whether two modules have to change together. Evidence is
the two paths, or the file and its second reason to change.

**Dev** ranks the product files by churn and reads them in that order. A small flaw in a file edited
weekly costs more than a large one nobody opens.

The product takes the formats the repository actually ships, chosen per repository and named in the
report: a code repository's product is its source files, while a skill library's product is its
Markdown skill bodies. Set the filter to those product paths and formats, keeping tests, docs and
dot-files out.

```bash
# A Markdown skill library: each skill's SKILL.md body under skills/.
product() {
  grep -E '^skills/[^/]*/SKILL\.md$'
}

# A code repository: source files, never prose or config.
# product() {
#   grep -Ev '(^|/)(tests?|docs)/|(^|/)test_' \
#     | grep -Ev '\.(md|json|ya?ml|txt|toml|lock|cfg|ini|patch|png|svg|jpg|jpeg|gif|ico|woff2?|ttf|pdf)$|(^|/)\.'
# }

git log --since=6-months --name-only --format= --diff-filter=d \
  | product | sort | uniq -c | sort -rn \
  | while read -r n f; do [ -f "$f" ] && echo "$n $f"; done | head -10
```

**Flat churn is degenerate.** When one commit touches nearly every product file — an import or copy
commit — every file scores one and the ranking is arbitrary. Exclude that commit with `--not
<commit>` and rank the remaining history; when no older history exists here, read churn from the
source repository the code came from and name it in the report. Never read a flat one-hit ranking as
churn order.

**Read CI durations before profiling.** An optimisation of CI or build time starts with the workflow
run durations, not a profiler: `GH_TOKEN="$GITHUB_PERSONAL_ACCESS_TOKEN" gh run list --limit 20`
names the slow runs and their times, and the slowest job's steps are read before the step budget goes
to a profile.

Then, where the repository has Python, run
`uvx ruff@0.14.5 check --select C901,PLR0915,ARG,SIM,ERA <the paths, most churn first>`. Where it
has none, skip it and record `Not read: uvx ruff — no Python in the tree`. The `ARG` hits in tests
are unused arguments on stubs, not findings. A measured optimisation carries the number, the thing
it is compared to, and where the comparison comes from.

## Per-lens detail

**Security** is the `security-audit` skill, Guidance mode — no output directory, no artifacts — over
the repository, its exposure surface and the linked resources; full audit mode only when the operator
asks. Its findings become cards here; the findings file is not the deliverable. The 18-line posture
list in `references/posture.md` comes first. A third-party skill the repository declares is the
pre-install scan `skillspector scan <dir> --no-llm`: it runs offline and a finding is a lead for the
reader, not a verdict. A skill the repository authors itself is not that scan's subject.

**Observability** loads `observability-and-alerting` where the repository has it — the instance
installs that skill only in the `homelab` project. Elsewhere the lens owns none: read the
repository's metrics, logs, dashboards and alert rules directly, name the evidence, and record
`Not read:` for any part it could not see.

**Documentation** reads every page under `docs/` the way the skill reads them, read-only, and gives
four finding types: the wrong kind (the banner's `Kind:` does not match the reader's question), the
wrong voice (an explanation written as numbered steps), the unsafe runbook (a destructive procedure
with no way back beside it), and the dead subject (the thing the page describes is gone — a delete
card, never a refresh). A page in no nav entry is a finding of its own. `docs/superpowers/` is a
record directory: count the designs and plans no file outside it names, and file one card to retire
the uncited ones. In a repository that carries `hack/check_docs_staleness.py`, run it and file one
card per pair it prints; priority 1, or 3 for a page about a restore, a rollback or a credential
rotation.

**Maintenance** starts from the tools, dependencies and services the repository adopts, its
manifests and infrastructure config, and asks whether any is unmaintained or whether a maintained
standard already does the job instead. It does not ask whether code the repository maintains itself
should be rewritten around a library: code written inside the repository is not an adoption
decision. `solution-first` sets the evidence: the candidate with its link, the licence, a release in
the last year, the features adoption would lose, and the criterion that decided. A candidate refused
is reported in one line. The card is titled "Replace `<unmaintained>` with `<maintained standard>`".

Check `https://github.com/vyrtualsynthese/handbook/blob/main/docs/sessions/solution-first.md` first: a
need settled there is not searched again. A bug, a refactor, a configuration change or a version bump
inside what the stack already runs is not this lens's question.

## Domain lenses

| lens | the skill it loads | reads |
|---|---|---|
| channel | `channel-manager` | growth, publishing cadence, titles and thumbnails, what the channel says about itself |
| site | `site-design`, `modern-web-guidance` | the public pages, their tokens, their contrast and keyboard focus |
| chart | `chart-rebuild` | a hand-maintained Helm chart against what the cluster runs |
| remote | `github-remote` | branch protection, workflow permissions, open pull requests, release hygiene |

A repository declares its domain lenses in its `AGENTS.md`, on one line: `Lenses: channel, site`.
Where no line is declared, infer the domain from the tree and the declared resources, use the nearest
row of the table, and say the inference in the report. A domain the table does not carry — an
infrastructure layout, a media library, a shop — is read against the repository's own conventions page
where it has one, and that page is named as the lens's skill.

## Selection

| profile | lenses |
|---|---|
| `quick` | core, plus one domain |
| `standard` | core, plus up to two domain |
| `deep` | core, plus every declared domain |

## The reader's brief

Each reader receives: the lens and what it reads, the profile, the repository and its path, the
resolved board project id, the domain line if the repository declares one, the prior record's card
titles and weight, and the titles of the cards this pass has already filed. It returns one block and
nothing else; the `axis-reader` contract tells it to reserve the last steps of its step budget for
the block, and a deep profile's wider reading never overrides that rule.

```text
Lens: <name>
Findings:
- <one line> — evidence: <file:line, or the command and its output>
Not read: <what was skipped and why; "none — <reason>" only when the lens was read whole>
Cards:
- <imperative title> — priority <n> — <one-line evidence>
Posture: (the security lens only)
- <Scorecard check>: <present|gap|not applicable> — <evidence or reason>
```

`Not read:` is mandatory: a reader that read the lens whole says `none` and why. `Cards: none` is a
complete answer. A candidate that overlaps a card this pass has already filed names that card's title
in its evidence line, so the session can fold it into the existing card instead of filing a second
one. `Posture:` is the security lens's
alone, because the 18 checks are its own reading; a security block without it is a lens that did not
answer, and the report says so rather than inheriting yesterday's lines.

## Dispatch

- Dispatch one reader as a probe first; once it answers, the rest of the profile's lens set goes out
  in one batch, each brief carrying the cards this pass has already filed so a reader can mark an
  overlap instead of restating it.
- A block with no `Not read:` line, or nothing at all, is dispatched once more; a second bad block
  makes that lens `not read` in the report, with the reason, and the other lenses still file.
- When the probe comes back cancelled or fails to start, dispatch is unavailable rather than a reader
  with a bad block: do not retry the batch. Run the remaining lenses in this session, as one context,
  loading the skill each lens names before reading that lens, and say so in the report.

## The reader's shell

`axis-reader` keeps `shell` because every lens runs commands: `git` for the churn and the history,
`uvx ruff` where the repository has Python, `audit.py` for the board, `check_docs_staleness.py` for
the pages. The lane is read-only by its brief and by the tools denied around it — `edit`, `subagent`,
the board, the harness and the cluster MCP servers — not by its command line. A tool shell runs with
the session's authority. That is accepted rather than fenced, and
[the handbook's decision](https://github.com/vyrtualsynthese/handbook/blob/main/docs/decisions/2026-12-01-agent-shells-are-admin.md)
says so. The reader writes nothing because the brief says so and the session files every card: a
proposal that arrives as a filed card is a failed reading.

## Second read

A card at priority 5 or 3 is read a second time before it is filed, by a `critic` that has not seen
the lens report. The session writes the card's title, body and priority, dispatches the critic with
that text and the repository path, and waits: `Confirm:` files it unchanged, `Reject: <reason>` is
corrected or dropped. One call per card at most; a failed call is recorded `not re-read`. Priority 2
and 1 are not re-read.
