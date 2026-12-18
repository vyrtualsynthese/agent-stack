# Procedures

> **In one line.** The map of procedure skills and their pages, their shared terms, and where the
> gate, role and instance-step rules live.
>
> **Use it when** you are choosing a procedure, looking for the page that owns a step or gate, or
> checking why a page under this directory is not itself a procedure · **Verified** 2026-12-18 ·
> **Kind:** reference
>
> **Sources** `docs/workflows/`, `skills/dispatch-roles/SKILL.md`,
> `skills/skill-authoring/SKILL.md`

A procedure is the order a piece of work takes: which step runs when, which role does it, the skill
that step loads, and the gate that lets the next one start. A procedure page describes a procedure
skill: it carries the step table and the flow graph, never the prompt text — that lives in the skill
the step names, once.

| term | means |
|---|---|
| **procedure skill** | a skill whose body is an order: it hands each step to another skill, names the role that runs it, and states the gate between steps |
| **procedure page** | the page under `docs/workflows/` that describes a procedure skill |
| **step** | one entry in the order, with the skill it loads, the artefact it produces, the gate and the role |
| **role** | a subagent with a written contract, loaded through `dispatch-roles` |
| **gate** | what lets the next step start: prose, a result check, or the tool's refusal |
| **recipe skill** | a reference skill holding a tool's exact calls, auth and gotchas |

A page is written only when the skill passes the four-part test in
`skills/skill-authoring/SKILL.md`; the test's four parts are not repeated here.

The human's process is where a procedure's checkpoints come from — the backlog order, the work-in-progress
limit, the definition of done, the review, the retrospective. A procedure names the artefact it consumes
and points at where that process already refuses something; it never restates a ceremony of its own.

Every page opens with the same rule:

> **Capability check.** Dispatch a role when this harness has one. When it does not, say once
> "running inline — this procedure works better with subagents", then do each step yourself in this
> session, keeping the order, the gates and the report.

## The procedures

| procedure | what it does | owned by |
|---|---|---|
| [Hardening pass](hardening-pass.md) | triages a repository's backlog, reads it through lenses, files cards; changes no code | `hardening-pass` skill |
| [Task workflow](task-workflow.md) | takes one card from read to handover | `task-workflow` skill, the board |
| [Coding spine](coding-spine.md) | brainstorm, plan, build, review, verify, finish | superpowers |
| [Skill authoring](skill-authoring.md) | writes a plain skill or a procedure, evidence first | the `skill-authoring` skill |

## Gates

A skill cannot refuse a step; only the harness can. [Gates](gates.md) says what a gate must refuse,
how it should fail, and why the code that enforces a rule lives with each instance rather than here.

## Where a role's contract lives

The contract is `skills/dispatch-roles/references/<role>.md`, loaded through the `dispatch-roles`
skill. The procedure names the role; the harness says how to start one. A procedure never nests: the
session that runs it does every dispatch, and the role it starts does the work inline.

## Instance steps

Some steps are the instance's, not this repository's: claiming a card, moving it, writing the memory
summary, opening the pull request. They are marked **instance** below and link to the instance's
`AGENTS.md`, which owns them. This repository ships the skills; it does not ship the board.
