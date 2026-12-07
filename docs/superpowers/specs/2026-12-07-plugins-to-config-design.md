# Move the OpenCode plugins out of `agent-stack`

> **In one line.** The public, harness-agnostic stack stops shipping runtime code for one harness;
> the instance repository owns all six plugins, and the shared skills stop naming them.
> **Status:** design, awaiting approval.
> **Date:** 2026-12-07

## 1. What this is

`agent-stack` is published and describes itself as harness-agnostic: a skill names an action, an
adapter page says what that action is called on each harness. It currently also ships three plugins —
`verify`, `worktree-guard`, `diff-secret-guard` — under `plugins/`. This design moves those three into
the private `config` repository beside the three instance plugins that already live there, deletes
`plugins/` from the stack, and removes the plugin names from every shared skill and rule.

It does not change what any plugin refuses. The behaviour stays identical; only its home changes.

## 2. Why

Three reasons, in order of weight.

1. **The code cannot be harness-agnostic.** A plugin here is written against OpenCode's plugin API
   (`ctx.tool.hook`, `ctx.session.get`, `ctx.event.subscribe`). It runs on no other harness, so a
   repository that promises agnosticism and ships it is telling a reader something false. The
   adapter pages are harness-specific *prose*; this is harness-specific *runtime*, which is a
   different category — it cannot be translated, only omitted.
2. **It carries instance facts.** The plugin code cites case numbers (`card #1212`, `#1237`,
   `#1286`, `#1300`) and names host policy (`~/.opencode/plan`, `~/.ssh`, `~/.kube`). Those are
   meaningless or misleading to an outsider, and they are exactly the facts the stack's own
   documentation rules say belong in `config`, not in the shared half.
3. **The reference runs the wrong way.** The public skills `vikunja-board` and `task-workflow` say
   "the `board-gate` plugin refuses…", and `board-gate` is a `config` plugin. A public document
   points at something a reader cannot see. That is a worse leak than shipping a harness's code,
   because it makes a verifiable claim unverifiable.

There is a concrete precedent: `transcript-redact` already lives in `config`'s overlay while its three
siblings stayed in the stack. The design finishes a split that started on its own.

## 3. Goals, non-goals, anti-goals

**Goals**

- `agent-stack` contains no executable plugin code, no OpenCode API call and no case number.
- Every skill and rule in the stack describes the *behaviour* of a gate, never the plugin that
  implements it, so an outsider can read the rule and act on it.
- All six plugins live in one repository, `config`, with one test suite and one documented load path.
- A reader of the stack still learns what a gate can refuse and why only a plugin can refuse it,
  from prose rather than from code.

**Non-goals**

- Changing any refusal, policy or test expectation. The move is a relocation.
- Making the stack free of *every* instance fact. `AGENTS.md`, `vikunja-board` and `task-workflow`
  already carry instance specifics; this design removes the plugin names and the code, and records
  the larger cleanup as a separate question.
- Publishing the plugins elsewhere, renaming them, or changing their `id`.

**Anti-goals** — a failure even if it works:

- A stack that still names `worktree-guard`, `diff-secret-guard` or `board-gate` in a shared file.
- `config` and the stack disagreeing about where a plugin loads from, so a session runs stale code
  and believes it tested the new code.

## 4. Constraints

**The current wiring, measured 2026-12-07.**

- `config/opencode/plugins` is a *git-tracked symlink* (mode `120000`) to `../vendor/agent-stack/plugins`.
  `config/opencode` is linked at `~/.config/opencode`, so the global plugins load from
  `~/.config/opencode/plugins/<name>` → `config/opencode/plugins/<name>` → `vendor/agent-stack/plugins/<name>`.
- `config/manifest` maps `opencode` → `.config/opencode`, which carries the whole directory including
  `plugins/`. The three *instance* plugins need a per-directory line (`opencode/overlay/plugins/<name>`
  → `.opencode/plugins/<name>`); the three global ones do not.
- `agent-stack/package.json` runs `node --test plugins/*/*.test.mjs tests/*.test.mjs`.
- `config`'s suite pins the arrangement in `tests/test_context_config.py` (the guard is a directory
  under `vendor/agent-stack/plugins/`), `tests/test_docs.py`, `tests/test_board_gate.py` and
  `tests/test_ci.py`.
- `config`'s docs describe the vendor path in `docs/agent/plugin-hooks.md`, `docs/agent/opencode.md`,
  `docs/agent/rules-and-skills.md` and `docs/agent/board-and-worktrees.md`.
- `agent-stack` has no `develop`; its feature branches open against `main`. `config` opens against
  `develop`.

**Sequencing, which is the one hard constraint.** If the stack deletes `plugins/` while
`config/opencode/plugins` still points at it, the tracked symlink dangles and every plugin disappears
from the next `./setup`. So the `config` pull request lands first (or both land together); the stack's
deletion is never merged ahead of it.

## 5. Approaches considered

**A. Move all three into `config/opencode/plugins/`, delete the symlink, and strip the names from
shared files.** (chosen)

All six plugins then live in `config`; `opencode/plugins` becomes a real directory; the stack ships
Markdown. Shared skills say "the instance's gate refuses the move" and an instance page names the
plugin.

- Trade-off: the stack loses a public worked example of a gate. Mitigated with a prose page (§6).
- Trade-off: the plugin test suites move into `config`'s offline suite, and the stack's `npm test`
  shrinks to `tests/*.test.mjs`.

**B. Keep the code in the stack, strip the instance facts.** Rename the case numbers and host paths
to placeholders and mark the directory OpenCode-only.

- Rejected: the code still runs on one harness only, so it still fails the agnostic test; and the
  host paths are the policy, so replacing them makes the code lie about what it protects.

**C. Leave the code and fix only the references.** Skills stop naming `board-gate`; the code stays.

- Rejected: fixes the worst leak but leaves the public repo shipping OpenCode runtime code.

A wins because it is the only option that satisfies the stack's own criterion: the stack translates
actions between harnesses, and does not ship a harness's runtime. It also finishes the
`transcript-redact` precedent.

## 6. The design

### 6.1 In `config` (a separate session; lands first)

1. Replace the tracked symlink `opencode/plugins` with a real directory holding the three moved
   plugins, copied with their tests and `package.json` unchanged.
2. Add the moved plugin suites to `config`'s suite, so `pytest` (or the runner that `config` uses)
   fails when a plugin's own tests fail. The stack's `npm test` is no longer their home.
3. Update the pins: `tests/test_context_config.py` asserts `opencode/plugins/diff-secret-guard` is a
   directory instead of the vendor path; `tests/test_board_gate.py` and `tests/test_ci.py` lose the
   "shared plugins live in the vendored stack" wording; `tests/test_docs.py` follows whichever page
   now states the load path.
4. Update the pages that name the vendor path: `docs/agent/plugin-hooks.md` (the plugin-hooks
   probe recipe), `docs/agent/opencode.md` (the plugin registry table and the per-plugin sections),
   `docs/agent/rules-and-skills.md`, `docs/agent/board-and-worktrees.md`.
5. Keep the instance pages naming plugins — `docs/agent/*` and `opencode/board-rules.md` are
   instance documents, and naming `board-gate` there is correct.

### 6.2 In `agent-stack` (this session; lands second)

1. Delete `plugins/` (all three directories and their tests).
2. Change `package.json`'s test script to `node --test tests/*.test.mjs`.
3. Remove the plugin names from `AGENTS.md`: the `diff-secret-guard` sentence in the review-lane
   bullet becomes a rule about redacting a secret from a diff before dispatch, and the two
   `worktree-guard` paragraphs describe what the instance refuses, without naming the plugin.
4. Remove the name from the skills: `vikunja-board/SKILL.md` and `task-workflow/SKILL.md` say "the
   instance's gate refuses…" instead of "the `board-gate` plugin refuses…"; the same for the comment
   in `vikunja-board/audit.py`.
5. Add one prose page, `docs/workflows/gates.md` — what a gate must refuse, why a skill cannot refuse
   anything, and why the implementation is per-harness. No code, no case numbers. Link it from
   `docs/workflows/index.md` (the stack has no `mkdocs.yml`, so the index is its navigation).
6. Update `README.md`'s repository description and the 2026-12-04 design doc with a superseding note:
   `plugins/` is no longer stack content.

### 6.3 Landing order and the submodule pin

`config` pins this repository as a git submodule at a tag. Two consequences:

- The config pull request can land before the stack deletion, because it replaces the symlink with
  real directories and stops reading the stack's `plugins/` at all.
- The pin bump is a third step, after the stack merges and cuts a tag:
  `./setup stack update --to <tag>` in `config`. Until then, sessions keep reading the pinned
  stack's old `AGENTS.md` and skills, so the prose goal is not reached by the first two pull
  requests alone.

The stack change keeps `AGENTS.md` at 310 lines and 13 top-level sections on purpose: `config`'s
`docs/agent/rules-and-skills.md` states that line count and a test compares it with the pinned file.
Keeping the count stable means the pin bump does not also have to edit that page.

### 6.4 What stays out

- The config session also carries the unrelated boot-ordering weakness found while fixing the LiteLLM
  key (the pacing job can run before `docker compose`). It is not part of this design and gets its
  own card.

## 7. Verification

Each pull request carries its own proof:

- **`config`:** `pytest` green, including the moved plugin suites; `./setup` run so the new
  `opencode/plugins` directory is in place; the six plugin ids present in
  `~/.local/share/opencode/log/opencode.log` after a server restart, each entrypoint resolving under
  `config/opencode/`.
- **`agent-stack`:** `npm test` green on the tree with `plugins/` gone; `grep -r` over the repository
  returns no `worktree-guard`, `diff-secret-guard`, `verify` or `board-gate` in shared files (the new
  prose page explains the behaviour without the names); the config suite green after the pin updates.
- **The pair:** with both merged and `./setup` re-run in `config`, one session exercises a write
  outside its worktree (refused), a diff with a credential line handed to a reviewer (refused) and a
  card moved into `Validation` without its handover facts (refused). The refusals are the same text
  as before the move.

## 8. What is left to the builder

- The exact wording of the generic gate rule in `AGENTS.md` and the two skills. It must keep the
  instruction ("redact the secret", "write the facts") and drop the mechanism.
- Whether the prose page is `docs/workflows/gates.md` or a section of an existing workflow page.
- Whether `config`'s plugin suites run under `pytest` wrappers or a Node step in `config`'s CI — the
  constraint is only that a failing plugin test fails the config suite.
