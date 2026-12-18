# Adapters

One page per harness. Each carries the paths, the dispatch action, the permission grammar, the agent
file template and the install. The action vocabulary they translate is in
`skills/dispatch-roles/SKILL.md`.

The one table of harnesses, their tier and whether the acceptance run has happened here is in
`docs/harnesses/index.md`, which also defines the three tiers. This index repeats only the
acceptance-run column.

| harness | proven here |
|---|---|
| OpenCode | used daily; acceptance transcript pending |
| Claude Code | installed; acceptance transcript pending |
| Cursor | no — unverified here |
| GitHub Copilot CLI | no — unverified here |
| Gemini CLI | no — unverified here |
| Antigravity CLI | no — unverified here |
| Codex | skills only; agent file format unverified |
| Amp | no — unverified here |
| Zed | no — unverified here |
| pi | no — unverified here |
| Windsurf | no — unverified here |
| Hermes Agent | no — unverified here |
| Muse | no — unverified here |
| Aider | no — conventions only |

A page marked unverified stays marked until someone runs the acceptance test on that harness and
records the transcript in the pull request. Nothing here is generated: copy the agent block, change
the header, keep the body to the single pointer line.
