# Adapters

One page per harness. Each carries the paths, the dispatch action, the permission grammar, the agent
file template and the install. The action vocabulary they translate is in
`skills/dispatch-roles/SKILL.md`.

| harness | tier | proven here |
|---|---|---|
| OpenCode | 1 | yes |
| Claude Code | 1 | yes |
| Codex | 2 | yes (skills only; agent format unverified) |
| Cursor | 1 | no — unverified here |
| GitHub Copilot CLI | 1 | no — unverified here |
| Gemini CLI | 1 | no — unverified here |
| Antigravity CLI | 1 | no — unverified here |

Tier 1 gets a pointer file, an adapter page and an acceptance test. Tier 2 gets a page and native
mode. A page marked unverified must stay marked until someone runs the acceptance test on that
harness.
