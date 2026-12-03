---
name: solution-first
description: |
  Fires when a session is about to recommend or build something for a need: a new tool, service,
  product, dependency, product dependency, service account, licence, alert route, exporter, a
  design of its own where software already exists for it, or a script, module or helper where the
  stack or a maintained library already does it. Also fires when a plan is being shaped,
  before the plan is written, and when a question starts "how should I do X" or "what should I use".
  Do NOT fire for a bug fix, a refactor, a configuration change, or a version bump inside what the
  stack already runs.
---

# Solution before build

A session reaches for its own memory and builds, when the trade has an answer someone else paid for.
Measured 2026-12-01, three probes without this skill: asked to alert on a filling disk, an agent
hand-wrote PromQL instead of using the rule set its cluster already runs; asked to track certificate
expiry, it wrote a Python collector from scratch; asked for notifications, it judged three products
on feel, with no licence, origin or maintenance check.

## The order

Soft: any line can be overruled by one below it. "Fits the stack" can veto everything above it. A
proprietary licence is the last resort whatever else is true. The section in `AGENTS.md` states the
order; what follows is what counts as evidence for each line.

| line | evidence |
|---|---|
| the business standard | the solution the trade settled on, and whether the stack already runs it |
| it exists | an upstream repository or package, found by search, not from memory |
| open source | the licence file itself: `LICENSE`, `COPYING`, the repo's sidebar |
| self-hostable | an install path with no vendor account, or a self-hosted edition |
| origin | the vendor entity and its owner; avoid China, the US, India and Russia |
| maintained | a release in the last year, issues answered, a changelog with a date |
| fits the stack | runs with the cluster, the board and `tools.json` as they are |

Check `https://github.com/vyrtualsynthese/handbook/blob/main/docs/sessions/solution-first.md` first: a need settled there is not searched again, and a new one
gets its row appended after. A row is added only once the operator accepts it.

## Look before you propose

The usual failure is not picking the wrong product, it is not looking. Name the standard for the need
before proposing anything. For alerting on k3s that is the mixin and rules the stack's Prometheus
expects, not an expression from memory. For certificate expiry it is a published exporter such as
`x509-certificate-exporter`, not a script around `ssl`. A bundle a helm chart already ships counts as
already run, and needs no new component.

When nothing exists, say you looked and name what for: "I checked X, Y and where Z would live" is the
sentence that makes the rest credible.

## Proprietary is last resort

Report the licence, with a link. Three things are not proprietary for this purpose: a hosted edition
of open code (the licence on the code is what counts), an open-core product with a usable free
edition (name the edition and what the paid one adds), and a commodity component already in the stack
such as a driver or an agent. Everything else is reported `proprietary — last resort`, and a session
that recommends one anyway says why nothing above it fit.

Origin is vendor ownership, not the address on a contact page: a French company owned by a US group
is a US vendor. Where it is hosted is a separate fact; say it apart when it matters.

## The report

Two or three lines wherever the recommendation lands:

```text
Certs: x509-certificate-exporter (MIT, github.com/enix/x509-certificate-exporter, French vendor) — scraped by the Prometheus already running; no collector of our own.
Alerts: kube-prometheus-stack already ships the node-exporter rules (Apache-2.0) — nothing new.
```

The candidates, the criterion that decided, the licence with a link, and nothing else. No file, no
card, no refusal. Where the search is thin — no maintainer, no release in two years — say that rather
than rank a guess.

## New code is a build too

The order covers code we would write ourselves, not only a tool or a service we would adopt: a
helper, a script, a module, a workflow, a parser. Before writing one, name what already does it — the
dependency the stack ships, the library that is one line in the manifest — and why it does not fit if
the answer is still to write our own. The report is the same two or three lines: the candidates, the
criterion, the licence with a link. A one-line helper needs the sentence, not the search; the point is
that the sentence exists before the code does.

## When it does not apply

A bug fix, a refactor, a configuration change, a version bump, or work inside something the stack
already runs: that decision was made when it was adopted. The brake is at the moment new code is
proposed, not at every edit: an ordinary refactor does not re-open the decision to run what the stack
already runs. In a plan, the reuse-versus-build call belongs in the design before the plan, per
`brainstorming`, not in the plan's first task.

