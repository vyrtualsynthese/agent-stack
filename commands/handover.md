---
description: Move the card to Validation with its handover comment and memory summary
---

Hand over the card. Target: $ARGUMENTS — empty means the card whose id follows `feature/` in the
branch name.

Follow the "Handing over" recipe in the `vikunja-board` skill, with the `Memory` rule in `AGENTS.md`
and the board rules of the instance that owns the board — this repository ships the skill, not the
board. Write the session's summary first, then comment the handover facts and move the card, and
finish with the `audit.py` beside the skill. A non-zero exit means the handover is not done.
