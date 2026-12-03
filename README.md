# agent-stack

The shareable half of an OpenCode setup: the standing rules, the skills, the agent definitions,
the plugins and the themes. Host facts — the model gateway, the
secret paths, the board rules and the machine's own tool paths — stay out of this repository and
are supplied by the instance that installs it.

This is the stack the `config` repository pins. It is public so CI can check it out without a
secret; anything that names a host belongs in the instance overlay, never here.

## What is here

| path | what it holds |
|---|---|
| `opencode.jsonc` | the shared configuration: model lanes, agents, permissions, MCP servers, formatter, compaction |
| `AGENTS.md` | the standing rules, read at the start of every session |
| `skills/` | seven skills that do not need a board, a homelab or a stream |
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
node --test plugins/*/*.test.mjs
```

A change lands on a feature branch and reaches `develop` by pull request; `develop` reaches `main`
by a release pull request, and a release is a tag `vX.Y.Z`. The instance moves its pin
deliberately, one tag at a time.

## Install

`config` owns the instance. It pins this repository at a tag in
`config/vendor/agent-stack`, links the checkout at `~/.config/opencode`, and writes the machine's
own facts — the model gateway, the secret paths, the board rules — to `~/.opencode/opencode.jsonc`.
OpenCode merges that project config over this one, so a shared edit and a host fact never share a
file.
