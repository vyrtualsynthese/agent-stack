# Harnesses

How each coding agent is supported. The facts — paths, dispatch action, permission grammar, agent
file template and install — live in `adapters/<harness>.md` at the root of this repository; the
adapter page is the authority and this table only points at it. The links here are backticked paths
rather than relative links, because `docs/` is published on its own and a link that leaves it would
404 there.

| harness | tier | proven here | page |
|---|---|---|---|
| OpenCode | 1 | used daily; acceptance transcript pending | `adapters/opencode.md` |
| Claude Code | 1 | installed; acceptance transcript pending | `adapters/claude-code.md` |
| Cursor | 1 | no — unverified here | `adapters/cursor.md` |
| GitHub Copilot CLI | 1 | no — unverified here | `adapters/copilot-cli.md` |
| Gemini CLI | 1 | no — unverified here | `adapters/gemini-cli.md` |
| Antigravity CLI | 1 | no — unverified here | `adapters/antigravity.md` |
| Codex | 2 | skills only; agent file format unverified | `adapters/codex.md` |
| Amp | 2 | no — unverified here | `adapters/amp.md` |
| Zed | 2 | no — unverified here | `adapters/zed.md` |
| pi | 2 | no — unverified here | `adapters/pi.md` |
| Windsurf | 2 | no — unverified here | `adapters/windsurf.md` |
| Hermes Agent | 2 | no — unverified here | `adapters/hermes.md` |
| Muse | 2 | no — unverified here | `adapters/muse.md` |
| Aider | 3 | no — conventions only | `adapters/aider.md` |

**Tier** is the support level committed: tier 1 gets a pointer file, an adapter page and an
acceptance test; tier 2 gets a page and native mode; tier 3 gets the skills and native mode, and says
so in its page. **Proven** is what has actually been run. The two are different questions, which is
why a tier-1 row can read "unverified here" and still be tier 1.

An acceptance run is what earns the "proven here" value: a fresh session, a small task, and the first
dispatch naming the role the procedure names. Until then the page keeps the marker.
