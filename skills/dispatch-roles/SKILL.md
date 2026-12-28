---
name: dispatch-roles
description: Use when a workflow hands a step to a subagent, when a role must be run on a harness whose tool names differ, or when a step cannot be dispatched at all — the action vocabulary, the role table, the pointer rule and the native-mode fallback.
---

# Dispatch roles

This skill is the seam between a workflow and the harness underneath it. A workflow says **dispatch
the `implementer`**; this page says what that means here, and what to do when it means nothing.

## The action vocabulary

A skill or a workflow uses these verbs and nothing else. It never names a tool.

| action | what it means |
|---|---|
| read a file | open a path and take its contents |
| create a file | write a new path |
| edit a file | change part of an existing path |
| run a shell command | execute a command line in its working directory, never with a `cd` prefix |
| search file contents | find a string across paths |
| find files by name | match paths by a pattern |
| fetch a URL | download one address |
| search the web | run a query against the open web |
| load a skill | open a `SKILL.md` and follow it |
| create a todo | write down the steps of a longer task |
| dispatch a role | start the role named in the prompt, on the harness |
| ask the human a question | stop and ask, rather than guess |

Every harness calls these something else. The translation — the exact name, the fields, the
permission grammar — is in `adapters/<harness>.md`, one page per harness, and that page is the
authority. This page never repeats it: two tables that both translate would disagree eventually, and
the reader would have no way to know which ran.

## The role table

A role is a subagent whose contract is written once in its page. Read
`references/explore.md`, `references/general.md`, `references/axis-reader.md`,
`references/implementer.md`, `references/reviewer.md`, `references/auditor.md`,
`references/implementer-deep.md`, `references/reviewer-deep.md` or
`references/critic.md` when a workflow dispatches that role or you review its contract; the body
lives there and nowhere else.

| role | tier | returns |
|---|---|---|
| `explore` | cheap | answers, with file and line references |
| `general` | cheap | a mechanical change, done |
| `axis-reader` | cheap | one hardening-pass lens: findings, what it did not read, cards to file |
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

> running inline — this procedure works better with subagents

Then do the step yourself in this session, keeping the order, the gates and the report. Signal,
never stop. A role that is never dispatched still behaves: its own page points here in one
line. When a step names a skill that is not installed here, the same rule applies — run the step on
its prompt and say which skill was missing.
