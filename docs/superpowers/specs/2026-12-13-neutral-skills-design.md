# Neutral skills: the stack stops naming the repositories that use it

Date: 2026-12-13

## Why

`agent-stack` is a public repository. Its skills and its catalogue name two private repositories,
`homelab` and `ashuvidz-creator`, and one of them by URL. A public tree must not say which private
projects exist or what is inside them.

The same content is a duplication defect regardless of the leak: the project's facts — bed
loudness, the refused stinger, the encoding of the live plate, the house thumbnail rules — already
live in that project's own documents, and the stack copy has already drifted from them. The stack
copy of `audio-director` still says the alerts are synthesised from nine stings; `brand/audio.md`
replaced them with cleared clips on 09/11/2026.

## The rule

A skill in this stack states craft and points. The project owns its data: brand rules, thresholds,
encodings, board ids, file paths, the schedule. The skill names the document, the project's
`AGENTS.md` says where it lives, and the skill never restates a value it can point at.

No repository name, no link to a private repository, no "the X repo/repository" anywhere under
`skills/` or in the catalogue.

One rule for identity: a skill never carries a name of its own — not the repository, not the channel.
A skill that needs one reads it from a document the project owns, and asks the operator once when
that document is missing, then writes it there.

## What changes

| File | Change |
|---|---|
| `skills/audio-director/SKILL.md` | Drop "the creator repository"; the alert-widget line points at the project's framework document; "Read first" names the project's context, audio brief, scripts and OBS chain without the repository name; "The channel's standing decisions" becomes "The project's standing decisions", read from the project's audio document, keeping only the portable principles; the worked example stops naming the game; the rig becomes a class of microphone and interface, with the named models as examples. |
| `skills/designer/SKILL.md` | Alert-widget line points at the project's framework document; `analytics/context.md` becomes the project's context document; the "House overrides (AshuVidz)" section goes — its three rules already live in `brand/youtube.md`, and the paragraph at "A project's own brand rules win" already carries the rule. |
| `skills/motion-director/SKILL.md` | Alert-widget line as above; the dated refusal, the 60 s loop and the 2560×1440 / 30 fps / H.264 block become "read the project's motion document, quote its section": they are that project's values, and they already are there. The craft stays: loop maths, seam proof, easing families, banding, the accessibility ceiling, the alpha-format rule, the widget hand-off. |
| `skills/chart-rebuild/SKILL.md` | Description loses "in the homelab repo" (the routing key is "hand-maintained Helm chart"); the anecdote loses the repository; the reference chart, the roadmap workstreams (W5/W7) and `docs/charts/README.md` become the contract and the newest sibling, at the path the project's `AGENTS.md` names. |
| `skills/observability-and-alerting/SKILL.md` | The scoped preamble becomes: the cluster's own facts are in the project's observability conventions document, named by its `AGENTS.md`. |
| `skills/channel-manager/SKILL.md` | The channel's name goes too: the skill looks for `docs/channel.md` in the project, and asks the operator for the name and platform URLs when it is missing, then writes it there. "outside the creator repo" becomes "outside the project". |
| `skills/documentation/SKILL.md` | Three sentences that use `homelab` as the example become "a deployment repository" and "one repository"; the doc-check script is named without the repository. |
| `skills/vikunja-board/SKILL.md` | The public link into `homelab` is replaced by "the repository's own observability conventions document"; the secrets file path stops naming the project. |
| `skills/logseq-notes/SKILL.md` | The example page name stops being a real project. |
| `docs/skills/index.md` | Rows lose `*(repo-scoped: <name>)*` for `*(project-scoped)*`; the paragraph says the instance's own declaration names the project and that the project keeps its own documents. Each row's description is re-copied from its `SKILL.md`. |

## What does not change

- Skill names, directories, frontmatter `name`, and every trigger in every description. Routing
  behaves as before.
- `config/opencode/skills.json`. It is private and is now the only place that names which project
  loads which skill.
- The instance's board ids (`skills/vikunja-board/ids.json`). It leaks the same way and is bigger —
  every project, every board id, every absolute path. It is a separate change and a separate card:
  it is instance data, so it belongs in `config`, and the skill has to read it from where `config`
  puts it.

## Approaches considered

- **Rename in place (chosen).** Lowest cost, keeps one copy, and the drift already proves the
  project should hold its own values.
- Move the five project-scoped skills back to `config` or into their repositories. Rejected: it
  restores the duplication card #1405 removed, and the craft half of each skill is portable.
- Keep the values but make them look generic. Rejected: it leaves two copies to drift.

## Verification

- `grep -rn 'homelab\|ashuvidz-creator\|creator repositor\|vyrtualsynthese/homelab' skills docs/skills README.md`
  returns nothing outside `skills/vikunja-board/ids.json`, which is instance data and its own card.
- Every catalogue row's description equals its `SKILL.md` description (the catalogue check).
- `./setup skills --check` in `config` agrees once the pin is bumped to this change; that bump and
  the two consuming repositories' review are follow-ups, not this change.
- Read each changed skill once for a promise it no longer keeps: every pointer it now makes lands on
  a document that exists in the project it is loaded in.
