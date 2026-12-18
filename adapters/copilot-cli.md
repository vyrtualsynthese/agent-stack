# GitHub Copilot CLI

unverified here: written from the documentation, not run on this machine.

| fact | value |
|---|---|
| skills | project `.github/skills`, user `~/.copilot/skills` (also `.agents/skills`) |
| agent file | `.github/agents/<id>.agent.md` (project), `~/.copilot/agents/` (user) |
| dispatch | delegation to a named agent; `/agent` selects one explicitly |
| nesting | unverified here |
| permissions | a `tools` list in the frontmatter; aliases such as `read`, `edit`, `search` |
| instructions | `AGENTS.md`, `.github/copilot-instructions.md` |

No dispatcher? Say "running inline" once, then run the step inline — see `dispatch-roles` § When there is no dispatcher.

## Agent file

unverified here: written from the docs, not run on this machine.

```markdown
---
name: <role>
description: <the role's own description, verbatim>
tools: ["read", "search"]
---

Load the `dispatch-roles` skill and follow its `<role>` reference. You are that role.
```

## Install

Install the skills where the `skills` row names, and write one agent file per role from the block
above. Nothing here is generated: copy the text, change the header, keep the body to the single
pointer line.
