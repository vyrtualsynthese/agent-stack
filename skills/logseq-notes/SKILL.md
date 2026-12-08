---
name: Logseq Notes
description: Use when the user asks you to check their Logseq notes for project context, past decisions, trade-offs, or background on the task at hand
---

# Logseq Notes

Read-only access to the user's personal Logseq graph, used as project context.

**Graph root:** the instance's Logseq graph, Syncthing-synced from Windows, so it sits in that
account's home under `Documents/logseq` (`C:\Users\<user>\Documents\logseq`). `<user>` is the
instance's Windows account, not a fact this shared skill carries, so ask Windows for the home rather
than spelling it out, once per session, and keep the root in `$G`:

```sh
WINHOME=$(wslpath "$(cmd.exe /c 'echo %USERPROFILE%' 2>/dev/null | tr -d '\r')" 2>/dev/null)
G="$WINHOME/Documents/logseq"
test -d "$G" || echo "graph not found — check WSL interop, or ask which Windows account holds it"
```

On a host that is not WSL, `~/Documents/logseq` is the same folder.

## Read only

The graph is the user's PKM. Never edit, "fix", move or delete anything in it — a deny policy blocks it, and a blocked attempt only wastes a step. If a note looks wrong or stale, say so and let the user change it.

## Layout

- `pages/<Name>.md` — `___` is `/`: `Homelab___Projects___Syncthing.md` is `[[Homelab/Projects/Syncthing]]`
- `journals/YYYY_MM_DD.md` — daily notes; most project history lives here
- Skip entirely: `assets/` (4.5 MB of screenshots), `logseq/`, `_.stversions/`, `*.sync-conflict-*`, `draws/`, `whiteboards/`

## Find the project's namespace

Match the repo or project name case-insensitively — the notes are inconsistent, and `Homelab`, `homelab`, `numspot`, `Numspot` are the same page to Logseq but different strings to grep:

```sh
rg -il --glob '!assets/**' --glob '!_.stversions/**' --glob '!logseq/**' 'homelab' "$G/pages"
```

If nothing matches, say so and ask which namespace covers the project. Do not substitute a nearby page.

## Read in this order

1. **Namespace pages**, root first (`Homelab.md`) then the children it links to. They are short — a project's pages are usually 1–25 KB in total.
2. **Pages that mention it** (cross-references like `k3s.md`, `Traefik.md`). Open only those whose snippet is actually about this project.
3. **Journals, densest and newest first** — never `cat` a whole journal:

```sh
rg -i -c 'homelab' "$G/journals" | sort -t: -k2 -nr | head
rg -i -n -B2 -A6 'homelab' "$G/journals/2023_12_24.md"
```

`-B2 -A6` keeps a nested bullet's parent with the hit; a bare matching line usually means nothing on its own.

## Reading the format

Bullets nest — indentation is hierarchy. `[[Page]]` is a page reference, `#tag` a tag, `key:: value` a property, `TODO/DOING/DONE` a status, `((uuid))` a block ref. Notes mix French and English: read both, quote the original, answer in the user's language.

## Reporting

Cite the source of each claim (`Homelab/Architecture`, `journal 2023_12_24`) so the user can check it. Keep their wording for decisions rather than paraphrasing. If the notes are silent or stale, say that plainly — never fill the gap with what such a setup "usually" does.
