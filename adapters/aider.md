# Aider

tier 3: conventions file only, no skills mechanism. Every step runs inline.

| fact | value |
|---|---|
| skills | none: a conventions file only |
| agent file | none |
| dispatch | none |
| nesting | not applicable |
| permissions | the session's |
| instructions | `CONVENTIONS.md` |

When this harness has no dispatch action for the step at hand, say "running inline — this procedure
works better with subagents" once and run the step in the session. This page is tier 3: the skills and native mode, and no dispatch layer.

## Agent file

None. Aider has no agent file and no skill loader: the procedure pages are read by a human, and the
session follows them inline.

## Install

Install nothing: the skills are read as files, and every step runs in the session.
