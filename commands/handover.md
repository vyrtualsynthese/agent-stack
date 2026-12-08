---
description: Move the card to Validation with its handover comment and memory summary
---

Hand over the card. Target: $ARGUMENTS — empty means the card whose id follows `feature/` in the
branch name.

Follow the "Handing over" recipe in the `vikunja-board` skill, the `Memory` rule in `AGENTS.md`, and
the board rules of the instance that owns the board — this repository ships the skill, not the board.
Write the session's summary first, then move the card to `Validation` with `percent_done` 1.0 and the
handover comment: absolute `PR:` links, relative `Cards:` links. Finish with the `audit.py` beside
the skill — `--project <id> --task <card>` — where a non-zero exit means the handover is not done.
The project-wide run without `--task` is still the full-board pass and is not optional.
