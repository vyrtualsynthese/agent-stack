# Adapters

One page per harness. Each carries the paths, the dispatch action, the permission grammar, the agent
file template and the install. The action vocabulary they translate is in
`skills/dispatch-roles/SKILL.md`.

**Tier** is the support level this repository commits to: tier 1 gets a pointer file, an adapter page
and an acceptance test; tier 2 gets a page and native mode; tier 3 gets the skills and native mode.
**Proven** is a different question — whether the acceptance run has actually been done on this
machine. A page can be tier 1 and not yet proven; it says so.

| harness | tier | proven here |
|---|---|---|
| OpenCode | 1 | used daily; acceptance transcript pending |
| Claude Code | 1 | installed; acceptance transcript pending |
| Cursor | 1 | no — unverified here |
| GitHub Copilot CLI | 1 | no — unverified here |
| Gemini CLI | 1 | no — unverified here |
| Antigravity CLI | 1 | no — unverified here |
| Codex | 2 | skills only; agent file format unverified |
| Amp | 2 | no — unverified here |
| Zed | 2 | no — unverified here |
| pi | 2 | no — unverified here |
| Windsurf | 2 | no — unverified here |
| Hermes Agent | 2 | no — unverified here |
| Muse | 2 | no — unverified here |
| Aider | 3 | no — conventions only |

A page marked unverified stays marked until someone runs the acceptance test on that harness and
records the transcript in the pull request. Nothing here is generated: copy the agent block, change
the header, keep the body to the single pointer line.
