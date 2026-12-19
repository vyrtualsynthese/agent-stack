"""The hardening-pass overlap dry run: two readers in separate contexts, no network.

`tests/fixtures/hardening_pass` models the filing order. The pre-#1767 order
posts each lens's candidates independently, so overlapping findings become
duplicate cards; the cluster rule files one card per distinct subject and
names the merged cluster in the report.
"""

import importlib.util
import unittest
from pathlib import Path

FIXTURE = Path(__file__).resolve().parent / "fixtures" / "hardening_pass" / "dry_run.py"


def load():
    spec = importlib.util.spec_from_file_location("hardening_pass_dry_run", FIXTURE)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


DRY_RUN = load()


class HardeningPassDryRun(unittest.TestCase):
    def test_pre_1767_per_lens_filing_produces_duplicate_cards(self):
        result = DRY_RUN.run(filing="per-lens")
        problems = DRY_RUN.verify(result)
        duplicates = [
            problem
            for problem in problems
            if "duplicate card" in problem and "Harden vjk error handling" in problem
        ]
        self.assertTrue(
            duplicates,
            "the per-lens filing order must show duplicate cards: %s" % problems,
        )
        with self.assertRaises(AssertionError):
            DRY_RUN.assert_clean(result)

    def test_each_reader_has_its_own_context_and_only_already_filed_titles(self):
        result = DRY_RUN.run(filing="cluster")
        first, second = result.contexts
        self.assertIsNot(first, second)
        self.assertEqual(first.brief.filed_card_titles, ())
        self.assertEqual(
            second.brief.filed_card_titles,
            ("Harden vjk error handling", "Document vjk exit codes"),
        )
        self.assertEqual(set(vars(first)), {"brief"})
        self.assertEqual(set(vars(second)), {"brief"})

    def test_cluster_rule_files_one_card_per_distinct_cluster(self):
        result = DRY_RUN.run(filing="cluster")
        self.assertEqual(DRY_RUN.verify(result), [])
        DRY_RUN.assert_clean(result)
        self.assertEqual(
            [card.title for card in result.board.cards],
            [
                "Harden vjk error handling",
                "Document vjk exit codes",
                "Add a structured log for board writes",
            ],
        )
        overlap = result.board.cards[0]
        self.assertEqual(overlap.lenses, ["functional", "observability"])
        self.assertEqual(len(overlap.evidence), 2)
        self.assertIn("overlaps already-filed card", overlap.evidence[1])
        self.assertIn(
            "Harden vjk error handling — functional, observability",
            result.report.render(),
        )


if __name__ == "__main__":
    unittest.main()
