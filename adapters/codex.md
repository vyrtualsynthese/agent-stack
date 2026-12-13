# Codex

Skills proven on this machine; the agent file format is unverified, so the role steps run inline.

| fact | value |
|---|---|
| skills | `.agents/skills` (walked up), `~/.agents/skills` |
| agent file | `~/.codex/agents/` — file format unverified |
| dispatch | `spawn_agent` with `agent_type`; requires `multi_agent = true` in `~/.codex/config.toml` |
| nesting | unverified |
| permissions | sandbox and approval modes; no per-agent field documented |
| instructions | `AGENTS.md` |

When this harness has no dispatch action for the step at hand, say "running inline — this procedure
works better with subagents" once and run the step in the session.

## Agent file

Unverified: the docs describe `spawn_agent` and `agent_type`, but not the file the type resolves to.
Until that is confirmed, Codex uses the skills only — the role is read as a skill reference and the
step runs inline.

```markdown
---
name: <role>
description: <the role's own description, verbatim>
---

Load the `dispatch-roles` skill and follow its `<role>` reference. You are that role.
```


## Install

Install the skills where the `skills` row names, and write one agent file per role from the block
above. Nothing here is generated: copy the text, change the header, keep the body to the single
pointer line.
