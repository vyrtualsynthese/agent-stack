# Neutral skills Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make every skill shipped in this public stack neutral about the private repositories that load it, by moving each project's own values out of the skill and into a pointer at the project's document.

**Architecture:** Copy-only change. Each project-scoped skill keeps its craft, loses the repository name and the project's values, and reads those values from a document the project's own `AGENTS.md` names. The catalogue in `docs/skills/index.md` is re-copied from each `SKILL.md` description. No behaviour, no file path and no frontmatter `name` changes.

**Tech Stack:** Markdown, `git`, `rg`. No code.

**Spec:** `docs/superpowers/specs/2026-12-13-neutral-skills-design.md`

## Global Constraints

- No repository name (`homelab`, `ashuvidz-creator`, `creator`), no link to a private repository, and no absolute path from the operator's machine, anywhere under `skills/` or in `docs/skills/index.md`.
- No project value restated: a loudness, an encoding, a resolution, a date of a decision, a board id, a script path that is not generic.
- Skill directory, `name:` in frontmatter, and the routing triggers in each `description` stay.
- A pointer names the document, not the repository: "the project's motion document, which its `AGENTS.md` names".
- English. No `!!!` admonitions. No line over 100 characters in prose (tables and code blocks excepted).

## Review Focus

- **A pointer that lands nowhere.** The skill says "the project's motion document"; the project it loads in must have one, named by its `AGENTS.md`. Checked against `~/projets/scripts/creator` and `~/projets/homelab` in Task 6.
- **A description that stops routing.** The first words of each description are what the harness matches; the symptom ("an app stuck Pending on a claim its chart never creates") stays.
- **A value left behind.** `-20 LUFS`, `2560×1440`, `60 s`, `9 stings`, `2 500 characters` and the like must not survive in a skill that no longer owns them.
- **Catalogue drift.** A row in `docs/skills/index.md` that no longer equals its `SKILL.md` description.
- **A name in a file this plan did not list** — `README.md`, `adapters/`, `agents/`, `commands/`.

---

### Task 1: `audio-director` — the studio's values leave

**Files:**
- Modify: `skills/audio-director/SKILL.md`

**Interfaces:**
- Consumes: nothing.
- Produces: nothing other tasks load.

- [ ] **Step 1: Replace the alert-widget line (lines 17-18)**

Old: `For the creator repository's alert widget, read `docs/alert-widget-framework.md` first. The alert is one synthesised 0.91 s motif at -6 dBFS. There is no sample hunt and no second sound.`

New:

```markdown
For the project's alert widget, read the framework document its `AGENTS.md` names. The widget owns
its own sound: one motif, one length, one spec. Do not invent a second sound and do not open a sample
hunt beside it.
```

- [ ] **Step 2: Replace the "Read first" list (lines 20-34)**

New:

```markdown
## Read first

1. The project's context document — the hours the work must fit, refreshed if its snapshot date is
   older than a month. Its `AGENTS.md` names the path.
2. The project's audio brief: the beds in use, their loudness targets, the loop method, and any
   standing decision such as "music does not play over gameplay".
3. The project's audio pipelines. Reuse them before building a second stack. They may sit on a
   feature branch rather than `develop`, so check `git worktree list` before concluding a file is
   missing.
4. The live OBS chain before editing it. The scene collection and the audio profile are files under
   the instance's OBS config directory — `%APPDATA%\obs-studio` on Windows, the same folder under the
   mounted Windows home when read from a WSL host. Do not trust a number in a document over the
   running configuration.
```

- [ ] **Step 3: Generalise the worked example (lines 52-59)**

First line becomes `Worked example, for "which music for a chill gaming stream":`. Point 1 becomes
`Rights: the game's own score is publisher-covered while playing that game; any other game's
soundtrack over it is not cleared.` Leave points 2-5.

- [ ] **Step 4: Replace "The channel's standing decisions" (lines 104-118) with its portable shape**

New heading and body:

```markdown
## The project's standing decisions

Read them from the project's audio document before advising; they win over the defaults below, and
it is where their dates and reasons live. What matters here is the shape they take, so an agent
recognises one:

- **No added music over gameplay** where the game's own audio carries the scene. A bed there is a
  scope change, and it must be owned or generated, never a game soundtrack.
- **No vocals and no hummable melody in a long bed.** A tune that repeats for twenty minutes is why
  someone mutes the tab.
- **The beds are one family**, at stated loudness targets, measured rather than guessed.
- **Alerts are one motif in one key**, synthesised or cleared, never a borrowed game sound.
- **The edit stays manual** where the project decided against automating it.
- **The budget is a number of hours a week.** Price audio work in hours, and prefer reuse over new
  production.
```

- [ ] **Step 5: Generalise the mix table's reference (line 128)**

`the channel's three beds already sit here` becomes `the project's own beds already sit here`.

- [ ] **Step 6: Generalise the microphone chain's rig (lines 140-144)**

Step 1 becomes `**Source first.** Distance 5 to 10 cm, speak across the grille, check the
microphone's own switches (on an SM7B: bass rolloff up for flat, presence boost off until needed),
check the cable and the input.` Step 2's second sentence becomes `A low-output dynamic on a compact
interface has little headroom: if the preamp is maxed and speech still peaks below -18 dBFS, an
inline preamp adds clean gain.` Keep the rest of Step 2.

- [ ] **Step 7: Generalise the pipeline paragraph (lines 181-186)**

Replace the sentence naming the scripts with: `Use the pipeline that exists. The accepted model is
Stable Audio 3 Medium in ComfyUI, under the Stability AI Community Licence (free below 1M USD annual
revenue, outputs owned), driven by the project's bed script on top of its cue module, which owns the
render, the loop fold and the loudness measurement. ACE-Step 1.5 (Apache-2.0) is the fallback. Do not
invent a second stack, and do not hand-write a ComfyUI graph when the script already builds one.`

- [ ] **Step 8: Two "the channel" references in the mistakes table (lines 226-227)**

`The channel banned borrowed sounds; synthesise the motif` and `The channel decided the game audio
carries the scene` become `The project banned borrowed sounds; synthesise the motif` and `The project
decided the game audio carries the scene`.

- [ ] **Step 9: Check the file and commit**

```bash
rg -n -i 'homelab|ashuvidz|creator repo|creator repository|guild wars|SM7B is|iD14 provides|audio_identity|0\.91' skills/audio-director/SKILL.md
git add skills/audio-director/SKILL.md
git commit -m "📝 docs(skills): make audio-director neutral about the studio that loads it"
```

Expected: `rg` prints nothing.

---

### Task 2: `designer` — the house overrides go, the brand document stays

**Files:**
- Modify: `skills/designer/SKILL.md`

**Interfaces:**
- Consumes: nothing.
- Produces: nothing other tasks load.

- [ ] **Step 1: Replace the alert-widget line (lines 12-13)**

New:

```markdown
For the project's alert widget, read the framework document its `AGENTS.md` names first. One card,
the brand tokens, the type set in code, and a still at the delivery size to check.
```

- [ ] **Step 2: Generalise the grounding path (line 34)**

`analytics/context.md` becomes `the project's own context document`.

- [ ] **Step 3: Delete the house overrides section (lines 108-116)**

Remove the `### House overrides (AshuVidz)` heading and its three bullets and its closing line. The
paragraph at "A project's own brand or visual-identity rules win over the defaults in this file"
already carries the rule, so add nothing in its place.

- [ ] **Step 4: Check the file and commit**

```bash
rg -n -i 'ashuvidz|creator repo|creator repository|house overrides|analytics/context' skills/designer/SKILL.md
git add skills/designer/SKILL.md
git commit -m "📝 docs(skills): drop the house overrides from designer, keep the brand pointer"
```

Expected: `rg` prints nothing.

---

### Task 3: `motion-director` — the dated refusal and the encoding values leave

**Files:**
- Modify: `skills/motion-director/SKILL.md`

**Interfaces:**
- Consumes: nothing.
- Produces: nothing other tasks load.

- [ ] **Step 1: Replace the alert-widget line (lines 18-19)**

New:

```markdown
For the project's alert widget, read the framework document its `AGENTS.md` names first. The widget
owns its motion; this skill supplies only the ceiling in Accessibility below. No loop and no stinger
in a widget.
```

- [ ] **Step 2: Point the overview and the read-first list at the project's document (lines 15-33)**

`Read `brand/motion.md` before you specify anything.` becomes `Read the project's motion document
before you specify anything.` In the read-first list, item 1 becomes:

```markdown
1. The project's motion document: the values this skill must not invent — what moves and its period,
   the encoding, the refusals, where motion must not go, reduced motion. Its `AGENTS.md` names the
   path. Read it per job and quote the section the value came from.
```

Item 2 and 3 become the project's own renderers, keeping their file names: `the start poster loop,
the first working example` and `the LIVE backdrop loop, the second working example`. The closing
line becomes `Reuse those renderers before writing a third.`

- [ ] **Step 3: Replace the refusal block (lines 64-68)**

New:

```markdown
**Refusal.** A stinger, intro or title slam request is answered with the project's decision, its
date, and the nearest allowed version, never with a spec. Where the project has refused them, that
refusal is recorded in its motion document and its history: read it before you answer, and do not
soften a refusal into "a small one".
```

- [ ] **Step 4: De-hardcode the timing table and the loop maths (lines 72-94)**

The sentence above the table becomes `Duration bands for craft defaults. Project values come from the
project's motion document.` The `A loop` row's band becomes `the project's loop length`. In loop
maths, the first bullet becomes `The loop length is the project's, from its motion document.` and
the second bullet stays as the rule that every period divides it.

- [ ] **Step 5: De-hardcode the encoding block (lines 103-107)**

Replace the sentence naming 2560×1440, 30 fps, H.264, `libx264`, `yuv420p`, MP4 and faststart with:
`Canvas, frame rate, codec, pixel format, container, quality and the file-size ceiling come from the
project's motion document. Read them there and quote the section. The craft that holds whatever the
values are:`. Keep the three bullets that follow.

- [ ] **Step 6: Three remaining project references (lines 88, 131, 140)**

- `the channel has no stinger to carry a hit` → `a project that refused stingers has nothing to carry a hit`
- `` `brand/motion.md` records the one known deviation from the ceiling, with its date. `` → `The project's motion document records any known deviation from the ceiling, with its date.`
- `the weekly hours recorded in `analytics/context.md`` → `the weekly hours recorded in the project's context document`

- [ ] **Step 7: Check the file and commit**

```bash
rg -n -i 'homelab|ashuvidz|creator repo|creator repository|brand/motion.md|2560|30 fps|libx264|yuv420p|6 November 2026' skills/motion-director/SKILL.md
git add skills/motion-director/SKILL.md
git commit -m "📝 docs(skills): make motion-director read the studio's numbers instead of quoting them"
```

Expected: `rg` prints nothing.

---

### Task 4: `chart-rebuild` and `observability-and-alerting` — the cluster's names leave

**Files:**
- Modify: `skills/chart-rebuild/SKILL.md`
- Modify: `skills/observability-and-alerting/SKILL.md`

**Interfaces:**
- Consumes: nothing.
- Produces: `chart-rebuild`'s new description, which Task 6 copies into the catalogue.

- [ ] **Step 1: Rewrite `chart-rebuild`'s description (line 3)**

New value:

```yaml
description: Use when rebuilding or aligning a hand-maintained Helm chart — an app stuck Pending on a claim its chart never creates, wrong Service port, missing probes or memory limits, boilerplate Chart.yaml, or a chart that predates the contract. Covers charts that are not vendored.
```

- [ ] **Step 2: Three body edits in `chart-rebuild`**

- `Two baseline runs on the homelab repo both ended that way.` → `Two baseline runs both ended that way.`
- The paragraph at lines 16-18 → `The standard is the chart contract, at the path the project's `AGENTS.md` names. Read it once, at the start of the first pass, and do not re-derive it here. The newest sibling in the same area is the closest precedent.`
- `The contract puts public apps out of scope because W5 and W7 change that wiring.` → `The contract puts public apps out of scope while that wiring is being reworked.`

- [ ] **Step 3: Three more body edits in `chart-rebuild`**

- `The values file is usually wrong; Kavita carried Plex's 32400` → `The values file is usually wrong; a copied chart carried its neighbour's port`
- The paragraph at line 88 → `10. The chart contract — the app's row in the probe, hardening and UID table, and one paragraph in "What good looks like".`
- `Then the repo-wide reference checks in `AGENTS.md` §6.` → `Then the repository's own reference checks, in its `AGENTS.md`.`
- `Out of scope. W5 owns it.` → `Out of scope. The ingress rework owns it.`

- [ ] **Step 4: Rewrite the scoping preamble of `observability-and-alerting` (lines 11-14)**

New:

```markdown
The cluster's own facts — exporter quirks, the thresholds in use, where dashboards and rules live —
are in the project's observability conventions document, which its `AGENTS.md` names. Read it
alongside this file.
```

- [ ] **Step 5: Check both files and commit**

```bash
rg -n -i 'homelab|creator|media-stack|autobrr|W5|W7|Kavita|§6' skills/chart-rebuild/SKILL.md skills/observability-and-alerting/SKILL.md
git add skills/chart-rebuild/SKILL.md skills/observability-and-alerting/SKILL.md
git commit -m "📝 docs(skills): make the chart and observability skills neutral"
```

Expected: `rg` prints nothing.

---

### Task 5: the four small ones — channel-manager, documentation, vikunja-board, logseq-notes

**Files:**
- Modify: `skills/channel-manager/SKILL.md`
- Modify: `skills/documentation/SKILL.md`
- Modify: `skills/vikunja-board/SKILL.md`
- Modify: `skills/logseq-notes/SKILL.md`

**Interfaces:**
- Consumes: nothing.
- Produces: `channel-manager`'s new description, which Task 6 copies into the catalogue.

- [ ] **Step 1: `channel-manager` — one phrase in the description**

`Also use when such a question arrives from outside the creator repo.` becomes `Also use when such a
question arrives from outside the project.` The channel's name stays.

- [ ] **Step 2: `documentation` — three examples**

- `These are the headings a new runbook in `homelab` uses.` → `These are the headings a new runbook in a deployment repository uses.`
- `Measured in `homelab` on 2026-12-02:` → `Measured in one repository on 2026-12-02:`
- `The scripts live in `homelab` (`hack/check-docs.sh`)` → `The scripts live in the repository (`hack/check-docs.sh`)`

- [ ] **Step 3: `vikunja-board` — the private link and the secrets path**

Replace `and in `homelab` it is the repository's observability skill beside
[`homelab/docs/observability-conventions.md`](https://github.com/vyrtualsynthese/homelab/blob/develop/docs/observability-conventions.md).`
with `and it is the repository's observability skill beside its own conventions document.`

Both occurrences of `. ~/.config/secrets/homelab.env` become `. "$BOARD_ENV"`, and the surrounding
sentence in "The token" gains one clause: `where `$BOARD_ENV` is the secrets file that holds
`VIKUNJA_MCP_TOKEN``. The second occurrence (in "Each shell call is a fresh process") becomes the same
form.

- [ ] **Step 4: `logseq-notes` — the example page name**

`Homelab___Projects___Syncthing.md` becomes `Example___Projects___Syncthing.md`; the case-insensitive
example becomes `Example`, `example`, `Numspot`, `numspot`; the three `rg` examples use `'example'`
where they used `'homelab'`.

- [ ] **Step 5: Check the four files and commit**

```bash
rg -n -i 'homelab|ashuvidz-creator|creator repo|creator repository' skills/channel-manager/SKILL.md skills/documentation/SKILL.md skills/vikunja-board/SKILL.md skills/logseq-notes/SKILL.md
git add skills/channel-manager/SKILL.md skills/documentation/SKILL.md skills/vikunja-board/SKILL.md skills/logseq-notes/SKILL.md
git commit -m "📝 docs(skills): strip the private project names from the remaining skills"
```

Expected: `rg` prints nothing.

---

### Task 6: the catalogue and the whole-tree check

**Files:**
- Modify: `docs/skills/index.md`

**Interfaces:**
- Consumes: every `SKILL.md` description changed in Tasks 1-5.
- Produces: the only human-readable list of the skills.

- [ ] **Step 1: Re-copy the two changed descriptions**

`chart-rebuild`'s row text becomes its new description (Task 4, Step 1). `channel-manager`'s row
text becomes its new description (Task 5, Step 1). Every other row is re-copied from its `SKILL.md`
unchanged.

- [ ] **Step 2: Replace the `repo-scoped` markers and the paragraph**

Five rows lose `*(repo-scoped: <name>)*` and gain `*(project-scoped)*`. The paragraph at lines 32-38
becomes:

```markdown
Two rows are marked *harness-coupled*: the launch line they contain is this instance's own runner,
and they say so at the top. Their order, gates and card rules are portable.

Five rows are marked *project-scoped*: the skill is shipped here, but it only makes sense inside one
project, and that project loads it from this tree rather than keeping a copy. Which project is
declared by the instance, not here. Each project's own data — brand rules, thresholds, the chart
contract, the observability conventions — stays in that project, and the skill reads it there.
```

- [ ] **Step 3: Prove the catalogue equals the skills**

```bash
for f in skills/*/SKILL.md; do
  d=$(sed -n 's/^description: //p' "$f" | head -1)
  n=$(basename "$(dirname "$f")")
  grep -Fq "| \`$n\`" docs/skills/index.md || echo "row missing: $n"
  grep -Fq "$d" docs/skills/index.md || echo "description drifted: $n"
done
```

Expected: no output. Rows for `annex-posts` and the four project-scoped skills are matched by
description even though the row carries a `*(project-scoped)*` suffix.

- [ ] **Step 4: Prove the tree is neutral**

```bash
rg -n -i 'homelab|ashuvidz-creator|creator repositor|vyrtualsynthese/homelab|/home/vsynthese' skills docs/skills/index.md README.md adapters agents commands
```

Expected: no output. Historical files under `docs/superpowers/` are not in this check: they are the
record of past decisions and are not shipped.

- [ ] **Step 5: Prove every pointer lands**

For each new pointer, confirm the document exists in the project that loads the skill:

```bash
ls ~/projets/scripts/creator/docs/briefs/audio-cues.md ~/projets/scripts/creator/brand/audio.md \
   ~/projets/scripts/creator/brand/motion.md ~/projets/scripts/creator/brand/youtube.md \
   ~/projets/scripts/creator/docs/alert-widget-framework.md \
   ~/projets/homelab/docs/charts/README.md ~/projets/homelab/docs/observability-conventions.md
```

Expected: all seven paths listed, exit 0.

- [ ] **Step 6: Commit**

```bash
git add docs/skills/index.md
git commit -m "📝 docs(skills): mark project-scoped skills by scope, not by repository"
```

---

## Out of scope

- `skills/vikunja-board/ids.json` — every project title, board id and absolute home path. Instance
  data; it belongs in `config`, and the skill must read it from wherever `config` puts it. Its own
  card.
- Bumping the pin in `config` and the two consuming repositories' review of the changed skills.
