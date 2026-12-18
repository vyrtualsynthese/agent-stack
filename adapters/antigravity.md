# Antigravity CLI

unverified here: written from the documentation, not run on this machine.

| fact | value |
|---|---|
| skills | the plugin's `skills/` directory |
| agent file | the plugin's `agents/<id>.md` |
| dispatch | `invoke_subagent` |
| nesting | unverified here |
| permissions | unverified here |
| instructions | the plugin's rules and `AGENTS.md` |

No dispatcher? Say "running inline" once, then run the step inline — see `dispatch-roles` § When there is no dispatcher.

## Agent file

unverified here: written from the docs, not run on this machine.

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
