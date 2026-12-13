# The portable skill contract

Part of `skill-authoring`. This page is the file contract every client reads: the directory, the
frontmatter fields, the limits, and the parts a client is allowed to vary. It follows
[agentskills.io/specification](https://agentskills.io/specification); when the two disagree, the
specification wins and this page is the defect.

## Contents

- Layout
- Frontmatter
- Which parts vary per client
- The body: progressive disclosure
- Validation

## Layout

```
skill-name/
├── SKILL.md          # required: frontmatter + instructions
├── references/       # optional: read on demand
├── scripts/          # optional: run, not read
└── assets/           # optional: templates, schemas, static files
```

`SKILL.md` is the only required file. The directory name and the frontmatter `name` are the same
string.

## Frontmatter

| field | required | limit | what it carries |
|---|---|---|---|
| `name` | yes | 64 characters | lowercase letters, digits and hyphens; no leading, trailing or doubled hyphen; matches the directory |
| `description` | yes | 1,024 characters | what the skill does and when to use it — see `writing-skills` for why the "when" must not become a workflow summary |
| `license` | no | — | a licence name, or the name of a bundled licence file |
| `compatibility` | no | 500 characters | environment requirements: the product it targets, required packages, network access |
| `metadata` | no | — | a map of string to string, for a client to store what the spec does not define; use a prefixed key to avoid collisions |
| `allowed-tools` | no | — | a space-separated list of pre-approved tools; **experimental and per-client** |

Two consequences:

- A skill that only works on one product is not portable. Say so in `compatibility`, and name the
  fallback in the body: "if your client cannot dispatch a role, do the step in this session."
- Never build the only path through `allowed-tools`. A client that ignores the field still has to be
  able to follow the skill; the field is a convenience, not a permission.

Third person describes the skill, not the reader: "Use when…" and "Extracts…" both pass; "I can help
you…" does not.

## Which parts vary per client

The specification fixes the files, not the runtime. Assume nothing about:

- **When the body is loaded.** Metadata at startup is the norm, but a client may load a whole skill
  eagerly, or load nothing.
- **Whether bundled files can be read.** A filesystem tool can read `references/`; a client that
  pastes only `SKILL.md` cannot. This is why the body stands alone.
- **Whether scripts can run.** An `scripts/` entry is a shell command to most clients and a dead path
  to a client with no execution.
- **Tool names.** `read a file` is `Read`, `read`, or a file API. That translation belongs to the
  harness page, not to the skill. The rule is about the verb the body instructs, not the word:
  "read the file" names an action, while "call `Read`" or "use the subagent tool" names a harness.
- **How a skill is installed.** A directory, a paste, a plugin, a flag.

An MCP tool is named fully qualified — `ServerName:tool_name` — and only as an example beside the
action it performs. The action is what the skill depends on.

## The body: progressive disclosure

| layer | cost | what belongs there |
|---|---|---|
| metadata | about 100 tokens per skill, always loaded | `name` and `description` |
| body | recommended under 5,000 tokens, under 500 lines | the procedure, the gotchas, the decision points |
| references | zero until read | API detail, schemas, long examples, per-domain splits |

- **One level deep.** Every reference links from `SKILL.md`. A reference that links to a third file
  is read partially and unreliably.
- **Name for the content.** `references/form-validation.md`, never `references/doc2.md`.
- **Table of contents** at the top of any reference past about 100 lines, so a partial read still
  shows the scope.
- **Domain splits.** A skill covering several datasets or areas puts each in its own reference, so
  one task loads one file.

## Validation

The reference library checks the frontmatter and the naming rules:

```bash
skills-ref validate ./my-skill
```

It does not check the body, the description's triggering, or whether anyone can follow the skill.
Those are the evals in [evals.md](evals.md), and the baseline `writing-skills` describes.
