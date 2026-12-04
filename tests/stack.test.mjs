import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;

function readFrontmatter(file) {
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

test("every agent file is a pointer, never a copy", () => {
  const POINTER = /^Load the `dispatch-roles` skill and follow its `([a-z-]+)` reference\. You are that role\.$/m;
  for (const role of ROLES) {
    const { data, body } = readFrontmatter(`agents/${role}.md`);
    assert.equal(data.mode, "subagent");
    assert.ok(data.description.length > 20);
    assert.match(body.trim(), POINTER, `${role}: body is not the pointer line`);
    assert.equal(body.trim().split("\n").length, 1, `${role}: pointer grew a body`);
  }
});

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
  // `vikunja-board` carries this instance's board ids and their checkout paths. It is
  // instance data awaiting the overlay migration the README tracks; everything else must
  // stay portable, so a path here is a defect.
  const INSTANCE_DATA = ["skills/vikunja-board/"];
  for (const f of files) {
    if (INSTANCE_DATA.some((p) => f.startsWith(p))) continue;
    const text = readFileSync(join(ROOT, f), "utf8");
    assert.ok(!/\/home\/|~\/projets\//.test(text), `${f} names a personal path`);
  }
});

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

test("every workflow page has a table and a graph that agree", () => {
  const pages = ["backlog-sweep", "hardening-pass", "task-workflow", "coding-spine"];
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
