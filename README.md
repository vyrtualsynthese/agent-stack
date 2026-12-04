# agent-stack

The OpenCode stack: the standing rules, the skills, the agent definitions, the plugins and the
themes. Host facts — the model gateway, the secret paths and the board rules — live in the
instance overlay that installs this repository.

The skills are centralised here, including the ones that name the board, a homelab or a stream.
A private customisation is a wrapper skill in the instance overlay, and a project loads only the
extra skills its own `skills` array lists.

Some skills still carry this instance's paths and board names; they are migrated as they are, and
templating them is tracked on the board.

## What is here

| path | what it holds |
|---|---|
| `opencode.jsonc` | the shared configuration: model lanes, agents, permissions, MCP servers, formatter, compaction |
| `AGENTS.md` | the standing rules, read at the start of every session |
| `skills/` | the skills, including the ones that name the board, a homelab or a stream |
| `vendor/` | pinned upstream skills as submodules: `modern-web-guidance` (GoogleChrome, Apache-2.0) and `security-audit` (Cloudflare, MIT) |
| `plugins/` | `verify`, `worktree-guard` and `diff-secret-guard` |
| `profiles/`, `commands/`, `themes/` | the debug profile, the slash commands and the theme |
| `cli.json`, `tui.jsonc`, `opencode-mem.jsonc` | the terminal and memory configuration |
| `opencode-quota/settings.jsonc` | the quota panel's own settings |
| `bin/ruff-gate` | the formatter gate the config references |
| `bin/git-credential-github` | the git credential helper for `github.com`: prints the token from the environment, fails loudly when it is unset |

It is installed at a pinned tag by `config`'s `./setup`, which links the checkout at
`~/.config/opencode`. The instance keeps its own overlay at `~/.opencode/opencode.jsonc`, which
OpenCode merges over this one because it is a project config.

## Develop

```sh
git submodule update --init --recursive
node --test plugins/*/*.test.mjs
```

The two submodules are pinned commits, not branches: refresh one by checking out the new commit
inside `vendor/<name>` and committing the changed gitlink here.

A change lands on a feature branch and reaches `develop` by pull request; `develop` reaches `main`
by a release pull request, and a release is a tag `vX.Y.Z`. The instance moves its pin
deliberately, one tag at a time.

## Install

`config` owns the instance. It pins this repository at a tag in
`config/vendor/agent-stack`, links the checkout at `~/.config/opencode`, initialises the submodules
with `git submodule update --init --recursive`, and writes the machine's own facts — the model
gateway, the secret paths, the board rules — to `~/.opencode/opencode.jsonc`. OpenCode merges that
project config over this one, so a shared edit and a host fact never share a file.
