# Gemini CLI

unverified here: written from the documentation, not run on this machine.

| fact | value |
|---|---|
| skills | project `.gemini/skills`, user `~/.gemini/skills` (also `.agents/skills`) |
| agent file | `.gemini/agents/<id>.md` (project), `~/.gemini/agents/<id>.md` (user) |
| dispatch | `invoke_agent` with the agent's name and the prompt |
| nesting | no: recursion protection forbids a child spawning a child |
| permissions | a `tools` list in the frontmatter; `*` grants everything |
| instructions | `GEMINI.md` |

When this harness has no dispatch action for the step at hand, say "running inline — this procedure
works better with subagents" once and run the step in the session.

## Agent file

unverified here: written from the docs, not run on this machine.

```markdown
---
name: <role>
description: <the role's own description, verbatim>
kind: local
tools:
  - read_file
  - grep_search
---

Load the `dispatch-roles` skill and follow its `<role>` reference. You are that role.
```

Omit `tools` and the agent inherits every tool the session has — never do that for a read-only role.

## Install

Install the skills where the `skills` row names, and write one agent file per role from the block
above. Nothing here is generated: copy the text, change the header, keep the body to the single
pointer line.
