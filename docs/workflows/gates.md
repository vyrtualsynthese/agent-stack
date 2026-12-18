# Gates

> **In one line.** What a gate must refuse, how it should fail, and why the code that enforces a
> rule lives with each harness instead of this repository.
>
> **Use it when** you are writing or reviewing a gate, or wondering what a skill alone cannot
> enforce on a session · **Verified** 2026-12-18 · **Kind:** explanation
>
> **Sources** `AGENTS.md`, `skills/dispatch-roles/SKILL.md`, `skills/vikunja-board/SKILL.md`

A gate is the part of a rule a machine enforces. A skill can tell a session to claim a card, write
the handover facts or keep a secret out of a diff; only something the harness runs at the tool call
can refuse the step when it does not. This page says what a gate must do and why the code that does
it lives with each harness, not in this repository.

## A skill cannot refuse anything

A skill is text a session reads. It can be skipped, half-read, or overridden by a better-sounding
argument, and nothing notices. A gate is different: the harness asks it before the tool runs, and a
refusal is the tool's error. The model cannot argue with an error it did not receive.

That is the whole reason the two exist side by side. The skill states the rule in words the session
can follow on any harness. The gate enforces the part that must not be left to judgement, on the one
harness that can refuse.

## What a gate must do

1. **Refuse at the call, not after it.** A hook that runs after a tool has written a file cannot
   undo the write. Only the pre-call hook can refuse.
2. **Name the fix.** A refusal reaches the model as the tool's error, so it is the one message the
   model is guaranteed to read. It says what was refused, what the session should have done, and
   where to read the rule — not just "denied".
3. **Choose its failure direction, and write down why.** A guard that reads the filesystem or a
   list of sessions must fail open when it cannot read them: a guard that refuses because its own
   input was missing stops every session, and the accident it prevents is rarer than that outage.
   A gate that decides whether an action is safe must fail closed: "I could not check" is not
   "safe". A guard that refuses to remove a worktree while a session may still be inside it is the
   second kind.
4. **Say whether it is a boundary or an accident guard.** A shell command can write past a file
   guard, and reading a file through a shell bypasses a read guard. A gate that says it is advisory
   is honest about what it catches; one that claims to be a boundary and is not gives false comfort.

## Why each harness implements its own

The refusal point is the harness's, not the standard's. Harnesses differ in which hook can refuse,
what the event carries (a tool name, a path, a session id), whether a child session's tool calls are
covered, and whether a permission prompt exists at all. A plugin written against one harness's plugin
API runs on that harness only; there is no translation, the way there is for a skill's action
vocabulary.

So the split is: **this repository ships the rule and the order; the instance ships the gate and the
page that names it.** A reader of this repository learns what must be refused and why. A session in
the instance finds the plugin that refuses it.

## A worked refusal

The clearest shape is a write guard.

- The rule: a session writes inside its own worktree, not in the canonical checkout the operator
  reviews.
- The check: resolve every path a write tool names, in every spelling the tool accepts, and compare
  it with the session's directory. The comparison is lexical on purpose, so a symlink from the
  worktree into the canonical checkout still counts as inside.
- The refusal: name the path as written, name the path it resolved to, name the worktree, and say
  which rule was broken.
- The limit: it is an accident guard. A shell command writes past it, and a guard that cannot read
  the session's directory allows the call rather than stopping every write.

Every gate has those five parts: the rule, the check, the refusal, the direction it fails, and the
limit. A gate missing the last two is one nobody can debug.

## What this means for a procedure page

A procedure page names the gate that lets the next step start. It does not name the plugin: the
plugin is the instance's, and a public page that named it would point at a file the reader cannot
open. Write "the instance's gate refuses the move", not the plugin's name.
