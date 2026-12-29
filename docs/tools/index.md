# Tools

> **In one line.** The commands this repository ships, what each one does, and the rules a session
> follows when running them.
>
> **Use it when** you are looking for a shipped command, checking where `vjk` comes from, or changing
> its interface · **Verified** 2026-12-24 · **Kind:** reference
>
> **Sources** `bin/vjk`, `tests/test_vjk.py`

The skills here call their commands from `PATH`. The commands themselves live in `bin/`, so an
instance that pins this repository gets the code beside the rules that describe it.

## `vjk`

`bin/vjk` is the thin Vikunja REST v2 transport. It knows HTTP and the bot token; the paths, the
request bodies and the workflow contract live in the [`vikunja-board`](../../skills/vikunja-board/SKILL.md)
skill.

```bash
vjk METHOD PATH [--data DATA] [--header 'Name: Value']... \
                [--content-type TYPE] [--timeout SECONDS]
```

| part | meaning |
|---|---|
| `METHOD` | one of `GET`, `POST`, `PUT`, `PATCH`, `DELETE` |
| `PATH` | appended to the API base URL, leading `/` optional |
| `--data`, `-d` | request body: literal JSON, `-` for stdin, or `@FILE` (a leading `~` is expanded) |
| `--header`, `-H` | extra header as `Name: Value`; may repeat |
| `--content-type`, `-t` | override the content type; `PATCH` defaults to `application/merge-patch+json`, every other method to `application/json` |
| `--timeout` | per-call timeout in seconds, default `30`, also set with `VIKUNJA_TIMEOUT` |

**Base URL.** `VIKUNJA_BASE` when set, otherwise `https://vikunja.kub.internal/api/v2`. The value
must be an `http` or `https` URL.

**Token.** `VIKUNJA_MCP_TOKEN` is the bot token. When it is unset, `vjk` reads only that key from the
file named by `BOARD_ENV` (default `~/.config/secrets/homelab.env`). It never uses
`VIKUNJA_API_TOKEN`, the operator's token. Never source the secrets file; let `vjk` read the one key.

**Exit codes.** `0` with the response body on stdout (empty for a `204`); `1` for an HTTP error, a
timeout or a network failure, with the status and body on stderr; `2` for bad arguments, a missing
token, a bad base URL or an unreadable `--data` file. No error prints a traceback. A reader that
closes the pipe early (`vjk … | head`) ends the command with `SIGPIPE`, the way `curl` and `grep` do.

**Redirects are refused.** A `3xx` answers as an error and the target is never called, so the bot
token cannot follow a redirect to another host. Use the canonical host (`vikunja.kub.internal`).

**Body from stdin.** `jq -Rs '{comment: .}' handover.md | vjk POST '/tasks/{id}/comments?format=markdown' --data -`
is the handover comment recipe.

## Test and lint

`tests/test_vjk.py` runs `vjk` against a local fake server: token and base resolution, argument
errors, exit codes, redirect refusal, `PATCH` content type, `--data -` and `@FILE`, timeouts, and the
env-scrub guard that derives the list of variables `vjk` reads from its source.

```bash
python3 -m unittest tests.test_vjk -v
uvx ruff@0.14.5 check bin/vjk
```
