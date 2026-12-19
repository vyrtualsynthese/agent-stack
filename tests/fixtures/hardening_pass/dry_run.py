"""Offline dry-run fixture for the hardening pass's overlap dedupe.

Two lens readers run in their own contexts. Each gets a brief carrying only the
pass's already-filed card titles, never the other reader's block. The session
then files their candidates: under the pre-#1767 order every lens POSTs its
own cards, so the shared subject becomes two duplicate cards; under the
cluster-before-filing rule the second candidate is folded into the filed card
and the report names the merged cluster and its lenses.
"""

from dataclasses import dataclass, field


@dataclass(frozen=True)
class ReaderBrief:
    lens: str
    filed_card_titles: tuple


class ReaderContext:
    """One reader's isolated context: its brief and nothing from another reader."""

    def __init__(self, brief):
        self.brief = brief


@dataclass(frozen=True)
class Candidate:
    title: str
    subject: str
    priority: int
    evidence: str


@dataclass(frozen=True)
class Block:
    lens: str
    findings: tuple
    not_read: str
    cards: tuple


def functional_reader(context):
    if context.brief.lens != "functional":
        raise AssertionError("functional reader got lens %r" % context.brief.lens)
    return Block(
        lens="functional",
        findings=(
            "- bin/vjk exits with a traceback on an HTTP error instead of a message",
            "- README.md documents no exit codes",
        ),
        not_read="none — the fixture reads the whole functional lens",
        cards=(
            Candidate(
                title="Harden vjk error handling",
                subject="vjk-error-handling",
                priority=2,
                evidence="bin/vjk:90 exits with a traceback on an HTTP error",
            ),
            Candidate(
                title="Document vjk exit codes",
                subject="vjk-exit-codes",
                priority=1,
                evidence="README.md has no exit-code table",
            ),
        ),
    )


def observability_reader(context):
    if context.brief.lens != "observability":
        raise AssertionError("observability reader got lens %r" % context.brief.lens)
    evidence = "bin/vjk:90 emits no log or metric on an HTTP error"
    if "Harden vjk error handling" in context.brief.filed_card_titles:
        evidence += "; overlaps already-filed card 'Harden vjk error handling'"
    return Block(
        lens="observability",
        findings=(
            "- bin/vjk reports HTTP errors only by exiting",
            "- board writes leave no structured log line",
        ),
        not_read="none — the fixture reads the whole observability lens",
        cards=(
            Candidate(
                title="Harden vjk error handling",
                subject="vjk-error-handling",
                priority=2,
                evidence=evidence,
            ),
            Candidate(
                title="Add a structured log for board writes",
                subject="board-write-log",
                priority=1,
                evidence="bin/vjk:Write sends no audit line",
            ),
        ),
    )


@dataclass
class Card:
    id: int
    title: str
    subject: str
    priority: int
    lenses: list = field(default_factory=list)
    evidence: list = field(default_factory=list)


class Board:
    def __init__(self):
        self.cards = []
        self._next_id = 1

    def already_filed_titles(self):
        return tuple(card.title for card in self.cards)

    def post(self, candidate, lens):
        card = Card(
            id=self._next_id,
            title=candidate.title,
            subject=candidate.subject,
            priority=candidate.priority,
            lenses=[lens],
            evidence=[candidate.evidence],
        )
        self._next_id += 1
        self.cards.append(card)
        return card

    def fold(self, card, candidate, lens):
        if lens not in card.lenses:
            card.lenses.append(lens)
        card.evidence.append(candidate.evidence)


class Session:
    def __init__(self, board, filing):
        if filing not in ("cluster", "per-lens"):
            raise ValueError("unknown filing order: %r" % filing)
        self.board = board
        self.filing = filing

    def file_block(self, block):
        for candidate in block.cards:
            existing = None
            if self.filing == "cluster":
                existing = next(
                    (
                        card
                        for card in self.board.cards
                        if card.subject == candidate.subject
                    ),
                    None,
                )
            if existing is not None:
                self.board.fold(existing, candidate, block.lens)
            else:
                self.board.post(candidate, block.lens)


class Report:
    def __init__(self, board):
        self.board = board

    def render(self):
        lines = ["Hardening pass report", "", "Filed cards:"]
        for card in self.board.cards:
            lines.append(
                "- #%d %s — priority %d — lenses: %s"
                % (card.id, card.title, card.priority, ", ".join(card.lenses))
            )
        lines.extend(["", "Merged clusters:"])
        merged = [card for card in self.board.cards if len(card.lenses) > 1]
        if merged:
            for card in merged:
                lines.append("- %s — %s" % (card.title, ", ".join(card.lenses)))
        else:
            lines.append("- none")
        return "\n".join(lines)


@dataclass(frozen=True)
class DryRunResult:
    board: Board
    report: Report
    contexts: tuple
    blocks: tuple


def run(filing="cluster"):
    board = Board()
    session = Session(board, filing)

    first = ReaderContext(
        ReaderBrief(
            lens="functional",
            filed_card_titles=board.already_filed_titles(),
        )
    )
    first_block = functional_reader(first)
    session.file_block(first_block)

    second = ReaderContext(
        ReaderBrief(
            lens="observability",
            filed_card_titles=board.already_filed_titles(),
        )
    )
    second_block = observability_reader(second)
    session.file_block(second_block)

    return DryRunResult(
        board=board,
        report=Report(board),
        contexts=(first, second),
        blocks=(first_block, second_block),
    )


def verify(result):
    problems = []
    first, second = result.contexts
    if first is second:
        problems.append("both readers share one context")
    if first.brief.filed_card_titles != ():
        problems.append(
            "first reader saw filed titles: %r" % (first.brief.filed_card_titles,)
        )
    expected_titles = ("Harden vjk error handling", "Document vjk exit codes")
    if second.brief.filed_card_titles != expected_titles:
        problems.append(
            "second reader got filed titles %r, expected %r"
            % (second.brief.filed_card_titles, expected_titles)
        )
    for context in (first, second):
        if set(vars(context)) != {"brief"}:
            problems.append("reader context carries more than its brief")

    by_subject = {}
    for card in result.board.cards:
        by_subject.setdefault(card.subject, []).append(card)
    for subject, cards in sorted(by_subject.items()):
        if len(cards) > 1:
            problems.append(
                "duplicate card(s) for cluster %s: %s"
                % (subject, ", ".join(card.title for card in cards))
            )
    expected_subjects = sorted(
        {card.subject for block in result.blocks for card in block.cards}
    )
    if sorted(by_subject) != expected_subjects:
        problems.append(
            "filed subjects %r do not match the candidates %r"
            % (sorted(by_subject), expected_subjects)
        )

    overlap = by_subject.get("vjk-error-handling", [])
    if len(overlap) != 1:
        problems.append(
            "the overlapping cluster should be one card, got %d" % len(overlap)
        )
    elif overlap[0].lenses != ["functional", "observability"]:
        problems.append(
            "the merged cluster does not name every lens: %r" % overlap[0].lenses
        )
    elif len(overlap[0].evidence) < 2:
        problems.append("the merged cluster does not carry both evidence lines")

    rendered = result.report.render()
    merged_section = rendered.split("Merged clusters:", 1)[-1]
    for needed in ("Harden vjk error handling", "functional", "observability"):
        if needed not in merged_section:
            problems.append(
                "report does not name the merged cluster and its lenses: missing %r"
                % needed
            )
    return problems


def assert_clean(result):
    problems = verify(result)
    if problems:
        raise AssertionError("; ".join(problems))
