# agent-stack

The OpenCode stack: the standing rules, the skills, the agent definitions, the plugins and the
commands. Host facts — the model gateway, the secret paths, the board rules — and the instance's
own OpenCode configuration (the server config, the terminal config, the profiles, the themes and
the quota panel's settings) live in the `config` repository that installs this one.

The skills are centralised here, including the ones that name the board, a homelab or a stream.
A private customisation is a wrapper skill in the instance overlay, and a project loads only the
extra skills its own `skills` array lists.

Some skills still carry this instance's paths and board names; they are migrated as they are, and
templating them is tracked on the board.

## What is here

| path | what it holds |
|---|---|
| `AGENTS.md` | the standing rules, read at the start of every session |
| `skills/` | the skills, including the ones that name the board, a homelab or a stream |
| `vendor/` | pinned upstream skills as submodules: `modern-web-guidance` (GoogleChrome, Apache-2.0) and `security-audit` (Cloudflare, MIT) |
| `plugins/` | `verify`, `worktree-guard` and `diff-secret-guard` |
| `commands/` | the slash commands |
| `bin/ruff-gate` | the formatter gate the config references |
| `bin/git-credential-github` | the git credential helper for `github.com`: prints the token from the environment, fails loudly when it is unset |

The OpenCode configuration files are not here. `opencode.jsonc`, `opencode-mem.jsonc`, `cli.json`,
the profiles, the themes and `opencode-quota/settings.jsonc` belong to the instance, so `config`
owns them.

It is installed at a pinned tag by `config`'s `./setup`. The live `~/.config/opencode` directory and
the instance's own configuration files are `config`'s, not this repository's; this repository
supplies only the shareable files listed above.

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
`config/vendor/agent-stack`, links or copies the shareable files into its own `opencode/` directory,
and supplies the machine's own OpenCode configuration — `opencode.jsonc`, `cli.json`,
`opencode-mem.jsonc`, `profiles/`, `themes/` and `opencode-quota/` — from that directory. OpenCode
reads the merged result from `~/.config/opencode`, so a shared rule and a host fact never share a
file.
