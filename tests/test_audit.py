"""The board audit: every check 1-18 from a fixture, no network.

`tests/fixtures/board` stands in for the instance's private board modules so the
suite runs in any checkout. The checks themselves are pure functions over card
dicts; the few `main()` tests use a stubbed fetch and never open a socket.
"""

import contextlib
import importlib.util
import io
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
import urllib.error
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
AUDIT_PATH = ROOT / "skills" / "vikunja-board" / "audit.py"
FIXTURE_BOARD = Path(__file__).resolve().parent / "fixtures" / "board"
BUCKETS = ["Idea", "Shaping", "Backlog", "Doing", "Validation", "Done"]


def load():
    os.environ["VIKUNJA_BOARD_DIR"] = str(FIXTURE_BOARD)
    spec = importlib.util.spec_from_file_location("board_audit", AUDIT_PATH)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


AUDIT = load()


def raw(**kw):
    base = {
        "id": 1,
        "title": "Do the thing",
        "description": "Do the thing.",
        "priority": 3,
        "percent_done": 0.0,
        "hex_color": "",
        "start_date": "0001-01-01T00:00:00Z",
        "due_date": "0001-01-01T00:00:00Z",
        "done": False,
        "done_at": "0001-01-01T00:00:00Z",
        "reminders": None,
        "assignees": None,
        "labels": [{"title": "task"}],
        "related_tasks": None,
        "bucket_id": 200 + BUCKETS.index("Backlog"),
        "position": 1.0,
    }
    base.update(kw)
    return base


def card(**kw):
    base = {
        "id": 1,
        "title": "Do the thing",
        "description": "Do the thing.",
        "priority": 3,
        "percent_done": 0.0,
        "hex_color": "",
        "start_date": "",
        "due_date": "",
        "done": False,
        "done_at": "",
        "reminders": [],
        "assignees": [],
        "labels": [{"title": "task"}],
        "related_tasks": {"blocked": [], "blocking": []},
        "comments": [],
        "bucket": "Backlog",
        "position": 1.0,
    }
    base.update(kw)
    base.setdefault("description_markdown", base["description"])
    return base


def project(**kw):
    base = {
        "id": 7,
        "title": "demo",
        "task_count": 1,
        "bucket_titles": list(BUCKETS),
        "done_bucket": 200 + BUCKETS.index("Done"),
        "done_bucket_id": 200 + BUCKETS.index("Done"),
    }
    base.update(kw)
    return base


def checks(found):
    return [(finding.task_id, finding.check) for finding in found]


def board(projects):
    def fetch(path):
        head, _, query = path.partition("?")
        parts = head.strip("/").split("/")
        if head == "/projects":
            return {
                "items": [
                    {
                        "id": pid,
                        "title": p["title"],
                        "is_archived": p.get("archived", False),
                    }
                    for pid, p in projects.items()
                ]
            }
        if parts[0] == "tasks" and parts[2:] == ["comments"]:
            for p in projects.values():
                for c in p["cards"]:
                    if c["id"] == int(parts[1]):
                        return {"items": c.get("comments_raw", [])}
            return {"items": []}
        if parts[0] == "tasks" and len(parts) == 2:
            for p in projects.values():
                for c in p["cards"]:
                    if c["id"] == int(parts[1]):
                        return c
            raise AUDIT.client.BoardError(
                "GET %s answered 404: task not found" % path
            )
        assert parts[0] == "projects", path
        pid = int(parts[1])
        p = projects[pid]
        view = 100 + pid
        if parts[2:] == ["views"]:
            return {
                "items": [
                    {
                        "id": view,
                        "title": "Board",
                        "view_kind": "kanban",
                        "done_bucket_id": (
                            200 + p["buckets"].index("Done")
                            if "Done" in p["buckets"]
                            else 0
                        ),
                    }
                ]
            }
        if parts[2:] == ["views", str(view), "buckets"]:
            return {
                "items": [
                    {"id": 200 + n, "title": t, "position": n}
                    for n, t in enumerate(p["buckets"])
                ]
            }
        if parts[2:] == ["views", str(view), "buckets", "tasks"]:
            markdown = "format=markdown" in query
            params = dict(
                pair.split("=", 1) for pair in query.split("&") if "=" in pair
            )
            page = int(params.get("page", 1))
            per_page = min(int(params.get("per_page", 100)), 100)

            def described(c):
                if markdown and "description_markdown" in c:
                    c = dict(c)
                    c["description"] = c["description_markdown"]
                return c

            def column(n, t):
                cards = [c for c in p["cards"] if c.get("bucket_id") == 200 + n]
                start = (page - 1) * per_page
                return {
                    "id": 200 + n,
                    "title": t,
                    "position": n,
                    "count": len(cards),
                    "tasks": [described(c) for c in cards[start : start + per_page]],
                }

            return {"items": [column(n, t) for n, t in enumerate(p["buckets"])]}
        if parts[2:] == ["tasks"]:
            return {"items": p["cards"], "total": len(p["cards"])}
        raise AssertionError("unexpected path %s" % path)

    return fetch


class AuditChecks(unittest.TestCase):
    def test_check_1_reports_kindless_and_priority_zero(self):
        got = AUDIT.findings(
            [card(id=4, labels=[], priority=0)], project(), set()
        )
        self.assertEqual(checks(got), [(4, 1)])
        self.assertIn("kind", got[0].message)
        self.assertIn("priority", got[0].message)

    def test_check_1_ignores_features_and_stories(self):
        for kind in ("feature", "story"):
            got = AUDIT.findings(
                [card(labels=[{"title": kind}], priority=0)], project(), set()
            )
            self.assertEqual(got, [])

    def test_check_2_reports_markdown_stored_as_characters(self):
        body = "Docs: [the page](https://example.org/page)"
        got = AUDIT.findings([card(description=body)], project(), set())
        self.assertEqual(checks(got), [(1, 2)])
        converted = 'Docs: <a href="https://example.org/page">the page</a>'
        self.assertEqual(
            AUDIT.findings([card(description=converted)], project(), set()), []
        )

    def test_check_3_reports_removed_block_lines_in_markdown_and_html(self):
        bodies = [
            "repo: https://github.com/o/r\nsite: none\n\nDo it.",
            "- **repo:** https://github.com/o/r\n- **docs:** none\n\nDo it.",
            "<p>repo: r</p>",
            (
                "<ul>\n<li><strong>repo:</strong> r</li>\n"
                "<li><strong>docs:</strong> none</li>\n</ul>"
            ),
        ]
        for body in bodies:
            with self.subTest(body=body):
                got = AUDIT.findings([card(description=body)], project(), set())
                self.assertEqual(checks(got), [(1, 3)])
        plain = '<p>Docs: <a href="https://example.org/page">the page</a></p>'
        self.assertEqual(
            AUDIT.findings([card(description=plain)], project(), set()), []
        )

    def test_check_3_leaves_a_link_wrapped_block_label_alone(self):
        body = '<p><a href="https://example.org">repo: x</a></p>'
        self.assertEqual(
            AUDIT.findings([card(description=body)], project(), set()), []
        )

    def test_check_4_reports_branch_links_and_accepts_durable_refs(self):
        body = 'See <a href="https://github.com/o/r/tree/feature/x">the branch</a>.'
        self.assertEqual(
            checks(AUDIT.findings([card(description=body)], project(), set())),
            [(1, 4)],
        )
        for ref in ("develop", "main"):
            body = 'See <a href="https://github.com/o/r/blob/%s/docs/x.md">file</a>.' % ref
            self.assertEqual(
                AUDIT.findings([card(description=body)], project(), set()), []
            )

    def test_check_5_reports_absolute_and_dead_task_links(self):
        for host in ("vikunja.kub.internal", "vikunja.kub.local"):
            body = 'See <a href="https://%s/tasks/704">the card</a>.' % host
            got = AUDIT.findings([card(description=body)], project(), {704})
            self.assertEqual(checks(got), [(1, 5)])
            self.assertIn(host, got[0].message)
        dead = 'Cards: <a href="/tasks/999">/tasks/999</a>'
        got = AUDIT.findings([card(description=dead)], project(), {704})
        self.assertEqual(checks(got), [(1, 5)])
        self.assertIn("999", got[0].message)
        live = 'Cards: <a href="/tasks/704">/tasks/704</a>'
        self.assertEqual(
            AUDIT.findings([card(description=live)], project(), {704}), []
        )

    def frozen_card(self, **kw):
        base = {
            "labels": [{"title": "task"}, {"title": "frozen"}],
            "hex_color": "6e7781",
            "start_date": "2026-11-22T00:00:00Z",
            "due_date": "2027-01-15T00:00:00Z",
            "reminders": [
                {
                    "reminder": "2027-01-14T09:00:00Z",
                    "relative_period": -86400,
                    "relative_to": "due_date",
                }
            ],
            "assignees": [{"id": 1}],
            "related_tasks": {"blocked": [{"id": 20}], "blocking": []},
            "comments": [{"comment": "Frozen 2026-11-22 - waits on a provider."}],
        }
        base.update(kw)
        return card(**base)

    def test_check_6_names_every_missing_frozen_record(self):
        self.assertEqual(
            AUDIT.findings([self.frozen_card()], project(), set()), []
        )
        got = AUDIT.findings(
            [
                self.frozen_card(
                    hex_color="",
                    start_date="",
                    due_date="",
                    reminders=[],
                    assignees=[],
                )
            ],
            project(),
            set(),
        )
        self.assertEqual(checks(got), [(1, 6)])
        for word in ("start_date", "due_date", "reminder", "6e7781", "operator"):
            self.assertIn(word, got[0].message)
        wrong_reminder = AUDIT.findings(
            [
                self.frozen_card(
                    reminders=[{"relative_period": 0, "relative_to": "due_date"}]
                )
            ],
            project(),
            set(),
        )
        self.assertEqual(checks(wrong_reminder), [(1, 6)])

    def test_check_7_wants_a_relation_or_freeze_comment(self):
        got = AUDIT.findings(
            [
                self.frozen_card(
                    related_tasks={"blocked": [], "blocking": []}, comments=[]
                )
            ],
            project(),
            set(),
        )
        self.assertEqual(checks(got), [(1, 7)])
        done = AUDIT.findings(
            [self.frozen_card(bucket="Done", due_date="", reminders=[])],
            project(),
            set(),
        )
        self.assertEqual(done, [])

    HANDOVER = (
        "Handover\n"
        "PR: [#123](https://github.com/vyrtualsynthese/config/pull/123)\n"
        "Cards: [/tasks/704](/tasks/704)"
    )

    def validation(self, **kw):
        base = {"bucket": "Validation", "percent_done": 1.0}
        base.update(kw)
        return card(**base)

    def test_check_8_requires_a_clickable_handover(self):
        self.assertEqual(
            checks(
                AUDIT.findings(
                    [self.validation()], project(), {704}
                )
            ),
            [(1, 8)],
        )
        clean = self.validation(comments=[{"comment": self.HANDOVER}])
        self.assertEqual(AUDIT.findings([clean], project(), {704}), [])
        no_cards = self.validation(comments=[{"comment": "Handover\nPR: none"}])
        self.assertEqual(checks(AUDIT.findings([no_cards], project(), set())), [(1, 8)])
        dead = self.validation(
            comments=[{"comment": "Handover\nPR: none\nCards: [/tasks/999](/tasks/999)"}]
        )
        got = AUDIT.findings([dead], project(), {704})
        self.assertEqual(checks(got), [(1, 8)])
        self.assertIn("999", got[0].message)

    def test_check_8_reads_a_handover_stored_as_html(self):
        stored = (
            "<p>Handover</p>\n"
            '<p>PR: <a href="https://github.com/o/r/pull/123">#123</a></p>\n'
            '<p>Cards: <a href="/tasks/704">/tasks/704</a></p>'
        )
        got = AUDIT.findings(
            [self.validation(comments=[{"comment": stored}])], project(), {704}
        )
        self.assertEqual(got, [])

    def test_check_9_reports_done_after_change_without_handover(self):
        got = AUDIT.findings(
            [card(bucket="Done", done=True, done_at="2026-11-27T10:00:00Z")],
            project(),
            set(),
        )
        self.assertEqual(checks(got), [(1, 9)])
        old = card(
            bucket="Done",
            done=True,
            done_at="2026-11-25T10:00:00Z",
            comments=[{"comment": "Accepted"}],
        )
        self.assertEqual(AUDIT.findings([old], project(), set()), [])
        handed = card(
            bucket="Done",
            done=True,
            done_at="2026-11-27T10:00:00Z",
            comments=[{"comment": self.HANDOVER}],
        )
        self.assertEqual(AUDIT.findings([handed], project(), set()), [])

    def test_check_10_counts_markdown_characters_only(self):
        self.assertEqual(
            AUDIT.findings([card(description="x" * 2500)], project(), set()), []
        )
        got = AUDIT.findings([card(description="x" * 2501)], project(), set())
        self.assertEqual(checks(got), [(1, 10)])
        tall = "\n".join("line %d" % n for n in range(40))
        self.assertEqual(
            AUDIT.findings([card(description=tall)], project(), set()), []
        )
        links = "See [one](https://example.com/one) and [two](https://example.com/two). "
        markdown = links + "x" * (2400 - len(links))
        html = "<p>" + "x" * 2501 + "</p>"
        body = card(description=html, description_markdown=markdown)
        self.assertEqual(AUDIT.findings([body], project(), set()), [])

    def test_check_11_places_waiting_cards_below_blockers_and_in_band(self):
        blocker = card(id=2, position=2, priority=3)
        above = card(
            id=1,
            position=1,
            priority=3,
            related_tasks={"blocked": [{"id": 2}], "blocking": []},
        )
        self.assertEqual(
            checks(AUDIT.findings([above, blocker], project(), set())), [(1, 11)]
        )
        below = card(
            id=1,
            position=3,
            priority=2,
            related_tasks={"blocked": [{"id": 2}], "blocking": []},
        )
        self.assertEqual(
            AUDIT.findings([below, blocker], project(), set()), []
        )
        released = card(id=2, position=2, bucket="Done", done=False)
        self.assertEqual(
            AUDIT.findings([above, released], project(), set()), []
        )
        low = card(id=2, position=1, priority=1)
        high = card(id=1, position=2, priority=2)
        got = AUDIT.findings([high, low], project(), set())
        self.assertEqual(checks(got), [(1, 11)])
        self.assertIn("lower priority", got[0].message)

    def test_check_12_wants_six_contract_buckets_in_order(self):
        got = AUDIT.findings(
            [], project(bucket_titles=["Idea", "Backlog", "Shaping"]), set()
        )
        self.assertEqual(checks(got), [(0, 12)])
        self.assertEqual(AUDIT.findings([], project(), set()), [])
        empty = AUDIT.findings([], project(bucket_titles=[], task_count=0), set())
        self.assertEqual(empty, [])

    def test_check_13_progress_matches_the_column(self):
        cases = [
            card(bucket="Backlog", percent_done=0.5),
            card(bucket="Doing", percent_done=1.0),
            card(bucket="Validation", percent_done=0.5),
        ]
        for body in cases:
            with self.subTest(bucket=body["bucket"]):
                self.assertEqual(checks(AUDIT.check_13(body)), [(1, 13)])
        for bucket, progress in (("Backlog", 0.0), ("Doing", 0.5), ("Validation", 1.0)):
            body = card(bucket=bucket, percent_done=progress)
            self.assertEqual(AUDIT.check_13(body), [])

    def test_check_14_requires_every_handover_fact_on_recent_cards(self):
        recent = "2026-12-08T10:00:00+01:00"
        short = self.validation(
            description="<p>What changed.</p>\n<p>Verification: $ true</p>",
            comments=[
                {
                    "comment": "Handover\nPR: none\nCards: none",
                    "created": recent,
                }
            ],
        )
        self.assertEqual(checks(AUDIT.check_14(short)), [(1, 14)])
        clean = self.validation(
            description="<p>What changed.</p>\n<p>Verification: $ true</p>",
            comments=[
                {
                    "comment": "Handover\nPR: none\nCards: none\nMemory: probe",
                    "created": recent,
                }
            ],
        )
        self.assertEqual(AUDIT.check_14(clean), [])
        old = card(
            bucket="Validation",
            percent_done=1.0,
            comments=[
                {
                    "comment": "Handover\nPR: none\nCards: none",
                    "created": "2026-11-30T20:46:37+01:00",
                }
            ],
            description="What changed",
        )
        self.assertEqual(AUDIT.check_14(old), [])

    def test_check_15_wants_the_view_done_bucket_to_be_the_done_column(self):
        done = 200 + BUCKETS.index("Done")
        self.assertEqual(
            AUDIT.findings([], project(done_bucket_id=done), set()), []
        )
        for broken in (0, done - 1):
            got = AUDIT.findings([], project(done_bucket_id=broken), set())
            self.assertEqual(checks(got), [(0, 15)])
            self.assertIn("done", got[0].message)
        empty = project(task_count=0, done_bucket_id=0)
        self.assertEqual(AUDIT.findings([], empty, set()), [])

    def test_check_16_flags_a_handover_left_in_doing_until_claimed(self):
        stale = card(
            bucket="Doing",
            percent_done=0.5,
            comments=[
                {
                    "comment": "Handover\nPR: none\nCards: none",
                    "created": "2026-12-08T01:00:00+01:00",
                }
            ],
        )
        self.assertEqual(checks(AUDIT.check_16(stale)), [(1, 16)])
        resumed = dict(
            stale,
            comments=stale["comments"]
            + [
                {
                    "comment": "Claim: Prerequisites:\nnone - carried",
                    "created": "2026-12-08T02:00:00+01:00",
                }
            ],
        )
        self.assertEqual(AUDIT.check_16(resumed), [])
        html_claim = dict(
            stale,
            comments=stale["comments"]
            + [
                {
                    "comment": (
                        "<p>Claim: Prerequisites:</p>\n<ul>\n"
                        "<li>docs, read</li>\n</ul>"
                    ),
                    "created": "2026-12-08T02:00:00+01:00",
                }
            ],
        )
        self.assertEqual(AUDIT.check_16(html_claim), [])
        parked = dict(
            stale,
            comments=stale["comments"]
            + [
                {
                    "comment": "Parked: waiting on the operator",
                    "created": "2026-12-08T02:00:00+01:00",
                }
            ],
        )
        self.assertEqual(AUDIT.check_16(parked), [])
        finished = dict(stale, percent_done=1.0)
        self.assertEqual(AUDIT.check_16(finished), [])

    def test_check_17_wants_waiting_label_and_reason_together(self):
        held = card(
            labels=[{"title": "task"}, {"title": "waiting"}],
            comments=[{"comment": "Waiting: #54192 is still open."}],
        )
        self.assertEqual(AUDIT.check_17(held), [])
        unlabelled = card(comments=[{"comment": "Waiting: #54192 is still open."}])
        self.assertIn("without the waiting label", AUDIT.check_17(unlabelled)[0].message)
        unexplained = card(labels=[{"title": "task"}, {"title": "waiting"}])
        self.assertIn(
            "without a `Waiting:` reason", AUDIT.check_17(unexplained)[0].message
        )

    def test_check_18_reports_the_markdown_placeholder(self):
        got = AUDIT.findings(
            [card(description="<!-- raw HTML omitted -->")], project(), set()
        )
        self.assertEqual(checks(got), [(1, 18)])
        self.assertEqual(
            AUDIT.findings([card(description="A real body.")], project(), set()), []
        )

    def test_normalize_task_empty_vikunja_fields(self):
        norm = AUDIT.normalize_task(
            raw(
                bucket_id=201,
                description=None,
                reminders=None,
                assignees=None,
                labels=None,
                related_tasks=None,
            ),
            {201: "Backlog"},
        )
        self.assertEqual(norm["start_date"], "")
        self.assertEqual(norm["due_date"], "")
        self.assertEqual(norm["done_at"], "")
        self.assertEqual(norm["description"], "")
        self.assertEqual(norm["description_markdown"], "")
        self.assertEqual(norm["reminders"], [])
        self.assertEqual(norm["assignees"], [])
        self.assertEqual(norm["labels"], [])
        self.assertEqual(norm["comments"], [])
        self.assertEqual(norm["related_tasks"], {"blocked": [], "blocking": []})
        self.assertEqual(norm["bucket"], "Backlog")


class StoredBodyReader(unittest.TestCase):
    STORED_HANDOVER = (
        "<p>Handover</p>\n"
        '<p>PR: <a href="https://github.com/vyrtualsynthese/config/pull/123" '
        'rel="nofollow">#123</a></p>\n'
        '<p>Cards: <a href="https://vikunja.kub.internal/tasks/704" '
        'rel="nofollow">/tasks/704</a></p>\n'
        "<p>Memory: probe</p>\n"
        "<p>Verification: the suite passes</p>"
    )

    def test_plain_text_with_a_block_tag_is_read_as_markup(self):
        self.assertEqual(AUDIT.stored_text("plain <td>text</td>"), "plain\ntext")

    def test_plain_text_is_left_alone(self):
        plain = "Handover\nPR: none\nCards: none\nMemory: <the summary>"
        self.assertEqual(AUDIT.stored_text(plain), plain)

    def test_html_comment_returns_to_markdown_lines(self):
        got = AUDIT.stored_text(self.STORED_HANDOVER)
        self.assertIn(
            "PR: [#123](https://github.com/vyrtualsynthese/config/pull/123)", got
        )
        self.assertIn(
            "Cards: [/tasks/704](https://vikunja.kub.internal/tasks/704)", got
        )
        self.assertNotIn("<p>", got)
        self.assertIn("Memory: probe", got)

    def test_entities_and_nbsp_are_decoded(self):
        got = AUDIT.stored_text(
            "<p>A &amp; B &lt;x&gt; &quot;q&quot; it&#39;s&nbsp;here</p>"
        )
        self.assertEqual(got, 'A & B <x> "q" it\'s here')

    def test_br_is_a_line_break_in_the_shared_tag_list(self):
        self.assertEqual(AUDIT.stored_text("PR: none<br>Cards: none"), "PR: none\nCards: none")
        self.assertEqual(AUDIT.stored_text("<p>a<br/>b</p>"), "a\nb")

    def test_table_markup_is_read_by_the_same_reader(self):
        got = AUDIT.stored_text(
            "<table><tr><td>first</td><td>second</td></tr></table>"
        )
        self.assertEqual([line.strip() for line in got.splitlines() if line.strip()], ["first", "second"])

    def test_list_items_and_paragraphs_keep_block_boundaries(self):
        got = AUDIT.stored_text(
            "<p>Claim: Prerequisites:</p>\n<ul>\n"
            "<li>docs, read</li>\n<li>another card checked</li>\n</ul>"
        )
        lines = [line.strip() for line in got.splitlines()]
        self.assertEqual(lines[0], "Claim: Prerequisites:")
        self.assertIn("- docs, read", lines)
        self.assertIn("- another card checked", lines)
        self.assertTrue(AUDIT.opens_with_claim(got))

    def test_one_reader_serves_descriptions_and_comments(self):
        self.assertTrue(hasattr(AUDIT, "stored_text"))
        self.assertFalse(
            hasattr(AUDIT, "body_text"),
            "body_text must not remain a second reader beside stored_text",
        )


class AuditMain(unittest.TestCase):
    def run_main(self, argv, fetch=None):
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = AUDIT.main(argv, fetch=fetch)
        return code, out.getvalue(), err.getvalue()

    def test_help_exits_0_in_process(self):
        code, out, err = self.run_main(["--help"])
        self.assertEqual(code, 0)
        self.assertIn("usage:", out)
        self.assertEqual(err, "")

    def test_help_exits_0_from_a_copy_with_no_board_modules(self):
        with tempfile.TemporaryDirectory() as home:
            script = Path(home) / "audit.py"
            shutil.copyfile(AUDIT_PATH, script)
            env = {
                key: value
                for key, value in os.environ.items()
                if key not in ("VIKUNJA_BOARD_DIR", "VIKUNJA_MCP_TOKEN")
            }
            env["HOME"] = home
            result = subprocess.run(
                [sys.executable, str(script), "--help"],
                capture_output=True,
                text=True,
                env=env,
            )
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("usage:", result.stdout)

    def test_missing_token_exits_2(self):
        def boom(path):
            raise AssertionError("no request without a token")

        with mock.patch.dict(os.environ, {}, clear=False):
            os.environ.pop("VIKUNJA_MCP_TOKEN", None)
            code, out, err = self.run_main(["--all"], fetch=boom)
        self.assertEqual(code, 2)
        self.assertIn("VIKUNJA_MCP_TOKEN", err)

    def test_transport_failure_exits_2_and_names_it(self):
        def offline(path):
            raise urllib.error.URLError("Temporary failure in name resolution")

        with mock.patch.dict(os.environ, {"VIKUNJA_MCP_TOKEN": "test"}):
            code, out, err = self.run_main(["--project", "7"], fetch=offline)
        self.assertEqual(code, 2)
        self.assertIn("Temporary failure in name resolution", err)

    def test_alerts_is_refused_by_name_and_by_id(self):
        def boom(path):
            raise AssertionError("alerts is refused before any request")

        for target in ("alerts", "9"):
            with self.subTest(target=target):
                with mock.patch.dict(os.environ, {"VIKUNJA_MCP_TOKEN": "test"}):
                    code, out, err = self.run_main(
                        ["--project", target], fetch=boom
                    )
                self.assertEqual(code, 2)
                self.assertIn("Alertmanager", err)

    def test_unknown_target_exits_2(self):
        fetch = board({7: {"title": "demo", "buckets": BUCKETS, "cards": []}})
        with mock.patch.dict(os.environ, {"VIKUNJA_MCP_TOKEN": "test"}):
            code, out, err = self.run_main(["--project", "nope"], fetch=fetch)
        self.assertEqual(code, 2)
        self.assertIn("nope", err)

    def test_clean_board_exits_0_and_a_finding_exits_1(self):
        clean = board({7: {"title": "demo", "buckets": BUCKETS, "cards": [raw()]}})
        with mock.patch.dict(os.environ, {"VIKUNJA_MCP_TOKEN": "test"}):
            code, out, err = self.run_main(["--project", "7"], fetch=clean)
        self.assertEqual(code, 0)
        self.assertIn("findings: 0", out)
        dirty = board(
            {
                7: {
                    "title": "demo",
                    "buckets": BUCKETS,
                    "cards": [raw(id=4, labels=[], priority=0)],
                }
            }
        )
        with mock.patch.dict(os.environ, {"VIKUNJA_MCP_TOKEN": "test"}):
            code, out, err = self.run_main(["--project", "7"], fetch=dirty)
        self.assertEqual(code, 1)
        self.assertIn("#4 check 1", out)

    def test_all_skips_the_alerting_project(self):
        fetch = board(
            {
                7: {"title": "demo", "buckets": BUCKETS, "cards": []},
                9: {
                    "title": "alerts",
                    "buckets": BUCKETS,
                    "cards": [raw(id=90, priority=0)],
                },
            }
        )
        with mock.patch.dict(os.environ, {"VIKUNJA_MCP_TOKEN": "test"}):
            code, out, err = self.run_main(["--all"], fetch=fetch)
        self.assertEqual(code, 0)

    def test_project_run_does_not_read_other_projects_task_lists(self):
        fetch = board(
            {
                7: {"title": "demo", "buckets": BUCKETS, "cards": [raw()]},
                8: {
                    "title": "other",
                    "buckets": BUCKETS,
                    "cards": [raw(id=20, priority=0)],
                },
            }
        )
        seen = []

        def spy(path):
            seen.append(path)
            return fetch(path)

        with mock.patch.dict(os.environ, {"VIKUNJA_MCP_TOKEN": "test"}):
            code, out, err = self.run_main(["--project", "7"], fetch=spy)
        self.assertEqual(code, 0)
        self.assertFalse(
            [path for path in seen if path.startswith("/projects/8")],
            "a --project run read another project's board or tasks",
        )
        self.assertFalse(
            [path for path in seen if path.startswith("/projects/7/tasks") or path.startswith("/projects/8/tasks")]
        )

    def test_markdown_read_does_not_page_the_done_column(self):
        cards = [raw(id=100 + n, bucket_id=205) for n in range(101)]
        cards.append(raw(id=1, bucket_id=202))
        fetch = board({7: {"title": "demo", "buckets": BUCKETS, "cards": cards}})
        seen = []

        def spy(path):
            seen.append(path)
            return fetch(path)

        with mock.patch.dict(os.environ, {"VIKUNJA_MCP_TOKEN": "test"}):
            code, out, err = self.run_main(["--project", "7"], fetch=spy)
        self.assertEqual(code, 0)
        markdown_pages = [
            path
            for path in seen
            if "format=markdown" in path and "page=2" in path
        ]
        self.assertEqual(markdown_pages, [])

    def test_task_reads_only_its_own_comments_and_filters_findings(self):
        clean = "Handover\nPR: none\nCards: none"
        fetch = board(
            {
                7: {
                    "title": "demo",
                    "buckets": BUCKETS,
                    "cards": [
                        raw(
                            id=10,
                            bucket_id=204,
                            percent_done=1.0,
                            comments_raw=[{"comment": clean}],
                        ),
                        raw(id=11, bucket_id=202, priority=0),
                        raw(id=12, bucket_id=203, percent_done=0.5),
                    ],
                }
            }
        )
        seen = []

        def spy(path):
            seen.append(path)
            return fetch(path)

        with mock.patch.dict(os.environ, {"VIKUNJA_MCP_TOKEN": "test"}):
            code, out, err = self.run_main(
                ["--project", "7", "--task", "10"], fetch=spy
            )
        self.assertEqual(code, 0)
        self.assertIn("findings: 0", out)
        self.assertEqual(
            [path for path in seen if path.endswith("/comments")],
            ["/tasks/10/comments"],
        )
        with mock.patch.dict(os.environ, {"VIKUNJA_MCP_TOKEN": "test"}):
            code, out, err = self.run_main(["--project", "7"], fetch=fetch)
        self.assertEqual(code, 1)
        self.assertIn("#11 check 1", out)

    def test_task_keeps_a_project_finding(self):
        fetch = board(
            {
                7: {
                    "title": "demo",
                    "buckets": ["Idea", "Backlog"],
                    "cards": [raw(id=10, bucket_id=201)],
                }
            }
        )
        with mock.patch.dict(os.environ, {"VIKUNJA_MCP_TOKEN": "test"}):
            code, out, err = self.run_main(
                ["--project", "7", "--task", "10"], fetch=fetch
            )
        self.assertEqual(code, 1)
        self.assertIn("check 12", out)

    def test_task_unknown_card_errors_and_scopes_waivers(self):
        fetch = board(
            {
                7: {
                    "title": "demo",
                    "buckets": BUCKETS,
                    "cards": [raw(id=10, bucket_id=202)],
                }
            }
        )
        with mock.patch.dict(os.environ, {"VIKUNJA_MCP_TOKEN": "test"}):
            code, out, err = self.run_main(
                ["--project", "7", "--task", "999"], fetch=fetch
            )
        self.assertEqual(code, 2)
        self.assertIn("999", err)
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "waivers.txt"
            path.write_text("480 1 another card's waiver\n")
            with mock.patch.dict(os.environ, {"VIKUNJA_MCP_TOKEN": "test"}):
                code, out, err = self.run_main(
                    ["--project", "7", "--task", "10", "--waivers", str(path)],
                    fetch=fetch,
                )
        self.assertEqual(code, 0)
        self.assertIn("stale waivers: 0", out)
        self.assertNotIn("stale waiver 480", out)

    def test_waivers_parse_and_split_active_waived_stale(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "waivers.txt"
            path.write_text("# migration left this\n4 1 the kind is the operator's call\n")
            parsed = AUDIT.parse_waivers(path)
        self.assertEqual(parsed, {(4, 1): "the kind is the operator's call"})
        active, waived, stale = AUDIT.apply_waivers(
            [AUDIT.Finding(4, 1, "no kind label")], parsed
        )
        self.assertEqual(active, [])
        self.assertEqual(stale, [])
        self.assertEqual([f.task_id for f, _ in waived], [4])
        active, waived, stale = AUDIT.apply_waivers([], {(4, 1): "gone"})
        self.assertEqual((active, waived, stale), ([], [], [(4, 1)]))
        with tempfile.TemporaryDirectory() as tmp:
            self.assertEqual(
                AUDIT.parse_waivers(Path(tmp) / "absent.txt"), {}
            )


class CheckRegistry(unittest.TestCase):
    def test_one_registry_names_every_check_and_the_skill_page_lists_it(self):
        numbers = [check.number for check in AUDIT.CHECKS]
        self.assertEqual(sorted(numbers), list(range(1, 19)))
        names = [check.name for check in AUDIT.CHECKS]
        self.assertEqual(len(set(names)), len(names))
        page = (ROOT / "skills" / "vikunja-board" / "SKILL.md").read_text(
            encoding="utf-8"
        )
        for check in AUDIT.CHECKS:
            with self.subTest(number=check.number):
                self.assertRegex(check.name, r"^[a-z][a-z0-9-]*$")
                self.assertTrue(callable(check.predicate))
                self.assertTrue(
                    check.buckets is None
                    or all(bucket in BUCKETS for bucket in check.buckets)
                )
                self.assertIn("`%s`" % check.name, page)

    def test_format_finding_prints_the_check_name_beside_its_number(self):
        self.assertEqual(
            AUDIT.format_finding(AUDIT.Finding(4, 1, "no kind label")),
            "#4 check 1 (kind-and-priority): no kind label",
        )
        self.assertEqual(
            AUDIT.format_finding(AUDIT.Finding(0, 12, "buckets are wrong")),
            "check 12 (contract-buckets): buckets are wrong",
        )

    def test_stray_bucket_keeps_the_non_done_checks(self):
        body = "Docs: [the page](https://example.org/page)"
        stray = AUDIT.findings(
            [card(bucket="Archive", description=body)], project(), set()
        )
        self.assertEqual(checks(stray), [(1, 2)])
        done = AUDIT.findings(
            [card(bucket="Done", description=body)], project(), set()
        )
        self.assertEqual(done, [])


if __name__ == "__main__":
    unittest.main()
