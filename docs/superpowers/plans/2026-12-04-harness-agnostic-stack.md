# Harness-agnostic skills, roles and workflows — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the dispatch layer — one role reference per subagent, one Markdown pointer per harness, one adapter page per harness — plus the catalogue, workflow pages with flow graphs, and a two-audience README.

**Architecture:** Markdown only, no generator and no build step. A role body lives once in `skills/dispatch-roles/references/`; each harness gets an agent file that contains a header and one pointer line; each harness gets an adapter page carrying the verb table and the install. A single `node --test` file enforces the invariants that a human reviewer would otherwise have to remember.

**Tech Stack:** Markdown, Mermaid (rendered by GitHub), Node's built-in test runner (no dependencies).

**Spec:** `docs/superpowers/specs/2026-12-04-harness-agnostic-skills-design.md`

## Global Constraints

- No new runtime or dev dependency; no build step, no generated file, no `dist/`.
- Every file is Markdown except `tests/stack.test.mjs` and the one-line change to `package.json`.
- The action vocabulary is exactly: read a file, create a file, edit a file, run a shell command, search file contents, find files by name, fetch a URL, search the web, load a skill, create a todo, dispatch a role, ask the human a question.
- No skill body and no role body ever names a harness tool (`subagent`, `Agent`, `invoke_agent`, `spawn_agent`, `Task`).
- A role body has one home: `skills/dispatch-roles/references/<role>.md`. An agent file is a pointer.
- Role ids are lowercase and hyphenated and match their file name: `explore`, `general`, `implementer`, `implementer-deep`, `reviewer`, `reviewer-deep`, `auditor`, `critic`, `axis-reader`.
- No absolute personal path (`/home/…`, `~/projets/…`) inside `skills/` or `adapters/`.
- Pull requests target `main`. The branch is `feature/harness-agnostic-stack`.
- Full suite: `npm test` (which runs `node --test plugins/*/*.test.mjs tests/*.test.mjs`).

## Review Focus

- **A harness with no dispatch tool.** A workflow must print the native-mode line once and continue; a reader must not be told to stop.
- **A role a workflow names but no file defines.** A dispatch to `reviewer-deep` must resolve or the page is wrong.
- **A harness page claiming tier 1 without a test.** Unverified pages must say "unverified here" in the same page.
- **A personal path returning to a shared skill.** `annex-posts` is the live case; a copy-paste can bring it back.
- **A catalogue that lists a skill's old description.** The frontmatter is the routing key; the catalogue is a second reading of it and must not contradict it.

---

### Task 1: Test harness and the `dispatch-roles` skill

**Files:**
- Modify: `package.json` (the `test` script)
- Create: `tests/stack.test.mjs`
- Create: `skills/dispatch-roles/SKILL.md`

**Interfaces:**
- Produces: `readFrontmatter(file)` → `{ data, body }`; `ROOT`; `ROLES` (the nine ids). Later tasks import nothing — they add cases to this same file — but they rely on these names.

- [ ] **Step 1: Write the failing test**

```js
// tests/stack.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;

export function readFrontmatter(file) {
  const text = readFileSync(join(ROOT, file), "utf8");
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  assert.ok(m, `${file} has no frontmatter block`);
  const data = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^([a-z-]+):\s*(.*)$/);
    if (kv) data[kv[1]] = kv[2];
  }
  return { data, body: m[2] };
}

test("the dispatch-roles skill exists and names every action", () => {
  const { data, body } = readFrontmatter("skills/dispatch-roles/SKILL.md");
  assert.equal(data.name, "dispatch-roles");
  assert.match(data.description, /^Use when /);
  for (const verb of ["read a file", "run a shell command", "load a skill", "dispatch a role", "ask the human a question"]) {
    assert.ok(body.includes(verb), `missing action: ${verb}`);
  }
});
```

- [ ] **Step 2: Run the test and watch it fail**

Run: `node --test tests/stack.test.mjs`
Expected: FAIL — `ENOENT … skills/dispatch-roles/SKILL.md`

- [ ] **Step 3: Write `skills/dispatch-roles/SKILL.md`**

Frontmatter `name: dispatch-roles`, a `description` starting "Use when", and a body with: the action table (one row per verb, linking each to the adapter page that translates it), the role table (id, tier, what it returns), the native-mode block from the spec §6.5, the "one level only" rule, and the pointer rule ("an agent file for any harness is a header plus `Load the dispatch-roles skill and follow its <role> reference. You are that role.`"). Name no tool.

- [ ] **Step 4: Run the test to verify it passes**

Run: `node --test tests/stack.test.mjs`
Expected: PASS, 1 test.

- [ ] **Step 5: Commit**

```bash
git add package.json tests/stack.test.mjs skills/dispatch-roles/SKILL.md
git commit -m "✨ feat: add the dispatch-roles skill and its test harness"
```

---

### Task 2: The nine role references

**Files:**
- Create: `skills/dispatch-roles/references/{explore,general,implementer,implementer-deep,reviewer,reviewer-deep,auditor,critic,axis-reader}.md`
- Test: `tests/stack.test.mjs` (new case)

**Interfaces:**
- Consumes: `readFrontmatter`, `ROLES` goal from Task 1.
- Produces: the role ids listed in Global Constraints, each with frontmatter `name`, `description`, `tier`, `actions`, `returns`, `may-dispatch`.

- [ ] **Step 1: Write the failing test**

```js
const ROLES = ["explore","general","implementer","implementer-deep","reviewer","reviewer-deep","auditor","critic","axis-reader"];
const TIERS = ["cheap","standard","strong","most-capable"];

test("every role reference is complete and leaf-only", () => {
  for (const role of ROLES) {
    const { data, body } = readFrontmatter(`skills/dispatch-roles/references/${role}.md`);
    assert.equal(data.name, role);
    assert.ok(TIERS.includes(data.tier), `${role}: bad tier`);
    assert.equal(data["may-dispatch"], "false", `${role}: may not dispatch`);
    assert.ok(data.returns.length > 20, `${role}: returns is too thin`);
    assert.match(body, /running inline/, `${role}: no native-mode fallback`);
  }
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `node --test tests/stack.test.mjs`
Expected: FAIL — `ENOENT … references/explore.md`

- [ ] **Step 3: Write the nine files**

Each body states the role's job, its limits (read-only or writing, what it may not touch), the output shape named in `returns`, and the one-line fallback: "If no dispatcher exists, this role is done inline by the session; do not stop." Tiers follow the instance ladder: `explore`/`general`/`axis-reader` cheap; `implementer`/`reviewer`/`auditor` standard; `implementer-deep`/`reviewer-deep` strong; `critic` most-capable.

- [ ] **Step 4: Run to verify it passes, then run the whole suite**

Run: `npm test`
Expected: PASS, every test.

- [ ] **Step 5: Commit**

```bash
git add skills/dispatch-roles/references tests/stack.test.mjs
git commit -m "✨ feat: add the nine role references"
```

---

### Task 3: The OpenCode pointer files

**Files:**
- Create: `agents/{explore,general,implementer,implementer-deep,reviewer,reviewer-deep,auditor,critic,axis-reader}.md`
- Create: `agents/README.md`
- Test: `tests/stack.test.mjs` (new case)

**Interfaces:**
- Consumes: the role ids from Task 2.
- Produces: for each id, a file whose frontmatter has `description` and `mode: subagent`, and whose body is the pointer line and nothing else.

- [ ] **Step 1: Write the failing test**

```js
test("every agent file is a pointer, never a copy", () => {
  const POINTER = /^Load the `dispatch-roles` skill and follow its `([a-z-]+)` reference\. You are that role\.$/m;
  for (const role of ROLES) {
    const { data, body } = readFrontmatter(`agents/${role}.md`);
    assert.equal(data.mode, "subagent");
    assert.ok(data.description.length > 20);
    assert.match(body.trim(), POINTER, `${role}: body is not the pointer line`);
    assert.equal(body.trim().split("\n").length, 1, `${role}: pointer grew a body`);
    assert.ok(!body.includes("implement exactly"), `${role}: role instructions were copied in`);
  }
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `node --test tests/stack.test.mjs`
Expected: FAIL — `ENOENT … agents/explore.md`

- [ ] **Step 3: Write the nine pointers and `agents/README.md`**

Each pointer's `description` is copied verbatim from the matching role's frontmatter, so the routing key is identical in both places. `agents/README.md` says, in five lines, that a file here is a pointer, that the body lives in the skill, and that `opencode.jsonc` in the instance supplies the model and the permissions by id.

- [ ] **Step 4: Run to verify it passes**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add agents tests/stack.test.mjs
git commit -m "✨ feat: add the OpenCode agent pointers"
```

---

### Task 4: The adapter pages

**Files:**
- Create: `adapters/README.md`
- Create: `docs/harnesses/index.md`
- Create: `adapters/{opencode,claude-code,codex,cursor,copilot-cli,gemini-cli,antigravity}.md`
- Test: `tests/stack.test.mjs` (new case)

**Interfaces:**
- Consumes: the action vocabulary from Task 1, the role ids from Task 2.
- Produces: one page per harness carrying the fact table (`skills`, `agent file`, `dispatch`, `nesting`, `permissions`, `instructions`), a `## Agent file` section with the pointer for that harness's header, and an `## Install` section.

- [ ] **Step 1: Write the failing test**

```js
const HARNESSES = ["opencode","claude-code","codex","cursor","copilot-cli","gemini-cli","antigravity"];

test("every adapter page carries the fact table and the actions", () => {
  for (const h of HARNESSES) {
    const body = readFileSync(join(ROOT, `adapters/${h}.md`), "utf8");
    for (const row of ["| skills |","| agent file |","| dispatch |","| nesting |","| permissions |","| instructions |"]) {
      assert.ok(body.includes(row), `${h}: missing ${row}`);
    }
    assert.ok(body.includes("## Agent file"), `${h}: no agent block`);
    assert.ok(body.includes("## Install"), `${h}: no install block`);
    assert.ok(body.includes("running inline"), `${h}: no native-mode note`);
    if (["cursor","copilot-cli","gemini-cli","antigravity"].includes(h)) {
      assert.ok(body.includes("unverified here"), `${h}: claims a tier it has not proven`);
    }
  }
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `node --test tests/stack.test.mjs`
Expected: FAIL — `ENOENT … adapters/opencode.md`

- [ ] **Step 3: Write the seven pages and `adapters/README.md`**

Facts come from the spec's matrix and the research sheet; anything not verified is written "unverified". `adapters/README.md` is a table of harness → tier → proven here? (yes/no). `docs/harnesses/index.md` is the same table for a reader browsing the repository, linking to `adapters/<harness>.md` rather than repeating its facts. OpenCode, Claude Code and Codex are marked proven; the other four "unverified here".

- [ ] **Step 4: Run to verify it passes**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add adapters tests/stack.test.mjs
git commit -m "✨ feat: add the harness adapter pages"
```

---

### Task 5: The personal-path guard and the `annex-posts` fix

**Files:**
- Modify: `skills/annex-posts/SKILL.md` (the "Read first" section)
- Test: `tests/stack.test.mjs` (new case)

**Interfaces:**
- Produces: a test that fails on any `/home/` or `~/projets/` inside `skills/**/*.md` or `adapters/**/*.md`.

- [ ] **Step 1: Write the failing test**

```js
test("no shared skill or adapter carries a personal path", () => {
  const files = [];
  for (const dir of ["skills", "adapters"]) {
    const walk = (p) => {
      for (const e of readdirSync(join(ROOT, p))) {
        const rel = `${p}/${e}`;
        if (statSync(join(ROOT, rel)).isDirectory()) walk(rel);
        else if (rel.endsWith(".md")) files.push(rel);
      }
    };
    walk(dir);
  }
  for (const f of files) {
    const text = readFileSync(join(ROOT, f), "utf8");
    assert.ok(!/\/home\/|~\/projets\//.test(text), `${f} names a personal path`);
  }
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `node --test tests/stack.test.mjs`
Expected: FAIL — `skills/annex-posts/SKILL.md names a personal path`

- [ ] **Step 3: Rewrite the "Read first" section**

Replace the three absolute paths with the project-relative names (`analytics/context.md`, `brand/voice.md`, `brand/voice-examples.md`, `texts/`) and one sentence: "The creator project's own `AGENTS.md` names where it lives; read it there." Keep the snapshot-date rule and the `fetch.py` instruction. Leave the rest of the skill untouched.

- [ ] **Step 4: Run to verify it passes**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add skills/annex-posts/SKILL.md tests/stack.test.mjs
git commit -m "🐛 fix: stop a shared skill naming the operator's home"
```

---

### Task 6: The skills catalogue

**Files:**
- Create: `docs/skills/index.md`
- Test: `tests/stack.test.mjs` (new case)

**Interfaces:**
- Consumes: each `skills/*/SKILL.md` frontmatter.
- Produces: a table with one row per shipped skill and one row per dependency (`superpowers`, `security-audit`, `modern-web-guidance`).

- [ ] **Step 1: Write the failing test**

```js
test("the catalogue lists every shipped skill with its own description", () => {
  const page = readFileSync(join(ROOT, "docs/skills/index.md"), "utf8");
  for (const dir of readdirSync(join(ROOT, "skills"))) {
    const { data } = readFrontmatter(`skills/${dir}/SKILL.md`);
    assert.ok(page.includes(dir), `catalogue misses ${dir}`);
    const first = data.description.slice(0, 40).replace(/\s+/g, " ");
    assert.ok(page.replace(/\s+/g, " ").includes(first), `catalogue misdescribes ${dir}`);
  }
  for (const dep of ["superpowers", "security-audit", "modern-web-guidance"]) {
    assert.ok(page.includes(dep), `catalogue misses the dependency ${dep}`);
  }
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `node --test tests/stack.test.mjs`
Expected: FAIL — `ENOENT … docs/skills/index.md`

- [ ] **Step 3: Write the page**

A short intro (what a skill is, how a harness finds one), then two tables: "Shipped here" and "Depended on". Each row: name, when to use (the frontmatter description, trimmed), path in backticks. No links out of `docs/`.

- [ ] **Step 4: Run to verify it passes**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add docs/skills/index.md tests/stack.test.mjs
git commit -m "📝 docs: add the skills catalogue"
```

---

### Task 7: The workflow pages and their flow graphs

**Files:**
- Create: `docs/workflows/index.md`
- Create: `docs/workflows/{backlog-sweep,hardening-pass,task-workflow,coding-spine}.md`
- Test: `tests/stack.test.mjs` (new case)

**Interfaces:**
- Consumes: the role ids (Task 2); the workflow skills in `skills/`.
- Produces: per page, a step table whose role column is a backticked role id, and one `mermaid` block that mentions every role in the table.

- [ ] **Step 1: Write the failing test**

```js
test("every workflow page has a table and a graph that agree", () => {
  const pages = ["backlog-sweep","hardening-pass","task-workflow","coding-spine"];
  for (const p of pages) {
    const text = readFileSync(join(ROOT, `docs/workflows/${p}.md`), "utf8");
    const tableRoles = [...text.matchAll(/^\|\s*\d+.*\|\s*`([a-z-]+)`\s*\|\s*$/gm)].map((m) => m[1]);
    assert.ok(tableRoles.length > 0, `${p}: no step table`);
    const graph = text.match(/```mermaid\n([\s\S]*?)```/);
    assert.ok(graph, `${p}: no mermaid graph`);
    for (const role of new Set(tableRoles)) {
      assert.ok(ROLES.includes(role), `${p}: unknown role ${role}`);
      assert.ok(graph[1].includes(role), `${p}: graph omits ${role}`);
    }
    assert.ok(text.includes("running inline"), `${p}: no native-mode line`);
  }
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `node --test tests/stack.test.mjs`
Expected: FAIL — `ENOENT … docs/workflows/backlog-sweep.md`

- [ ] **Step 3: Write the index and the four pages**

Each page: one paragraph of intent, the step table with the role **last** (step · skill it loads · gate · role), the mermaid graph (as in spec §8), a "When there is no dispatcher" paragraph, and an "Instance steps" note where the board or the memory summary is involved. The coding-spine page names superpowers' skills (`brainstorming`, `writing-plans`, `test-driven-development`, `requesting-code-review`, `verification-before-completion`) and owns no prompt text.

- [ ] **Step 4: Run to verify it passes**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add docs/workflows tests/stack.test.mjs
git commit -m "📝 docs: add the workflow pages with flow graphs"
```

---

### Task 8: The README, humans first

**Files:**
- Modify: `README.md`
- Test: `tests/stack.test.mjs` (new case)

**Interfaces:**
- Consumes: everything above; the dependency list.
- Produces: `## For humans` before `## For agents`.

- [ ] **Step 1: Write the failing test**

```js
test("the README serves humans first and names the dependencies", () => {
  const text = readFileSync(join(ROOT, "README.md"), "utf8");
  const humans = text.indexOf("## For humans");
  const agents = text.indexOf("## For agents");
  assert.ok(humans > 0, "no human section");
  assert.ok(agents > humans, "agents section must come after humans");
  for (const dep of ["superpowers", "security-audit", "modern-web-guidance"]) {
    assert.ok(text.includes(dep), `README misses ${dep}`);
  }
  assert.ok(text.includes("docs/"), "README points at no page");
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `node --test tests/stack.test.mjs`
Expected: FAIL — `no human section`

- [ ] **Step 3: Rewrite the README**

**For humans:** what the repo is in two sentences, install (the pinned tag and the link the instance makes), what to read first (the catalogue), how to update, and the four dependencies with one line each. **For agents:** the skills root, the action vocabulary pointer, the dispatch rule, the native fallback, and "a skill body never names a tool". Keep it under a screen and a half; everything deeper goes to `docs/`.

- [ ] **Step 4: Run the whole suite and check the links by hand**

Run: `npm test && grep -o '](docs/[^)]*)' README.md | sed 's/](//;s/)$//' | while read p; do test -f "$p" || echo "missing $p"; done`
Expected: PASS, and no `missing`.

- [ ] **Step 5: Commit**

```bash
git add README.md tests/stack.test.mjs
git commit -m "📝 docs: rewrite the README for humans, then agents"
```

---

## Verification

- [ ] `npm test` — zero failures on the tree as committed.
- [ ] `git status --porcelain` — empty.
- [ ] Every relative link under `docs/` resolves on disk.
- [ ] The OpenCode acceptance run is done by hand after the merge into the instance: a fresh session, a small task, and the first dispatch names the role the workflow page names. Its transcript goes in the pull request.
- [ ] The pull request targets `main` and states the two corrected facts (no `develop` branch; `docs/` now lives here).
- [ ] In the instance's `opencode.jsonc`, no `agents.<id>` entry sets `system` for one of the nine ids: a `system` there replaces the pointer body and the role is silently dead. If one does, the removal is a card in `config`, not a change here.
