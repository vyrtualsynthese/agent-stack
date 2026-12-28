# OpenCode

Used daily on this machine; the acceptance transcript is written when the pull request runs it.

| fact | value |
|---|---|
| skills | project `.opencode/skills`, user `~/.config/opencode/skills` (also reads `.claude/skills`, `.agents/skills`) |
| agent file | `.opencode/agents/<id>.md`; user `~/.config/opencode/agents/<id>.md` |
| dispatch | the `subagent` tool, with `agent` and `prompt` |
| nesting | no: a child cannot dispatch another child |
| permissions | ordered `{action, resource, effect}` rules; last match wins |
| working directory | the shell tool's `workdir` argument, not a `cd` prefix |
| instructions | `AGENTS.md` |

No dispatcher? Say "running inline" once, then run the step inline — see `dispatch-roles` § When there is no dispatcher.

## Agent file

```markdown
---
description: <the role's own description, verbatim>
mode: subagent
---

Load the `dispatch-roles` skill and follow its `<role>` reference. You are that role.
```

The model and permissions are not in this file. The instance's `opencode.jsonc` sets `agents.<id>`
with `model` and the permission list, and OpenCode merges the two when the ids match.

## Install

Install the skills where the `skills` row names, and write one agent file per role from the block
above at the agent-file paths in the table. OpenCode v2.6.4 was checked on 2026-12-18: a project
`.opencode/agents/<id>.md` file appeared in `opencode debug agents`, and the V2 docs list the same
path globally at `~/.config/opencode/agents/<id>.md`. Nothing here is generated: copy the text,
change the header, keep the body to the single pointer line.
