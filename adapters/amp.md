# Amp

unverified here: written from the documentation, not run on this machine.

| fact | value |
|---|---|
| skills | `.agents/skills`, `~/.config/agents/skills` |
| agent file | none: agents arrive as plugins |
| dispatch | `Task` |
| nesting | unverified here |
| permissions | the plugin's own; no per-agent field documented |
| instructions | `AGENTS.md` |

No dispatcher? Say "running inline" once, then run the step inline — see `dispatch-roles` § When there is no dispatcher. This page is tier 2: an adapter page and native mode; tier 1 arrives when the acceptance run passes on this harness.

## Agent file

None. A dispatch names a plugin-provided agent; the role reference is read from the skills tree
instead of an agent file.

## Install

Install the skills where the `skills` row names. There is no agent file to write; the
role reference is read from the skills tree.
