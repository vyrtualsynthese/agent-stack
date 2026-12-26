# agent-stack

The standing rules, the skills, the subagent roles, the harness adapters and the commands. It is
plain Markdown: nothing is generated, nothing is built, and a skill body lives in one place forever.
A harness's runtime code is not here — each instance keeps the plugins it loads, because a plugin is
written against one harness's API and cannot be translated.

It runs on OpenCode and on the other well-known coding agents, because a skill names an action —
*read a file*, *dispatch a role* — and an adapter page says what that action is called on your
harness. A harness with no way to start a subagent still runs every procedure: it says so once, then
does the steps itself.

## For humans

**What it is.** A shared agent stack: rules a session reads (`AGENTS.md`), skills it loads when the
description matches, roles a procedure can hand a step to, and one page per harness translating the
actions. The instance-specific half — the model gateway, the secret paths, the board, the OpenCode
configuration — is not here; the `config` repository owns it and installs this one at a pinned tag.

**Read first.** [`docs/skills/index.md`](docs/skills/index.md) lists every skill with its scope and when to load it.
[`docs/workflows/index.md`](docs/workflows/index.md) lists the orders a piece of work can take, each
with a flow graph. [`docs/harnesses/index.md`](docs/harnesses/index.md) says which agents are
supported, at what tier, and which have actually been run here.
[`docs/tools/index.md`](docs/tools/index.md) describes the commands shipped in `bin/`, starting
with `vjk`.

**Tier.** The levels, and the one table of which harness sits at which, are defined in
[`docs/harnesses/index.md`](docs/harnesses/index.md). "Proven here" is a separate column there,
because a harness can be supported before anyone has run the test on it.

**Install.** `config` owns the instance: it pins this repository at a tag in
`config/vendor/agent-stack`, links the shareable files into its own `opencode/` directory, and
supplies the machine's own configuration — `opencode.jsonc`, `cli.json`, `opencode-mem.jsonc`,
`profiles/`, `themes/` and `opencode-quota/` — beside them. OpenCode reads the merged result from
`~/.config/opencode`, so a shared rule and a host fact never share a file. To install on another
harness, follow that harness's page under `adapters/`.

**Update.** A change lands on a feature branch and reaches `main` by pull request; a release is a tag
`vX.Y.Z`. The instance moves its pin deliberately, one tag at a time. This repository has no
`develop` branch.

**Test and lint.** Run the offline suite, lint the audit and `vjk` with ruff, and check that the
audit's help exits 0:

```bash
python3 -m unittest discover -s tests -v
uvx ruff@0.14.5 check bin/vjk skills/vikunja-board/audit.py
python3 skills/vikunja-board/audit.py --help > /dev/null
```

The suite covers `audit.py`'s 18 checks from fixtures under `tests/fixtures/board/`, `vjk` against a
local fake server in `tests/test_vjk.py`, and the hardening-pass two-reader overlap dry run under
`tests/fixtures/hardening_pass/`, with no network, and the invariants below. CI runs the same three checks on every pull request and push to
`main`; the instance that consumes this tree still checks the instance facts it depends on in its
own suite.

### Dependencies

Four things are dependencies, not part of this repository. A procedure names them at the step that
needs them; nothing here restates what they say.

| dependency | owns |
|---|---|
| **superpowers** | brainstorming, writing plans, test-driven development, the review loop, verification, finishing a branch |
| **`security-audit`** | every security reading, its profiles and its budget. Cloned at a pinned commit by the instance. |
| **`modern-web-guidance`** | every browser-facing rule: HTML, CSS, client-side JavaScript, accessibility, performance. Copied into the instance's overlay. |
| **`find-skills`** | whether an external skill already exists for a need: the `skills find <need>` search over the skills.sh index. Shipped by `vercel-labs/skills` and cloned at a pinned commit by the instance. |

## For agents

**Where the skills are.** `skills/<name>/SKILL.md`. Read the frontmatter `description` and load the
body when it matches the work; that description is the routing key, and this repository keeps no
second copy of it that could disagree.

**The action vocabulary.** `skills/dispatch-roles/SKILL.md` lists the twelve actions a skill or a
procedure may name — `read a file`, `run a shell command`, `load a skill`, `dispatch a role`, and the
rest. A portable skill names an action, never a harness tool; the one skill that wraps this instance's
own runner (`hardening-pass`) says so in its opening paragraph. Your
harness's page under `adapters/` is the authority on what each action is called
there — fourteen pages, tier 1 to tier 3, each marked with whether its acceptance run has happened.

**Roles.** A role is a subagent contract in `skills/dispatch-roles/references/<role>.md`. An agent
file for any harness is a header plus one line: load the `dispatch-roles` skill and follow the role's
reference. Never copy the body — two copies mean one is stale and nobody knows which ran.

**No nesting.** Some harnesses refuse to let a subagent start another one — the adapter page names
which — so a procedure never nests. The session that runs the procedure does every dispatch.

**When there is no dispatcher.** No dispatcher? Say "running inline" once, then run the step
inline — see `dispatch-roles` § When there is no dispatcher. Signal, never stop.

**The invariants a reviewer checks.** Every role reference is complete and leaf-only, every agent file
is a pointer rather than a copy, every adapter page carries its fact table, no shared skill names a
personal path, the catalogue lists every skill with its scope and a plain-words when-to-load that
copies no description, every procedure page's table and graph agree, and this README serves humans
before agents.
