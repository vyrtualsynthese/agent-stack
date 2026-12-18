---
name: workflow-review
description: Use when asked to review recent agent sessions for workflow cost or improvement ideas — which steps and skills spend the most time and tokens, which work repeats, or what the stack should change next; sweeps several sessions and files improvement cards.
---

# Workflow review

Look across several past sessions, find what repeats and costs the most, and turn each repeated
finding into a card in the project that owns it. One session is an anecdote; a review needs at
least two that show the same pattern.

## Inputs

The operator names the window, for example the last 30 days or the last 20 sessions, and where to
file. With neither named, ask once. A single session is not a review: report that session's
`Improvements:` line instead, or ask whether the operator wants a review over a window.

## Reading the transcripts

Use the session-transcript reading method of `diagnosing-superpowers` when it is installed: its
session-discovery reference finds the sessions and its context-safety rules say how much of a
transcript to read at a time. When it is not installed, locate the harness's session store from the
harness's own documentation and read in bounded chunks, never loading a whole transcript at once.
When no transcript can be read, say so and stop: never invent evidence.

Look for three things only:

- time and tokens: where the session spent most of each, by step or skill;
- repeated work: the same step done twice, a re-read of the same file, a review loop that came back;
- a skill that should have loaded and did not.

Every finding cites the session id and the line or turn it came from.

## Keep only what repeats

Group findings across sessions by cause. Keep a group only when at least two sessions show it; drop
the rest. "Nothing repeated" is a complete result and the honest usual one, so do not invent a
finding to fill the page.

## File and report

For each kept group, search the owning repository's project on the board for an existing card
first, and update that card when one matches or file a `task` card with the `vikunja-board` recipe
when none does: the finding, the sessions it was seen in, and what would be shorter or different.
File it in `Backlog` when the work is already clear and in `Idea` when it still needs refinement.
The card belongs to the project whose skill, agent or rule is named, even when that is another
project's board. Report the groups and the cards, or say that nothing repeated.
