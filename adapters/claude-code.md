# Claude Code

Installed on this machine; the acceptance transcript is written when the pull request runs it.

| fact | value |
|---|---|
| skills | project `.claude/skills`, user `~/.claude/skills` |
| agent file | `.claude/agents/<id>.md` (project), `~/.claude/agents/<id>.md` (user) |
| dispatch | the `Agent` tool, with `subagent_type` and the prompt |
| nesting | yes, but the procedures never nest |
| permissions | a `tools` list in the frontmatter, plus the session's permission rules |
| instructions | `CLAUDE.md`; `AGENTS.md` is read as a project instruction too |

When this harness has no dispatch action for the step at hand, say "running inline — this procedure
works better with subagents" once and run the step in the session.

## Agent file

```markdown
---
name: <role>
description: <the role's own description, verbatim>
tools: Read, Grep, Glob
---

Load the `dispatch-roles` skill and follow its `<role>` reference. You are that role.
```

The `tools` line is the whole permission model here: grant only the actions the role's frontmatter
lists, and nothing that writes for `explore`, `reviewer`, `reviewer-deep`, `auditor` or `critic`.

## Install

Install the skills where the `skills` row names, and write one agent file per role from the block
above. Nothing here is generated: copy the text, change the header, keep the body to the single
pointer line.
