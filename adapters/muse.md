# Muse

unverified here: written from the documentation, not run on this machine.

| fact | value |
|---|---|
| skills | `.agents/skills`, `~/.agents/skills` |
| agent file | `--agents` with a JSON or Markdown file |
| dispatch | native |
| nesting | yes, but the procedures never nest |
| permissions | the session's |
| instructions | `AGENTS.md` |

When this harness has no dispatch action for the step at hand, say "running inline — this procedure
works better with subagents" once and run the step in the session. This page is tier 2: an adapter page and native mode; tier 1 arrives when the acceptance run passes on this harness.

## Agent file

```markdown
---
name: <role>
description: <the role's own description, verbatim>
---

Load the `dispatch-roles` skill and follow its `<role>` reference. You are that role.
```

## Install

Install the skills where the `skills` row names. There is no agent file to write; the
role reference is read from the skills tree.
