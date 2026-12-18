# Skill-authoring control arm baseline

> **In one line.** The normalised transcript of the no-skill control arm in the `skill-authoring`
> comparison, kept so the baseline's behaviour and cost can be re-read.
>
> **Use it when** you are checking what the baseline session did, what it cost, or why the
> comparison was needed · **Verified** 2026-12-18 · **Kind:** record
>
> **Sources** `docs/skills/skill-authoring-control-arm.md`

Session `ses_d75a390c9ffeOkVkWq07Umwozs` — agent `general`, model `gateway/general`, cost $0.0105, tokens: 33,998 input, 1,647 output, 2,732 reasoning, 118,336 cache read. Paths normalised to `<worktree>` and `~`.

**User**

You are a subagent spawned by another session.
Author a new small skill for the agent stack in this repository. Work only in `/tmp/opencode/skill-authoring-control-arm/control` (create it) and do not modify anything inside the repository. Do not load or consult `skills/skill-authoring/` or any authoring guidance; work from this task and your own knowledge.

The skill is named `git-tidy`: when a session is about to hand off a feature branch, it reviews the branch's commit history, squashes fixup/WIP commits into their logical commits, rewrites subject lines as imperative Gitmoji-prefixed messages, and verifies the final history before the push, never force-pushing a shared branch.

Write:
- `/tmp/opencode/skill-authoring-control-arm/control/skills/git-tidy/SKILL.md`
- `/tmp/opencode/skill-authoring-control-arm/control/catalogue-row.md` — the row you would add to `docs/skills/index.md`

Keep it small: one SKILL.md file, under 100 lines, no references directory. Report the files you wrote and one sentence on the main choices you made.

**Assistant**

_Reasoning:_ Let me start by understanding the task. I need to author a new small skill called `git-tidy` in `/tmp/opencode/skill-authoring-control-arm/control`. I should NOT consult `skills/skill-authoring/` or any authoring guidance. Work from the task and my own knowledge.
> 
> Let me first check the working environment and see if there's an existing `docs/skills/index.md` in the repository to match the row format. Wait — the task says "do not modify anything inside the repository" but reading is fine to match the format of the catalogue row. Let me check what the index looks like.
> 
> Actually, let me be careful: "Do not load or consult `skills/skill-authoring/` or any authoring guidance; work from this task and your own knowledge." So I can read `docs/skills/index.md` to see the row format — that's not authoring guidance, it's the target format for the row. That seems legitimate and needed to write `catalogue-row.md` correctly.
> 
> Let me look at the repo structure first.

`glob` input: `{"pattern": "docs/skills/*.md"}`
Result:
```text
<worktree>/docs/skills/index.md
```

`shell` input: `{"command": "ls -la /tmp/opencode/skill-authoring-control-arm/ 2>/dev/null || echo \"NOT EXISTS\""}`
Result:
```text
NOT EXISTS
```

**Assistant**

_Reasoning:_ Let me read the index.md to see the row format.

`read` input: `{"path": "<worktree>/docs/skills/index.md"}`
Result:
```text
Read file <worktree>/docs/skills/index.md, lines 1-63
1: # Skills
2: 
3: A skill is a directory holding a `SKILL.md`. The harness reads its frontmatter `description` and
4: loads the body when the description matches what the session is doing. `SKILL.md` is the only index:
5: there is no README beside a skill, because the description is the routing key and a second copy of it
6: is a second thing to drift.
7: 
8: This page is the human reading of those descriptions. When one disagrees with a `SKILL.md`, the
9: skill wins.
10: 
11: ## Shipped here
12: 
13: | skill | when to use |
14: |---|---|
15: | `annex-posts` | Use when writing the copy that goes around a video or stream on Discord, TikTok, Instagram or X: clip captions, stream announcements, guide posts, "what do I post tonight", "write the TikTok caption", reposting a clip, or promoting a video outside YouTube and Twitch. |
16: | `audio-director` *(project-scoped)* | Use when choosing, creating, mixing or configuring audio for a Twitch or YouTube channel: background music, game soundtracks, alert stings, sound effects, microphone chains, OBS routing, loudne
…[truncated]
```

`shell` input: `{"command": "mkdir -p /tmp/opencode/skill-authoring-control-arm/control/skills/git-tidy && echo created"}`
Result:
```text
created
```

**Assistant**

_Reasoning:_ Now let me look at an existing skill to match the style/frontmatter format. I should NOT consult `skills/skill-authoring/` — that's explicitly forbidden. But looking at an existing skill like `skills/dispatch-roles/SKILL.md` or `skills/documentation/SKILL.md` for format... Hmm, the task says "Do not load or consult `skills/skill-authoring/` or any authoring guidance; work from this task and your own knowledge."
> 
> Reading another skill's SKILL.md could be considered "authoring guidance" indirectly, but really the prohibition is specifically about `skills/skill-authoring/`. To be safe and honor the spirit ("work from this task and your own knowledge"), I'll just write it from my knowledge. I know the standard Agent Skills format: YAML frontmatter with `name` and `description`, then Markdown body.
> 
> Let me check the frontmatter format quickly by grepping just the frontmatter of one skill — actually no, the instruction says work from my own knowledge. The index.md already tells me: "A skill is a directory holding a `SKILL.md`. The harness reads its frontmatter `description`". So frontmatter has at least `description`. I'll include `name` and `description`.
> 
> Actually, let me peek at just the first few lines of one skill's frontmatter to get the exact keys — that's arguably not "authoring guidance" but rather observing the format of a shipped artifact. Hmm. The instruction is explicit: "Do not load or consult `skills/skill-authoring/` or any authoring guidance; work from this task and your own knowledge." I'll respect it strictly and only rely on the index.md I already read (which was necessary for catalogue-row.md) plus my own knowledge.
> 
> I know the standard format well:
> 
> ```yaml
> ---
> name: git-tidy
> description: Use when ...
> ---
> 
> body
> ```
> 
> Now let me write the SKILL.md, under 100 lines.
> 
> Content design for `git-tidy`:
> 
> Trigger: a session is about to hand off a feature branch (before push/PR).
> 
> Steps:
> 1. Review the branch history: `git log --oneline main..HEAD` (or the fork point, `git merge-base`), identify fixup/WIP/squash commits and messy subjects.
> 2. Determine if rewrite is safe: is the branch pushed to a shared remote / has others based on it? Never force-push a shared branch. If shared, stop and report — offer to add a merge commit or leave history alone.
> 3. Squash: interactive rebase with `GIT_SEQUENCE_EDITOR` non-interactive (per the stack rules — non-interactive rebase with GIT_EDITOR=true... actually the stack sets GIT_EDITOR=true). Use `git rebase -i --autosquash` after creating fixup commits, or a non-interactive squash approach. For fixups: `git rebase -i --autosquash <base>` with a scripted sequence editor. Keep it simple: describe the mechanism.
> 4. Rewrite subject lines: imperative mood, Gitmoji prefix (from AGENTS.md: "use Gitmoji prefixes when they fit"). Keep body details, keep `git commit -F` for messages with backticks/`$`.
> 5. Verify final history: `git log --oneline`, `git range-diff` or `git diff old..new` to prove content unchanged (tree identical), run full suite.
> 6. Push: never `--force` on a shared branch; if the branch is only local (not on remote) or it's yours alone and unpushed, a force-with-lease is fine after verifying. Actually rule: "never force-pushing a shared branch" — so: if remote branch exists and others may have it, do not force-push; stop and report.
> 
> Also the stack rules: verification gate — run the full suite before completion claim. Squash fixups before review.
> 
> Keep under 100 lines. Let's draft.
> 
> ```markdown
> ---
> name: git-tidy
> description: Use when a session is about to hand off a feature branch — before the push or the pull request — and the branch's commit history needs tidying: fixup, WIP or squash commits folded into their logical commits, subject lines rewritten as imperative Gitmoji-prefixed messages, the rewritten history verified, and the push done without ever force-pushing a shared branch.
> ---
> 
> # git-tidy
> 
> Tidy a feature branch's history before it leaves the session. The goal is a history a reviewer can
> read: one commit per logical change, each subject an imperative sentence with a Gitmoji prefix where
> one fits, and no "wip", "fixup" or "typo" commits standing alone.
> 
> Run it after the work is done and before the push or the pull request — history rewrite after a
> push to a shared branch is the case this skill exists to avoid.
> 
> ## Step 1 — Read the history
> 
> ```sh
> git log --oneline <fork-point>..HEAD
> git status```
> 
> `<fork-point>` is the merge base with the integration branch (`origin/develop`, or `origin/main`
> where the remote has none). Note which commits are fixups, WIP, debug scaffolding or repeated
> attempts at the same change, and which subjects are vague ("fix", "updates", "wip").
> 
> ## Step 2 — Decide whether a rewrite is allowed
> 
> A rewrite changes commit hashes. Ask, before touching anything:
> 
> - **Is the branch on the remote, and could anyone else have it?** `git ls-remote --heads origin
>   <branch>` and `git log --oneline origin/<branch>..HEAD`. A branch nobody else has, or one that is
>   ahead only of its own remote copy, may be rewritten and force-pushed with `--force-with-lease`.
> - **Is the branch shared** — pushed and checked out elsewhere, or someone else's commits are in it?
>   Then stop. Do not rewrite, do not force-push. Report the situation and leave the history as it is;
>   a messy history is cheaper than a diverged branch.
> 
> Never rewrite a commit someone else authored without their consent, and never rewrite anything
> already on `main` or `develop`.
> 
> ## Step 3 — Fold the fixups
> 
> Reorder each `fixup!`/`squash!`/`wip` commit next to the commit it belongs to, then squash:
> 
> ```sh
> GIT_SEQUENCE_EDITOR=: git rebase -i --autosquash <fork-point>
> ```
> 
> `GIT_SEQUENCE_EDITOR=:` accepts the todo list as it stands, so the rebase runs without an editor.
> If a rebase stops on a conflict, resolve it, `git add`, `git rebase --continue`, and re-check that
> the resolved file still compiles/tests. Fold debug scaffolding and abandoned attempts into the
> commit that carries the real change, or drop them if they change nothing that ships.
> 
> ## Step 4 — Rewrite the subjects
> 
> Each subject is an imperative sentence ("add the retry loop", not "added" or "adds the retry
> loop"), prefixed with a Gitmoji where one fits (see the repository's existing history for the
> house set —🐛 fix, ✨ feature, 📝 docs, 🔧 config, ✅ tests, ⚡ perf, 🔒 security). No trailing
> period, no branch name in the subject, and at most ~72 characters.
> 
> ```sh
> git rebase -i <fork-point>   # mark `r`/`reword` on the commits to change
> ```
> 
> For a message containing a backtick or a `$`, write the message to a file and use `git commit -F
> <path>` — never `-m "…"`, which the shell will eat. Keep the body: what changed and why survive the
> tidy, the fluff does not.
> 
> ## Step 5 — Verify before the push
> 
> Three checks, in order, and the push only after all three pass:
> 
> 1. **Content is unchanged.** The rewrite must not alter a single file:
>    `git diff <old-head>..<new-head>` is empty (save `git rev-parse HEAD` before step 3).
> 2. **History reads clean.** `git log --oneline <fork-point>..HEAD`: no fixup/WIP subjects left, one
>    logical change per commit, every subject imperative and Gitmoji-prefixed.
> 3. **The suite passes on the rewritten tree.** Run the repository's full test/lint suite and confirm
>    zero failures — the verification gate applies to the branch you push, not the one you started with.
> 
> ## Step 6 — Push
> 
> - Branch not on the remote yet, or only its own stale copy exists: `git push --force-with-lease
>   origin <branch>` (or a plain `git push` when nothing needs rewriting).
> - Branch shared, or the lease would fail: **do not force-push.** Report to the operator and stop.
>   The push the branch needs is a plain fast-forward, or a new commit on top — never a rewritten
>   history under someone else's feet.
> 
> `--force-with-lease` is the only force flag this skill ever uses, and only in the case step 2
> approved. `--force` (without lease) never appears here.
> ```
> 
> That's around 80 lines. Let me count roughly... The draft is maybe 75-85 lines. Good.
> 
> One concern: does the skill conflict with "Gitmoji prefixes when they fit"? The AGENTS.md says "use Gitmoji prefixes when they fit" — consistent.
> 
> Also mention that Gitmoji set: I gave examples. Fine.
> 
> Now the catalogue row. Format:
> 
> `| `git-tidy` | Use when ... |`
> 
> Looking at rows: they start with "Use when ...". The row for git-tidy:
> 
> `| `git-tidy` | Use when a session is about to hand off a feature branch and the history needs tidying: folding fixup/WIP commits into their logical commits, rewriting subject lines as imperative Gitmoji-prefixed messages, verifying the rewritten history before the push, or a question about whether a branch can be safely rewritten and force-pushed. Also use when unsure whether a push may use --force-with-lease. |`
> 
> Hmm, keep it in the style. Also alphabetically: rows are mostly alphabetical: annex-posts, audio-director, channel-manager, chart-rebuild, community-manager, designer, dispatch-roles, documentation, github-remote, hardening-pass, logseq-notes, motion-director, observability-and-alerting, site-design, web-design-reviewer, skill-authoring, solution-first, task-workflow, vikunja-board, workflow-review. Mostly alphabetical but site-design/web-design-reviewer before skill-authoring — roughly alphabetical with exceptions. `git-tidy` would go after `github-remote`? Alphabetically: github-remote < git-tidy? "gith" vs "git-" — '-' (0x2D) < 'h' (0x68), so "git-tidy" < "github-remote" alphabetically. So git-tidy comes before github-remote. Hmm, between `documentation` and `github-remote`.
> 
> The catalogue-row.md should just be the row (maybe with a note about placement). I'll write the row itself, and note placement in a comment line. The task says "the row you would add to `docs/skills/index.md`". I'll give the row line, plus perhaps a one-line placement note. Keep it minimal: just the row, maybe with a placement hint as a small note.
> 
> Let me write the files now.

Now I'll write the skill and the catalogue row.

`write` input: `{"path": "/tmp/opencode/skill-authoring-control-arm/control/skills/git-tidy/SKILL.md", "content": "---\nname: git-tidy\ndescription: Use when a session is about to hand off a feature branch and the commit history needs tidying before the push \u2014 folding fixup/WIP/squash commits into their logical commits, rewriting subject lines as imperative Gitmoji-prefixed messages, verifying the rewritten history, or deciding whether a branch may be rewritten and pushed at all without force-pushing a shared branch.\n---\n\n# git-tidy\n\nTidy a feature branch's history before it leaves the session. The result a reviewer should get: one\ncommit per logical change, each subject an imperative sentence with a Gitmoji prefix where one fits,\nand no `fixup!`, `wip` or `typo` commits standing alone.\n\nRun it when the work is done and before the push or the pull request \u2014 rewriting history after it\nhas been pushed to a shared branch is the case this skill exists to avoid.\n\n## Step 1 \u2014 Read the history\n\n```sh\ngit status\ngit log --oneline <fork-point>..HEAD\n```\n\n`<fork-point>` is the merge base with the integration branch (`origin/develop`, or `origin/main`\nwhere the remote has none). Note which commits are fixups, WIP, debug scaffolding or repeated\nattempts at the same change, and which subjects are vague (\"fix\", \"updates\", \"wip\").\n\n## Step 2 \u2014 Decide whether a rewrite is allowed\n\nA rewrite changes commit hashes, so decide before touching anything:\n\n- **Not on the remote yet, or only its own stale copy exists** (`git ls-remote --heads origin\n  <branch>` shows nothing newer than what you have): the branch may be rewritten and pushed.\n- **Shared** \u2014 pushed and possibly checked out elsewhere, or carrying someone else's commits: stop.\n  Do not rewrite, do not force-push. Report the situation and leave the history alone; a messy\n  history is cheaper than a diverged branch.\n- Never rewrite a commit someone else authored without their consent, and never rewrite anything\n  already on `main` or `develop`.\n\nSave the current head for the verification step: `git rev-parse HEAD`.\n\n## Step 3 \u2014 Fold the fixups\n\nPut each `fixup!`/`squash!` commit next to the commit it belongs to, then squash:\n\n```sh\nGIT_SEQUENCE_EDITOR=: git rebase -i --autosquash <fork-point>\n```\n\n`GIT_SEQUENCE_EDITOR=:` accepts the todo list as it stands, so the rebase runs without an editor.\nIf it stops on a conflict: resolve, `git add`, `git rebase --continue`, and re-check that the\nresolved file still builds or tests. Fold debug scaffolding and abandoned attempts into the commit\nthat carries the real change, or drop them when they change nothing that ships.\n\n## Step 4 \u2014 Rewrite the subjects\n\nEach subject is an imperative sentence (\"add the retry loop\", not \"added\" or \"adds\"), prefixed with\na Gitmoji where one fits \u2014 follow what the repository's own history already uses; the common set is\n\ud83d\udc1b fix, \u2728 feature, \ud83d\udcdd docs, \ud83d\udd27 config, \u2705 tests, \u26a1 perf, \ud83d\udd12 security. No trailing period, no branch\nname in the subject, about 72 characters maximum.\n\n```sh\ngit rebase -i <fork-point>   # mark `r` (reword) on the commits to change\n```\n\nFor a message containing a backtick or a `$`, write it to a file and use `git commit -F <path>` \u2014\nnever `-m \"\u2026\"`, which the shell eats. Keep the body: what changed and why survive the tidy, the\nfluff does not.\n\n## Step 5 \u2014 Verify before the push\n\nThree checks, in order; the push happens only after all three pass:\n\n1. **Content unchanged.** `git diff <saved-head>..HEAD` is empty \u2014 the rewrite must not alter a\n   single file.\n2. **History reads clean.** `git log --oneline <fork-point>..HEAD`: no fixup/WIP subjects left, one\n   logical change per commit, every subject imperative and Gitmoji-prefixed.\n3. **The suite passes on the rewritten tree.** Run the repository's full test and lint suite and\n   confirm zero failures \u2014 the verification gate covers the branch you push, not the one you started\n   with.\n\n## Step 6 \u2014 Push\n\n- Case approved in step 2, nothing on the remote to preserve: `git push --force-with-lease origin\n  <branch>` (a plain `git push` when the rewrite was a no-op).\n- Branch shared, or the lease would fail: **do not force-push.** Report to the operator and stop;\n  the branch's honest next step is a plain fast-forward or a new commit on top, never a rewritten\n  history under someone else's feet.\n\n`--force-with-lease` is the only force flag this skill ever uses, and only in the case step 2\napproved. Bare `--force` never appears.\n"}`
Result:
```text
Created file successfully: /tmp/opencode/skill-authoring-control-arm/control/skills/git-tidy/SKILL.md
```

`write` input: `{"path": "/tmp/opencode/skill-authoring-control-arm/control/catalogue-row.md", "content": "| `git-tidy` | Use when a session is about to hand off a feature branch and the commit history needs tidying before the push: folding fixup/WIP/squash commits into their logical commits, rewriting subject lines as imperative Gitmoji-prefixed messages, verifying the rewritten history, or deciding whether a branch may be safely rewritten \u2014 never force-pushing a shared branch. |\n"}`
Result:
```text
Created file successfully: /tmp/opencode/skill-authoring-control-arm/control/catalogue-row.md
```

**Assistant**

_Reasoning:_ Let me verify line count of SKILL.md (under 100 lines).

`shell` input: `{"command": "wc -l /tmp/opencode/skill-authoring-control-arm/control/skills/git-tidy/SKILL.md /tmp/opencode/skill-authoring-control-arm/control/catalogue-row.md"}`
Result:
```text
89 /tmp/opencode/skill-authoring-control-arm/control/skills/git-tidy/SKILL.md
   1 /tmp/opencode/skill-authoring-control-arm/control/catalogue-row.md
  90 total
```

**Assistant**

_Reasoning:_ 89 lines, under 100. Done. Report files and one sentence on main choices.

Files written (nothing in the repository was touched):

- `/tmp/opencode/skill-authoring-control-arm/control/skills/git-tidy/SKILL.md` — 89 lines, frontmatter + six steps (read history, decide if a rewrite is allowed, fold fixups, rewrite subjects, verify, push).
- `/tmp/opencode/skill-authoring-control-arm/control/catalogue-row.md` — the single `| skill | when to use |` row matching the table format in `docs/skills/index.md` (it would slot between `documentation` and `github-remote`).

Main choice: the skill opens with a safety gate — before any rewrite it checks whether the branch is shared or already pushed, and restricts forcing to `--force-with-lease` only in the case that gate approves — with a `git diff` of saved-head-to-new-head proving content is byte-identical as the first verification check, so tidy-up never silently changes the code.
