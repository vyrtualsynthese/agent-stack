---
name: observability-and-alerting
description: Use when building or fixing Grafana dashboards, Prometheus or Loki queries, alert rules, notification routing or SLO alerts — designing a view for a screen or wall display, choosing thresholds, making an alert actionable, or working out why a panel is empty, misleading, noisy or unreadable.
---

# Observability and Alerting

A dashboard is read at a glance; an alert is read half asleep and interrupts someone. Both are
judged by the decision they support, not by the amount of data they show.

This skill is scoped to the homelab repository. The cluster's own facts — exporter quirks, the
thresholds in use, the static scrape of the edge Pis, where dashboards and rules live — are in
`docs/observability-conventions.md`. Read that alongside this file when the work is in the homelab
repository.

## Decide the view before the first panel

Write down the question, the reader, and the dashboard's job. If a panel does not answer that
question, delete it.

| Kind | Job | First screen |
|---|---|---|
| At-a-glance / wall | "Is it healthy, and what is broken?" | 6–9 panels, at most 5 graphs, 3 per row |
| Triage | "Narrow it to the failing component" | one row per layer of the hierarchy, drill-down links, 12–15 panels allowed |
| Report | "What changed over weeks?" | trends and tables, long range, never the on-call screen |

One dashboard, one kind. A wall screen links to its triage view; it does not grow a cause section
below the fold, because the reader then has two dashboards in one and the panel budget no longer
means anything.

Pick the signals with a known method, not by what the exporter happens to publish:

- **RED for a service people call** — Rate, Errors, Duration. This is where you alert, because
  it reports what the user feels.
- **USE for a machine** — Utilization, Saturation, Errors. This is where you diagnose, because it
  explains the cause.
- **Four golden signals** when only four fit: latency, traffic, errors, saturation.

A cause (CPU, memory, disk) explains a symptom (playback fails, a queue stops moving); it does not
replace one. Name the dashboard for what it covers ("Media stack — health"), tag its owner, prefix
experiments `TEST:` and delete them when done.

## Make it readable

| Rule | Why |
|---|---|
| Overview first, detail below, one idea per named row | the eye reads the first screen and stops |
| Panel title is the question ("Disk used"), not the metric name | the metric name answers "which query?" |
| Every panel carries a unit; thresholds only where a human acts | a bare number is not a measurement |
| Legend at the bottom or in a table, never a right-side legend | it eats a third of the plot |
| Colour encodes threshold or state only, never decoration | the plot keeps its meaning when split |
| Normalise where units differ (CPU as %, not cores) | cores differ per host; 100 % does not |
| Stack or dual-axis only with a stated reason | stacked tops are totals, not the series value |
| Past about 6 entities, use a table, never a grid of cells | 40 containers are unreadable at distance |
| Link every alert and every overview to the next view down | browsing is the slow path |

**Visualisation fit:** stat for the value now; gauge or bar gauge only for "how close to a limit";
bar for comparing categories; timeseries for a trend; table for exact rows; heatmap for a
distribution over time; state timeline for up/down history. A pie is for parts of a whole at one
instant, never for a trend, and never past a handful of slices. A gauge is not a trend either — if
the value moves, show the series and put the current value in a stat beside it.

**Sizes that hold up at 1080p** — 24-column grid:

| Panel | Size | Notes |
|---|---|---|
| KPI stat | `w=4 h=5` | value size 40–46, one number, unit in the panel |
| Timeseries | `w=8 h=8` | legend at the bottom, two series per host at most, at most 5 lines per graph |
| Table | `w=12 h=8` | only the columns a person reads |
| Log panel | `w=24 h=18+` | full width, no metadata envelope |

**Context and motion:** default 6–24 h on a wall view and 1–6 h on triage; refresh at the data's
cadence (60 s scrape → 1 min, a 5 min job → 5 min), never faster. Put the dashboard's purpose, owner
and links in a text panel, and put the query's meaning in the panel description. Use template
variables for host, namespace or service instead of copying a dashboard per entity. No flashing, no
animation for its own sake.

**Accessibility is not optional:** never encode state in red-versus-green alone — pair colour with
text, an icon or a shape, because roughly one man in twelve cannot separate the pair; keep body text
above 4.5:1 contrast; do not hide the only copy of a value behind hover. Check the screen at phone
width as well as 1080p.

## Read the data before you chart it

1. List the metric families and labels the exporter actually publishes. Do not assume a prefix, and
   do not trust a name because it looks canonical.
2. Check the cardinality before you chart: `count by (__name__) ({__name__=~"prefix_.*"})`, then
   `count by (label) (...)`. A family with thousands of series costs memory on every query; top-N
   it, aggregate it, or drop it at the scrape.
3. Sanity-check one value against physical reality before wiring it into a panel. A spinning disk at
   132 °C, a four-year-old drive with 0 hours, a temperature of 0 — these are signs you picked the
   wrong series or the wrong unit field, not signs of a sick machine.
4. Know whether the series is a **counter** (only ever rises; chart `rate`/`increase`) or a **gauge**
   (goes up and down; chart the value). A name ending in `_total` is a counter; treat every other
   series as a gauge until the exporter proves otherwise, and never put `rate()` on a gauge — a
   queue depth or session count is a level, not a flow. Exports often publish the vendor's
   normalised score (0–100 health) and the raw measurement under separate names: chart the one that
   answers the question, and tell them apart by comparing two devices.
5. A missing attribute must render **blank**, never `0`. Never append `or vector(0)` to a
   measurement; only a counter may default to zero, where zero is true.

## Query it correctly

- A rate needs at least two samples, so the window must span several scrapes: **at least 4× the
  scrape interval** (a 60 s scrape → `[5m]` or more). In Grafana use `$__rate_interval` so the
  window follows the time range instead of breaking when someone zooms in.
- Do not use `irate` in a panel or a rule; it follows the last two samples and makes a noisy line.
  It is a debugging tool, not a view.
- Latency is a distribution: chart `histogram_quantile(0.95, sum by (le) (rate(..._bucket[5m])))`
  and its p99, not an average. Never average pre-computed percentiles across instances — average
  the buckets, then take the quantile.
- For "which ones?", use `topk(5, ...)` or a table sorted by value, not 200 lines.
- When a panel and an alert read the same expensive expression, or a query scans more than roughly
  a hundred thousand series, put it in a recording rule and read the recorded series in both. Two
  copies of a formula drift apart.
- `increase()` on a counter is the count over the window; `rate()` is per second. Label the panel
  with the one you mean.

## Logs in Loki

- Labels are the index. Keep them static and bounded: cluster, namespace, application, container,
  host, environment. Never a request id, trace id, user id, file path or other unbounded value —
  each combination is a separate stream and an index entry. Loki's own guidance is to stay well
  under 100 000 active streams per tenant, and fewer when the volume is smaller.
- Do not promote a field to a label just because you filter on it. Filter the line instead:
  `{app="plex"} |= "level=error"` is as fast as a `level` label for most applications and does not
  split the stream five ways. If a high-cardinality field must travel with the line, use structured
  metadata, not a label: `| trace_id="…"` keeps it on the line without indexing it.
- Filter before you parse, and use a literal (`|=`) before a regex (`|~`). Then parse (`| logfmt`,
  `| json`) only when you need fields.
- Log-based alerts are metric queries: `sum by (app) (count_over_time({namespace="media"} |~ "(?i)fatal|panic" [5m]))`.
  Alert on a rate sustained over a window (at least 5m, several flush intervals), never on one line,
  and only when you have a baseline — otherwise the log panel is enough.
- A log panel answers "what happened?" — full width, short range, `detected_level` or the
  application's own level field, no Fluent Bit envelope.

## Alerts: one condition, one message, one action

An alert is a page, a ticket or nothing. Put each rule in a lane and keep the lanes small:

| Lane | Use for | Behaviour |
|---|---|---|
| Page | user-facing failure now | interrupts, needs an owner and an action |
| Ticket / chat | degraded, capacity, a slow leak | read in hours, not at 03:00 |
| Dashboard only | informational, no action | not an alert at all |

**The quality bar — an alert earns its place only if all four are true:** it is **actionable** (there
is something to do), **novel** (nobody already knows), **needs a human** (it cannot be automated),
and **owned** (a named person or team). If any one fails, it belongs on a dashboard, not in a pager.
Review alerts against this bar and delete the ones that never lead to action: an unactioned rule is
technical debt that costs sleep.

**Symptom first.** Page on what the user feels: playback failing, requests erroring, a queue not
moving. Alert on saturation or a dead exporter lower down as a warning, not a page. If a lower
component is slow but the user is fine, do not page.

**Expression shape.** Filter in PromQL so the series exists only when the condition is true
(`up == 0`, `> 85`, `== 1`), then the rule threshold is "above 0". The payload should let a person
act without opening Grafana: host, service or device, the value, and a link to the dashboard and the
runbook (a URL, not the dashboard's title).

**`for` durations** — long enough that a backup, an image pull or a transcode does not page you:

| Condition | for |
|---|---|
| Host down | 5m |
| Service/exporter down | 5m |
| CPU or memory sustained | 15m |
| Disk or volume filling | 30m |
| Temperature | 10m |
| Predicted failure (wear, sectors) | 10m |
| Batch job missed | at least 2 full runs |

**Stop the flap, not just the spike.** Smooth a noisy gauge with `avg_over_time` or
`quantile_over_time` inside the expression, and hold the alert briefly on recovery with
`keep_firing_for` (or a recovery threshold) so a value hovering on the line does not notify twice a
minute. Every paging rule names its recovery behaviour; one with neither is untested for flapping.

**De-duplicate at the query, not at the phone.** One filesystem alert per mountpoint turns one full
disk into a dozen messages. Reduce with `max by (instance, mountpoint)`, exclude pseudo filesystems
(`tmpfs`, `overlay`, `squashfs`) and mounts you do not own, and write one multi-dimensional rule per
symptom rather than one rule per host, container or endpoint.

**Decide what happens when the data dies.** This is the failure everyone forgets:

- `noDataState: OK` when the expression is built to return no series while healthy.
- `execErrState: Alerting` only on the rule that watches the monitoring stack; `OK` elsewhere —
  otherwise a Prometheus restart fires every rule at once.
- Have one rule for the monitoring stack, so "blind" is itself an alert.
- Add an always-firing **watchdog** rule (`vector(1)`) routed to a dead-man's switch outside the
  stack (a heartbeat service, a second host). Without it, "no alerts" cannot be distinguished from
  "no evaluation". Test that the heartbeat stops when evaluation stops.

**Notification policy, not rule count, is what makes it spammy:**

- group by `alertname` and service (or instance), `group_wait 30s`, `group_interval 5m`,
  `repeat_interval 4h`.
- where the stack supports inhibition (Alertmanager), inhibit the downstream symptoms while the
  cause fires; where it does not (Grafana Alerting), use a scoped silence or exclude the dependent
  rule — do not let one dead node produce ten pages.
- a silence suppresses notifications; it does not change the alert state. A firing-but-suppressed
  alert is the expected result, not a bug.
- silencing a known-broken app for a fixed period is better than weakening the rule for everything.

**Graduate to an SLO when a symptom page keeps firing.** An SLO is the reliability target a user
feels (for example 99.9 % of requests good over 30 days); the **error budget** is the failure it
allows, and the **burn rate** is how fast that budget is being spent. Alert on burn rate with two
windows — a fast pair (1 h and 5 min) for a page and a slow pair (6 h and 30 min) for a ticket —
rather than on a static threshold, so a short outage pages and a slow leak does not. Keep the
static rules for infrastructure and capacity; use burn rate for user-facing services.

**Capacity is a prediction, not a threshold.** Alert when the disk will fill within a day or a week
(`predict_linear(node_filesystem_avail_bytes[6h], 24*3600) < 0`), not only when it is already 85 %
full. Batch jobs page when they have not succeeded for two runs, not on the first failure.

**Thresholds worth starting from:** CPU 90 %, memory 90 % (use `MemAvailable`, not `MemFree`), disk
85 %, host temperature 80 °C, drive temperature 55 °C. Adjust with evidence, then leave them alone.

## Verify before it ships

Untested panels lie and untested rules stay silent.

- Execute every panel query through the datasource API before saving. A query that errors or returns
  nothing is a panel that lies. Then check one value against reality (`df -h`, `smartctl -a`, the app's
  own UI).
- Exercise the edge cases, not just the happy one: a missing attribute must show blank, not 0; a
  variable with no match must not blank the dashboard silently; zooming the time range must keep the
  rate window valid; an erroring datasource must not look like a healthy zero.
- Open each rule and confirm it goes pending → firing with the host, device and value you expect,
  then let it resolve and confirm it does not immediately re-fire. Confirm the message arrives in
  the real receiver, names the action, and links to the dashboard and runbook. Fire two related
  rules and confirm grouping; stop the monitoring stack once and confirm only the meta rule alerts.
- Run the visual pass: 1080p and phone width, first screen read standing back, contrast and
  colour-independence checked, nothing clipped behind a scroll. A screenshot is the evidence.
- After a week, count what fired. A rule that never acted is deleted or demoted; a dashboard nobody
  opened is deleted. A page with a rote response is a candidate for automation, not a rule.

## Red flags

| Thought | Reality |
|---|---|
| "The panel looks right" | You looked at a render, not at the data. Run the query. |
| "More panels = more observability" | A viewer reads ~8 things; the rest is decoration. |
| "The dashboard has every metric" | Then it answers no question. |
| "One alert per mountpoint is more precise" | It is twelve messages for one disk. |
| "Alert on CPU, it is easy" | That is a cause. The user feels the symptom. |
| "I'll add the `for` later" | The first spike pages you tonight. |
| "Red and green are clear" | Not to one man in twelve; add text or a shape. |
| "noDataState is a detail" | It decides whether a dead Prometheus pages you or hides. |
| "No alerts means healthy" | Only if a watchdog proves evaluation is alive. |
| "The label is useful for search" | An unbounded label costs streams and index. |
| "Units are obvious" | They are obvious to you and invisible to the viewer. |
| "It fires, so the rule works" | Firing once with the right labels and a readable message is the test. |

## Quick reference

| Task | Start here |
|---|---|
| Empty panel | Is the series present at all? `count(metric)` first, then filter |
| Wrong-looking value | Check for a normalized vs raw pair; compare two devices |
| Noisy alert | Smooth the expression, add `for`, reduce labels, then group — in that order |
| Alert fired but no Discord | Check the silence, then the notification policy route |
| Alert silent while everything is down | The rule watches the thing that died; add the meta rule and a watchdog |
| Dashboard unreadable on a TV | Cut to 9 panels, 3 per row, double the stat value size |
| Dashboard unreadable at a desk | Split wall view from triage; link them |
| Slow dashboard | Check series cardinality, then move the shared expression to a recording rule |
| Log search too slow | Filter the line before parsing; check the label cardinality with the series API |

## Standards behind these rules

Grafana, *Dashboard best practices* and *Alerting best practices*; Grafana Learning Hub, *Dashboard
design principles*; Prometheus, *Alerting* and *Consoles and dashboards*; Grafana Loki, *Label best
practices*; Google SRE Book ch. 6 (*Monitoring Distributed Systems*) and ch. 10 (*Practical
Alerting*); Google SRE Workbook ch. 5 (*Alerting on SLOs*).
