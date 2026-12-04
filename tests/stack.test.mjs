import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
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

const HARNESSES = readdirSync(join(ROOT, "adapters"))
  .filter((f) => f.endsWith(".md") && f !== "README.md")
  .map((f) => f.slice(0, -3));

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
  for (const f of files) {
    const text = readFileSync(join(ROOT, f), "utf8");
    assert.ok(!/\/home\/|~\/projets\//.test(text), `${f} names a personal path`);
  }
});

const TOOL_NAMES = /\b(invoke_agent|spawn_agent|invoke_subagent|delegate_task|TodoWrite|WebFetch|WebSearch|apply_patch|write_file|read_file|Bash)\b|opencode run|--standalone|--agent |`(subagent|edit)`/;

test("a portable skill names actions, not harness tools", () => {
  const walk = (p) => {
    const out = [];
    for (const e of readdirSync(join(ROOT, p))) {
      const rel = `${p}/${e}`;
      if (statSync(join(ROOT, rel)).isDirectory()) out.push(...walk(rel));
      else if (rel.endsWith(".md")) out.push(rel);
    }
    return out;
  };
  for (const f of walk("skills")) {
    const text = readFileSync(join(ROOT, f), "utf8");
    const hit = text.match(TOOL_NAMES);
    if (!hit) continue;
    // A skill whose whole subject is one harness says so, in a sentence a reader cannot miss.
    assert.match(text, /coupled to (one|this) harness/i,
      `${f} names the tool ${hit[1]} without saying it is harness-coupled`);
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


test("the pointer in every adapter is the same one line", () => {
  const POINTER = /^Load the `dispatch-roles` skill and follow its `<role>` reference\. You are that role\.$/m;
  const HARNESSES = readdirSync(join(ROOT, "adapters"))
    .filter((f) => f.endsWith(".md") && f !== "README.md");
  assert.ok(HARNESSES.length >= 14, "an adapter page is missing");
  for (const f of HARNESSES) {
    const text = readFileSync(join(ROOT, "adapters", f), "utf8");
    const block = text.match(/## Agent file\n([\s\S]*?)(?=\n## )/);
    assert.ok(block, `${f}: no agent block`);
    // A harness with no agent file says so where its pointer would be. That is a fact, not a gap.
    if (/\| agent file \| (none|plugin subagents)/.test(text)) {
      assert.match(block[1].trim(), /^(None\.|Unverified:)/, `${f}: no agent file and no reason`);
      continue;
    }
    assert.match(block[1], POINTER, `${f}: the agent block is not the pointer line`);
  }
});

test("a pointer's description is the role's own description", () => {
  for (const role of ROLES) {
    const { data: roleData } = readFrontmatter(`skills/dispatch-roles/references/${role}.md`);
    const { data: agentData } = readFrontmatter(`agents/${role}.md`);
    assert.equal(agentData.description, roleData.description, `${role}: description drifted`);
  }
});

test("every relative link under docs resolves", () => {
  const walk = (p) => {
    const out = [];
    for (const e of readdirSync(join(ROOT, p))) {
      const rel = `${p}/${e}`;
      if (statSync(join(ROOT, rel)).isDirectory()) out.push(...walk(rel));
      else if (rel.endsWith(".md")) out.push(rel);
    }
    return out;
  };
  for (const f of walk("docs")) {
    if (f.includes("docs/superpowers/")) continue;
    const text = readFileSync(join(ROOT, f), "utf8");
    for (const m of text.matchAll(/\]\(([^)#\s]+)\)/g)) {
      const target = m[1];
      if (/^(https?:|mailto:)/.test(target)) continue;
      const resolved = join(ROOT, f, "..", target);
      assert.ok(existsSync(resolved), `${f}: link ${target} does not resolve`);
    }
  }
});

test("the workflow graph and table agree in both directions", () => {
  const DEPENDENCY_SKILLS = ["brainstorming", "writing-plans", "test-driven-development",
    "requesting-code-review", "verification-before-completion", "finishing-a-development-branch",
    "systematic-debugging", "security-audit", "modern-web-guidance", "subagent-driven-development",
    "executing-plans", "using-git-worktrees", "receiving-code-review", "github-remote"];
  for (const p of ["backlog-sweep", "hardening-pass", "task-workflow", "coding-spine"]) {
    const text = readFileSync(join(ROOT, `docs/workflows/${p}.md`), "utf8");
    const skills = [...text.matchAll(/^\|\s*\d+\s*\|\s*([^|]*)\|/gm)]
      .flatMap((m) => [...m[1].matchAll(/`([a-z-]+)`/g)].map((x) => x[1]));
    const graph = text.match(/```mermaid\n([\s\S]*?)```/)[1];
    for (const skill of new Set(skills)) {
      const shipped = existsSync(join(ROOT, "skills", skill, "SKILL.md"));
      assert.ok(shipped || DEPENDENCY_SKILLS.includes(skill), `${p}: unknown skill ${skill}`);
      assert.ok(graph.includes(skill), `${p}: graph omits the skill ${skill}`);
    }
    for (const role of ROLES) {
      if (graph.includes(`<b>${role}</b>`)) {
        assert.ok(text.includes("`" + role + "`"), `${p}: graph has ${role}, the table does not`);
      }
    }
  }
});

test("a mermaid graph defines each node id once", () => {
  for (const p of ["backlog-sweep", "hardening-pass", "task-workflow", "coding-spine"]) {
    const text = readFileSync(join(ROOT, `docs/workflows/${p}.md`), "utf8");
    const graph = text.match(/```mermaid\n([\s\S]*?)```/)[1];
    const seen = new Map();
    for (const m of graph.matchAll(/\b([A-Z][A-Z0-9]*)\[([^\]]*)\]/g)) {
      if (seen.has(m[1])) {
        assert.equal(seen.get(m[1]), m[2], `${p}: node ${m[1]} is defined twice with different labels`);
      }
      seen.set(m[1], m[2]);
    }
  }
});
