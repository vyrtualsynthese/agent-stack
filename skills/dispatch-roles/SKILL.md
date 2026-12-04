---
name: dispatch-roles
description: Use when a workflow hands a step to a subagent, when a role must be run on a harness whose tool names differ, or when a step cannot be dispatched at all — the action vocabulary, the role table, the pointer rule and the native-mode fallback.
---

# Dispatch roles

This skill is the seam between a workflow and the harness underneath it. A workflow says **dispatch
the `implementer`**; this page says what that means here, and what to do when it means nothing.

## The action vocabulary

A skill or a workflow uses these verbs and nothing else. It never names a tool.

| action | OpenCode | Claude Code | Codex | the rest |
|---|---|---|---|---|
| read a file | `read` | `Read` | `read_file` | see the adapter page |
| create a file | `write` | `Write` | `write_file` | see the adapter page |
| edit a file | `edit` | `Edit` | `apply_patch` | see the adapter page |
| run a shell command | `shell` | `Bash` | `shell` | see the adapter page |
| search file contents | `grep` | `Grep` | `search` | see the adapter page |
| find files by name | `glob` | `Glob` | `search` | see the adapter page |
| fetch a URL | `webfetch` | `WebFetch` | `web_fetch` | see the adapter page |
| search the web | `websearch` | `WebSearch` | `web_search` | see the adapter page |
| load a skill | the `skill` tool | the `Skill` tool | read its `SKILL.md` | see the adapter page |
| create a todo | the todo tool | `TodoWrite` | the plan file | see the adapter page |
| dispatch a role | the `subagent` tool | the `Agent` tool | `spawn_agent` | see the adapter page |
| ask the human a question | the `question` tool | plain text | plain text | plain text |

The per-harness detail — exact paths, field names, the permission grammar and the install — is in
`adapters/<harness>.md`. This table is the index; the adapter is the authority.

## The role table

A role is a subagent whose contract is written once, in `references/<role>.md`. The body lives
there and nowhere else.

| role | tier | returns |
|---|---|---|
| `explore` | cheap | answers, with file and line references |
| `general` | cheap | a mechanical change, done |
| `axis-reader` | cheap | one hardening axis: findings, what it did not read, cards to file |
| `implementer` | standard | one commit and the tests it ran |
| `reviewer` | standard | findings by severity, with file and line |
| `auditor` | standard | surfaces, controls, candidates, not read |
| `implementer-deep` | strong | the same as `implementer`, after three failed rounds |
| `reviewer-deep` | strong | a whole-branch verdict |
| `critic` | most-capable | a coverage critique and a verified candidate list |

`tier` is documentation: the model behind it is the instance's, set in its `opencode.jsonc` by id.

## The pointer rule

An agent file for any harness is a header plus one line:

```markdown
Load the `dispatch-roles` skill and follow its `<role>` reference. You are that role.
```

It never carries the role's instructions. Two copies of a role body mean one of them is stale, and
nobody can tell which one ran.

## One level only

OpenCode and Gemini CLI both refuse to let a subagent spawn another one, so a workflow never nests.
Every role carries `may-dispatch: false`; the session that runs the workflow does the dispatching.

## When there is no dispatcher

If the harness has no dispatch action, say once:

> running inline — this workflow works better with subagents

Then do the step yourself in this session, keeping the order, the gates and the report. Signal,
never stop. A role that is never dispatched still behaves: its own page repeats this fallback in one
line. When a step names a skill that is not installed here, the same rule applies — run the step on
its prompt and say which skill was missing.
