# Cursor

unverified here: written from the documentation, not run on this machine.

| fact | value |
|---|---|
| skills | project `.cursor/skills`, user `~/.cursor/skills` (also `.agents/skills`) |
| agent file | `.cursor/agents/<id>.md` (project), `~/.cursor/agents/<id>.md` (user) |
| dispatch | automatic, or explicit by name in the prompt |
| nesting | unverified here |
| permissions | `readonly: true` in the frontmatter; no finer tool list documented |
| instructions | `AGENTS.md`, and `.cursor/rules/*.mdc` |

When this harness has no dispatch action for the step at hand, say "running inline — this procedure
works better with subagents" once and run the step in the session.

## Agent file

unverified here: written from the docs, not run on this machine.

```markdown
---
name: <role>
description: <the role's own description, verbatim>
readonly: true
---

Load the `dispatch-roles` skill and follow its `<role>` reference. You are that role.
```

`readonly: true` is the whole guarantee: set it for every role that only reads.

## Install

Install the skills where the `skills` row names, and write one agent file per role from the block
above. Nothing here is generated: copy the text, change the header, keep the body to the single
pointer line.
