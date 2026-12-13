# Zed

unverified here: written from the documentation, not run on this machine.

| fact | value |
|---|---|
| skills | `.agents/skills`, `~/.agents/skills` |
| agent file | none |
| dispatch | `spawn_agent` |
| nesting | unverified here |
| permissions | the session's; no per-agent field documented |
| instructions | `AGENTS.md` |

When this harness has no dispatch action for the step at hand, say "running inline — this procedure
works better with subagents" once and run the step in the session. This page is tier 2: an adapter page and native mode; tier 1 arrives when the acceptance run passes on this harness.

## Agent file

None. The role reference is read from the skills tree, and the step runs in the session.

## Install

Install the skills where the `skills` row names. There is no agent file to write; the
role reference is read from the skills tree.
