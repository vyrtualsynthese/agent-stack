"""The seven invariants README.md names, plus the skill frontmatter contract.

Ported from the old `tests/stack.test.mjs` into standard-library unittest so
one toolchain (`python3 -m unittest`) runs the offline audit suite and the
repository checks together.
"""

import re
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SKILLS = ROOT / "skills"
ROLES = [
    "explore",
    "general",
    "implementer",
    "implementer-deep",
    "reviewer",
    "reviewer-deep",
    "auditor",
    "critic",
    "axis-reader",
]
TIERS = ("cheap", "standard", "strong", "most-capable")
PROCEDURES = [
    "hardening-pass",
    "task-workflow",
    "coding-spine",
    "skill-authoring",
]
DEPENDENCY_SKILLS = {
    "brainstorming",
    "writing-plans",
    "writing-skills",
    "test-driven-development",
    "requesting-code-review",
    "verification-before-completion",
    "finishing-a-development-branch",
    "systematic-debugging",
    "security-audit",
    "modern-web-guidance",
    "find-skills",
    "subagent-driven-development",
    "executing-plans",
    "using-git-worktrees",
    "receiving-code-review",
    "github-remote",
}
POINTER = re.compile(
    r"^Load the `dispatch-roles` skill and follow its `([a-z-]+)` reference\. "
    r"You are that role\.$",
    re.M,
)
ADAPTER_POINTER = re.compile(
    r"^Load the `dispatch-roles` skill and follow its `<role>` reference\. "
    r"You are that role\.$",
    re.M,
)


def read(relative):
    return (ROOT / relative).read_text(encoding="utf-8")


def frontmatter(relative):
    text = read(relative)
    assert text.startswith("---\n"), "%s has no frontmatter block" % relative
    head = text[4:].split("\n---", 1)[0]
    body = text[4:].split("\n---", 1)[1].lstrip("\n")
    data = {}
    for line in head.splitlines():
        if ":" in line:
            key, value = line.split(":", 1)
            value = value.strip()
            if len(value) >= 2 and value[0] == value[-1] and value[0] in "'\"":
                value = value[1:-1]
            data[key.strip()] = value
    return data, body


def markdown_files(directory):
    for path in sorted((ROOT / directory).rglob("*.md")):
        yield path.relative_to(ROOT).as_posix()


def harnesses():
    return sorted(
        path.stem
        for path in (ROOT / "adapters").glob("*.md")
        if path.name != "README.md"
    )


REFERENCE_PATH = re.compile(r"references/[A-Za-z0-9_./-]+\.md")
WHEN_TO_READ = re.compile(
    r"\b(when|whenever|if|before|after|during|unless|until|while|once)\b",
    re.IGNORECASE,
)
MARKDOWN_LINK = re.compile(r"!?\[[^\]]*\]\(([^)\s]+)(?:\s+[^)]*)?\)")
CONTENTS_HEADING = re.compile(r"^#{1,6}\s+Contents\s*$", re.IGNORECASE)
ANCHOR_ITEM = re.compile(r"^\s*[-*]\s+\[[^\]]+\]\(#[^)]+\)")


def _markdown_body(text):
    if text.startswith("---\n"):
        return text[4:].split("\n---", 1)[-1].lstrip("\n")
    return text


def _skill_units(body):
    """Paragraphs, list items, table rows and headings as separate units."""
    units, current, fenced = [], [], False
    for line in body.splitlines():
        stripped = line.strip()
        if stripped.startswith("```"):
            if current:
                units.append(" ".join(current))
                current = []
            fenced = not fenced
            continue
        if fenced:
            continue
        if not stripped:
            if current:
                units.append(" ".join(current))
                current = []
        elif stripped.startswith(("- ", "* ", "|", "#")):
            if current:
                units.append(" ".join(current))
                current = []
            units.append(stripped)
        else:
            current.append(stripped)
    if current:
        units.append(" ".join(current))
    return units


def _strip_code(text):
    kept, fenced = [], False
    for line in text.splitlines():
        if line.strip().startswith("```"):
            fenced = not fenced
            continue
        if not fenced:
            kept.append(line)
    without_blocks = "\n".join(kept)
    return re.sub(r"`[^`\n]*`", "", without_blocks)


def _has_contents(text):
    lines = text.splitlines()
    for index, line in enumerate(lines[:25]):
        if CONTENTS_HEADING.match(line.strip()):
            following = lines[index + 1 : index + 25]
            if any(re.match(r"^\s*[-*]\s+\S", item) for item in following):
                return True
    anchor_items = sum(1 for line in lines[:25] if ANCHOR_ITEM.match(line))
    return anchor_items >= 2


def reference_problems(skill_dir):
    """Every violation of the skill reference contract, as readable lines."""
    skill_dir = Path(skill_dir)
    skill_md = skill_dir / "SKILL.md"
    problems = []
    if not skill_md.is_file():
        return ["%s: no SKILL.md" % skill_dir]
    body = _markdown_body(skill_md.read_text(encoding="utf-8"))
    units = _skill_units(body)
    for relative in sorted(set(REFERENCE_PATH.findall(body))):
        if not (skill_dir / relative).is_file():
            problems.append("SKILL.md names missing reference %s" % relative)

    references_dir = skill_dir / "references"
    references = (
        sorted(references_dir.rglob("*.md")) if references_dir.is_dir() else []
    )
    for path in references:
        relative = path.relative_to(skill_dir).as_posix()
        mentions = [unit for unit in units if relative in unit]
        if not any(WHEN_TO_READ.search(unit) for unit in mentions):
            problems.append("%s: not named with when to read it" % relative)
        text = path.read_text(encoding="utf-8")
        if len(text.splitlines()) > 100 and not _has_contents(text):
            problems.append(
                "%s: over 100 lines without a contents list" % relative
            )
        for target in MARKDOWN_LINK.findall(_strip_code(text)):
            if target.startswith(("#", "http://", "https://", "mailto:")):
                continue
            problems.append("%s: links to another file %s" % (relative, target))
    return problems


class DispatchRoles(unittest.TestCase):
    def test_dispatch_roles_skill_names_every_action(self):
        data, body = frontmatter("skills/dispatch-roles/SKILL.md")
        self.assertEqual(data["name"], "dispatch-roles")
        self.assertTrue(data["description"].startswith("Use when "))
        for verb in (
            "read a file",
            "create a file",
            "edit a file",
            "run a shell command",
            "search file contents",
            "find files by name",
            "fetch a URL",
            "search the web",
            "load a skill",
            "create a todo",
            "dispatch a role",
            "ask the human a question",
        ):
            self.assertIn(verb, body)

    def test_every_role_reference_is_complete_and_leaf_only(self):
        references = sorted(
            path.stem
            for path in (SKILLS / "dispatch-roles" / "references").glob("*.md")
        )
        self.assertEqual(references, sorted(ROLES))
        self.assertEqual(len(references), len(ROLES))
        for role in ROLES:
            with self.subTest(role=role):
                data, body = frontmatter(
                    "skills/dispatch-roles/references/%s.md" % role
                )
                self.assertEqual(data["name"], role)
                self.assertIn(data["tier"], TIERS)
                self.assertEqual(data["may-dispatch"], "false")
                self.assertGreater(len(data["returns"]), 20)
                self.assertIn("running inline", body)

    def test_every_agent_file_is_a_pointer_never_a_copy(self):
        agent_files = sorted(
            path.stem
            for path in (ROOT / "agents").glob("*.md")
            if path.name != "README.md"
        )
        self.assertEqual(agent_files, sorted(ROLES))
        for role in ROLES:
            with self.subTest(role=role):
                data, body = frontmatter("agents/%s.md" % role)
                self.assertEqual(data["mode"], "subagent")
                self.assertGreater(len(data["description"]), 20)
                match = POINTER.search(body)
                self.assertIsNotNone(match, "%s: body is not the pointer line" % role)
                self.assertEqual(match.group(1), role)
                self.assertEqual(body.strip().splitlines(), [match.group(0)])

    def test_a_pointer_description_is_the_roles_own_description(self):
        for role in ROLES:
            with self.subTest(role=role):
                role_data, _ = frontmatter(
                    "skills/dispatch-roles/references/%s.md" % role
                )
                agent_data, _ = frontmatter("agents/%s.md" % role)
                self.assertEqual(
                    agent_data["description"], role_data["description"]
                )


class Adapters(unittest.TestCase):
    def test_every_adapter_page_carries_the_fact_table_and_actions(self):
        names = harnesses()
        self.assertGreaterEqual(len(names), 14, "an adapter page is missing")
        for harness in names:
            with self.subTest(harness=harness):
                body = read("adapters/%s.md" % harness)
                for row in (
                    "| skills |",
                    "| agent file |",
                    "| dispatch |",
                    "| nesting |",
                    "| permissions |",
                    "| instructions |",
                ):
                    self.assertIn(row, body, "%s: missing %s" % (harness, row))
                self.assertIn("## Agent file", body)
                self.assertIn("## Install", body)
                self.assertIn("running inline", body)
                if harness in ("cursor", "copilot-cli", "gemini-cli", "antigravity"):
                    self.assertIn(
                        "unverified here",
                        body,
                        "%s: claims a tier it has not proven" % harness,
                    )

    def test_no_shared_file_carries_a_personal_path(self):
        for relative in (
            ["AGENTS.md"] + list(markdown_files("skills")) + list(markdown_files("adapters"))
        ):
            with self.subTest(file=relative):
                text = read(relative)
                self.assertNotRegex(
                    text, r"/home/|~/projets/", "%s names a personal path" % relative
                )

    def test_the_pointer_in_every_adapter_agent_block_is_one_line(self):
        for harness in harnesses():
            with self.subTest(harness=harness):
                text = read("adapters/%s.md" % harness)
                block = text.split("## Agent file\n", 1)[1].split("\n## ", 1)[0]
                if ADAPTER_POINTER.search(block):
                    continue
                fact = next(
                    line
                    for line in text.splitlines()
                    if line.startswith("| agent file |")
                )
                self.assertRegex(
                    block.strip(),
                    r"^(None\.|Unverified:|unverified here:)",
                    "%s: no agent file and no reason" % harness,
                )
                self.assertRegex(
                    fact,
                    r"(?i)none|plugin|unverified",
                    "%s: agent file row does not explain the absence" % harness,
                )


class SharedRules(unittest.TestCase):
    def test_agents_md_names_no_harness_tool(self):
        text = read("AGENTS.md")
        for token in (
            "worktree_create",
            "session_move",
            "worktree_remove",
            "background: true",
            "`memory`",
            "opencode_*",
            "quota_*",
            "`edit`",
            "`write`",
            "`read`",
            "`grep`",
            "`glob`",
            "`list`",
            "`shell`",
        ):
            with self.subTest(token=token):
                self.assertNotIn(token, text, "AGENTS.md names harness tool %s" % token)

    def test_the_custom_script_build_rule_stays_out(self):
        for relative in (
            "AGENTS.md",
            "skills/solution-first/SKILL.md",
            "skills/task-workflow/SKILL.md",
        ):
            text = " ".join(read(relative).split())
            for phrase in (
                "New code is a build too",
                "reuse-versus-build",
                "write a script that does X",
                "covers code as well as tools",
                "No new script",
                "runs on a free model",
            ):
                with self.subTest(file=relative, phrase=phrase):
                    self.assertNotIn(phrase, text, "%s restates %s" % (relative, phrase))


class CatalogueAndDocs(unittest.TestCase):
    def test_the_catalogue_lists_every_shipped_skill_by_name(self):
        page = re.sub(r"\s+", " ", read("docs/skills/index.md"))
        self.assertIn("does not copy the descriptions", page)
        for skill in sorted(path.name for path in SKILLS.iterdir() if path.is_dir()):
            with self.subTest(skill=skill):
                self.assertTrue((SKILLS / skill / "SKILL.md").is_file())
                self.assertIn("`%s`" % skill, page)
                data, _ = frontmatter("skills/%s/SKILL.md" % skill)
                self.assertTrue(
                    data.get("description"),
                    "%s: frontmatter has no description" % skill,
                )
        for dependency in ("superpowers", "security-audit", "modern-web-guidance", "find-skills"):
            self.assertIn(dependency, page)

    def test_every_docs_page_carries_the_five_part_banner(self):
        for relative in markdown_files("docs"):
            if relative.startswith("docs/superpowers/"):
                continue
            with self.subTest(file=relative):
                text = read(relative)
                match = re.match(r"^# [^\n]+\n\n((?:>[^\n]*\n)+)", text)
                self.assertIsNotNone(
                    match, "%s: no opening blockquote after its title" % relative
                )
                banner = match.group(1)
                self.assertIn("**In one line.**", banner)
                self.assertIn("**Use it when**", banner)
                verified = re.search(r"\*\*Verified\*\* (\d{4}-\d{2}-\d{2})", banner)
                self.assertIsNotNone(verified, "%s: banner has no Verified date" % relative)
                kind = re.search(r"\*\*Kind:\*\* ([a-z-]+)", banner)
                self.assertIsNotNone(kind, "%s: banner has no Kind" % relative)
                self.assertIn(
                    kind.group(1),
                    ("explanation", "how-to", "reference", "record"),
                    "%s: unknown Kind %s" % (relative, kind.group(1)),
                )
                self.assertIn("**Sources**", banner)

    def test_every_skill_frontmatter_name_matches_its_directory(self):
        pattern = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
        for skill_dir in sorted(path for path in SKILLS.iterdir() if path.is_dir()):
            with self.subTest(skill=skill_dir.name):
                data, _ = frontmatter("skills/%s/SKILL.md" % skill_dir.name)
                self.assertEqual(
                    data.get("name"),
                    skill_dir.name,
                    "frontmatter name must equal the directory",
                )
                self.assertRegex(data.get("name", ""), pattern)
                self.assertLessEqual(len(data.get("description", "")), 1024)

    def test_every_relative_link_under_docs_resolves(self):
        for relative in markdown_files("docs"):
            if relative.startswith("docs/superpowers/"):
                continue
            with self.subTest(file=relative):
                text = read(relative)
                for target in re.findall(r"\]\(([^)#\s]+)\)", text):
                    if re.match(r"^(https?:|mailto:)", target):
                        continue
                    resolved = (ROOT / relative).parent.joinpath(target).resolve()
                    self.assertTrue(
                        resolved.exists(),
                        "%s: link %s does not resolve" % (relative, target),
                    )

    def test_the_readme_serves_humans_first_and_names_the_dependencies(self):
        text = read("README.md")
        humans = text.find("## For humans")
        agents = text.find("## For agents")
        self.assertGreater(humans, 0, "no human section")
        self.assertGreater(agents, humans, "agents section must come after humans")
        for dependency in ("superpowers", "security-audit", "modern-web-guidance", "find-skills"):
            self.assertIn(dependency, text)
        self.assertIn("docs/", text)

    def test_the_test_commands_are_named_and_ci_runs_them(self):
        text = read("README.md")
        block = re.search(r"```bash\n([\s\S]*?)```", text).group(1)
        workflow = read(".github/workflows/test.yml")
        commands = [line.strip() for line in block.splitlines() if line.strip()]
        self.assertEqual(len(commands), 3)
        self.assertIn("python3 -m unittest discover -s tests", block)
        self.assertIn("uvx ruff@0.14.5 check", block)
        self.assertIn("audit.py --help", block)
        for command in commands:
            self.assertIn(command, workflow)
        self.assertNotIn("No test command", text)


class SkillReferenceContract(unittest.TestCase):
    fixture = Path(__file__).resolve().parent / "fixtures" / "skill_contract"

    def problems(self, name):
        return reference_problems(self.fixture / name)

    def test_fixture_violations_are_reported(self):
        cases = [
            ("missing_reference", "missing reference"),
            ("long_reference", "over 100 lines without a contents list"),
            ("linked_reference", "links to another file"),
            ("missing_trigger", "not named with when to read it"),
        ]
        for name, expected in cases:
            with self.subTest(fixture=name):
                problems = self.problems(name)
                self.assertTrue(
                    any(expected in problem for problem in problems), problems
                )

    def test_a_reference_of_exactly_100_lines_needs_no_contents_list(self):
        with tempfile.TemporaryDirectory() as tmp:
            skill = Path(tmp) / "at-limit"
            (skill / "references").mkdir(parents=True)
            (skill / "SKILL.md").write_text(
                "---\nname: at-limit\ndescription: Use when at the limit.\n---\n\n"
                "Read `references/hundred.md` when the fixture runs.\n",
                encoding="utf-8",
            )
            (skill / "references" / "hundred.md").write_text(
                "\n".join("line %d" % number for number in range(1, 101)) + "\n",
                encoding="utf-8",
            )
            self.assertEqual(reference_problems(skill), [])

    def test_every_shipped_skill_passes_the_reference_contract(self):
        for skill_dir in sorted(path for path in SKILLS.iterdir() if path.is_dir()):
            with self.subTest(skill=skill_dir.name):
                self.assertEqual(reference_problems(skill_dir), [])


class BoardPicker(unittest.TestCase):
    def test_a_waiting_card_is_skipped_in_every_column_including_doing(self):
        text = read("skills/vikunja-board/SKILL.md")
        row = next(
            line
            for line in text.splitlines()
            if line.startswith("| the card to start |")
        )
        self.assertIn("`Doing`", row)
        self.assertIn("`waiting`", row)
        self.assertNotIn("open `Doing` card first", row)
        self.assertIn("in every column", row)


class HardeningPassRules(unittest.TestCase):
    def test_the_2026_12_04_rules_are_pinned_in_the_skill_and_references(self):
        skill = read("skills/hardening-pass/SKILL.md")
        self.assertIn("git -C <repo> submodule status", skill)
        self.assertIn("probe", skill)
        self.assertIn("load the skill each lens names", skill)
        lenses = read("skills/hardening-pass/references/lenses.md")
        self.assertIn("source repository", lenses)
        self.assertIn('GH_TOKEN="$GITHUB_PERSONAL_ACCESS_TOKEN" gh run list', lenses)
        self.assertIn("Read CI durations before profiling", lenses)
        posture = read("skills/hardening-pass/references/posture.md")
        self.assertIn("never inherited", posture)
        self.assertIn("re-read in the same pass", skill)

    def test_overlapping_lens_findings_are_clustered_before_filing(self):
        skill = read("skills/hardening-pass/SKILL.md")
        self.assertIn("Cluster before filing", skill)
        self.assertIn("one card per distinct cluster", " ".join(skill.split()))
        self.assertIn("names every merged cluster", skill)
        self.assertIn("does not replace the cluster-before-filing rule", skill)
        lenses = read("skills/hardening-pass/references/lenses.md")
        self.assertIn("cards this pass has already filed", lenses)
        self.assertIn("fold it into the existing card", lenses)
        page = read("docs/workflows/hardening-pass.md")
        self.assertIn("one card per distinct cluster before a block's", " ".join(page.split()))


class WorkflowPages(unittest.TestCase):
    def test_every_procedure_page_has_a_table_and_graph_that_agree(self):
        pages = sorted(
            path.stem
            for path in (ROOT / "docs" / "workflows").glob("*.md")
            if "## Flow" in path.read_text(encoding="utf-8")
        )
        self.assertEqual(pages, sorted(PROCEDURES))
        for page in pages:
            with self.subTest(page=page):
                text = read("docs/workflows/%s.md" % page)
                rows = [
                    line
                    for line in text.splitlines()
                    if re.match(r"^\|\s*\d+\s*\|", line)
                ]
                self.assertTrue(rows, "%s: no step table" % page)
                graph = re.search(r"```mermaid\n([\s\S]*?)```", text)
                self.assertIsNotNone(graph, "%s: no mermaid graph" % page)
                graph_text = graph.group(1)
                roles_in_table = set()
                for row in rows:
                    cells = [cell.strip() for cell in row.strip("|").split("|")]
                    skills_in_row = set(re.findall(r"`([a-z-]+)`", cells[1]))
                    for skill in skills_in_row:
                        shipped = (SKILLS / skill / "SKILL.md").is_file()
                        self.assertTrue(
                            shipped or skill in DEPENDENCY_SKILLS,
                            "%s: unknown skill %s" % (page, skill),
                        )
                        self.assertIn(
                            skill, graph_text, "%s: graph omits skill %s" % (page, skill)
                        )
                    for role in re.findall(r"`([a-z-]+)`", cells[-1]):
                        roles_in_table.add(role)
                        self.assertIn(role, ROLES, "%s: unknown role %s" % (page, role))
                        self.assertIn(
                            "<b>%s</b>" % role,
                            graph_text,
                            "%s: graph omits role %s" % (page, role),
                        )
                for role in re.findall(r"<b>([a-z-]+)</b>", graph_text):
                    self.assertIn(role, roles_in_table, "%s: graph role %s missing from table" % (page, role))
                self.assertIn("running inline", text)

    def test_a_mermaid_graph_defines_each_node_id_once(self):
        for page in PROCEDURES:
            with self.subTest(page=page):
                text = read("docs/workflows/%s.md" % page)
                graph = re.search(r"```mermaid\n([\s\S]*?)```", text).group(1)
                seen = {}
                for node_id, label in re.findall(
                    r"\b([A-Z][A-Z0-9]*)\[([^\]]*)\]", graph
                ):
                    if node_id in seen:
                        self.assertEqual(
                            seen[node_id],
                            label,
                            "%s: node %s is defined twice with different labels"
                            % (page, node_id),
                        )
                    seen[node_id] = label


if __name__ == "__main__":
    unittest.main()
