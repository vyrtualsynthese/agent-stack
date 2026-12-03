---
description: Move the card to Validation with its handover comment and memory summary
---

Hand over the card. Target: $ARGUMENTS — empty means the card whose id follows `feature/` in the
branch name.

Follow the "Handing over" recipe in the `vikunja-board` skill and the "Memory" and "Task board"
rules in `AGENTS.md`: write the session's summary first, then move the card to `Validation` with
`percent_done` 1.0 and the handover comment — absolute `PR:` links, relative `Cards:` links. End
with `python3 ~/.opencode/skills/vikunja-board/audit.py --project <id> --task <card>`; a
non-zero exit means the handover is not done. This scopes the check to this card; the project-wide
run without `--task` is still the full-board pass and is not optional.
