"""audit — the read-only check of the board contract.

One door: the shared `client.Api` transport, with the bot's token. The loader
turns Vikunja's JSON into plain card dicts; the checks are pure functions over
those dicts, so every rule is tested with no network by `tests/test_audit.py`
from the fixture board modules in `tests/fixtures/board/`.

Exit 0 when the board is clean, 1 on any active finding, 2 when the token is
missing or the target is not a board. It fixes nothing: the skill's recipes
do, and a waiver in `waivers.txt` records a finding the operator accepted.
"""

import argparse
import os
import re
import sys
import urllib.error
from html.parser import HTMLParser
from pathlib import Path
from typing import Any, Callable, Dict, Iterable, List, NamedTuple, Optional, Set, Tuple


# The board modules are the instance's, not this repository's: `audit.py` is the
# shared skill and the code it checks the board with stays private. Name that
# directory with `VIKUNJA_BOARD_DIR`, or let one of the conventional homes
# answer: the instance's `~/.config/opencode/board`, then `opencode/board/` at an
# ancestor of this file outside this repository's tree (so the config checkout
# that carries the skill as a submodule is searched, this repository is not),
# then `~/.opencode/board`. The repository root is fixed by this file's layout,
# <root>/skills/vikunja-board/audit.py, so the exclusion needs no `.git` marker;
# an `opencode/board/` committed here is never imported and run with the
# session's environment.
def _board_dir() -> Optional[Path]:
    here = Path(__file__).resolve()
    own_root = here.parents[2] if len(here.parents) > 2 else here.parent
    candidates: List[Path] = []
    if os.environ.get("VIKUNJA_BOARD_DIR"):
        candidates.append(Path(os.environ["VIKUNJA_BOARD_DIR"]).expanduser())
    candidates.append(Path.home() / ".config" / "opencode" / "board")
    for parent in here.parents:
        candidate = (parent / "opencode" / "board").resolve()
        if candidate == own_root or own_root in candidate.parents:
            continue
        candidates.append(candidate)
    candidates.append(Path.home() / ".opencode" / "board")
    for candidate in candidates:
        if (candidate / "cardstate.py").is_file():
            return candidate
    return None


_BOARD = _board_dir()
# `--help` must answer 0 even from a checkout with no board modules: argparse
# needs none, and the board imports are only reached by a real run.
_HELP_ONLY = _BOARD is None and any(
    arg in ("-h", "--help") for arg in sys.argv[1:]
)
if _BOARD is None and not _HELP_ONLY:
    print(
        "audit: no board modules found; set VIKUNJA_BOARD_DIR to the directory "
        "holding cardstate.py (the instance's opencode/board)",
        file=sys.stderr,
    )
    raise SystemExit(2)
if _BOARD is not None:
    # The one statement of what "done" means. The column is the authority and
    # the raw flag is only a hint; see `cardstate`.
    sys.path.insert(0, str(_BOARD))
if not _HELP_ONLY:
    import cardbody  # noqa: E402 — imported after the board path is on sys.path
    import cardstate  # noqa: E402 — imported after the board path is on sys.path
    import client  # noqa: E402 — the board's one transport
    import handover  # noqa: E402 — the handover facts and their shapes
    import pager  # noqa: E402 — the board read, one page at a time
    import waiting  # noqa: E402 — the gate for a card that cannot start yet

KIND_LABELS = ("task", "feature", "story")
OPEN_COLUMNS = ("Backlog", "Doing", "Validation")
CONTRACT_BUCKETS = ("Idea", "Shaping", "Backlog", "Doing", "Validation", "Done")
# Vikunja flips `done` from the move alone, by comparing the target bucket to the
# view's `done_bucket_id`; check 15 is what keeps that id pointing at this bucket.
DONE_BUCKET = "Done"
NON_DONE_BUCKETS = tuple(b for b in CONTRACT_BUCKETS if b != DONE_BUCKET)
CHANGE_DATE = "2026-11-26"
# The handover-facts rule ships after the cards already in Validation wrote
# theirs, so it judges only what is written from 2026-12-01 on.
HANDOVER_FACTS_DATE = "2026-11-30"
# The human-readable summary rule ships after the cards and handovers already
# written, so it judges only what is created or handed over from this date on.
SUMMARY_RULE_SINCE = "2027-01-15"
ALERTS = ("alerts", 9)
EMPTY_DATE = "0001-"
FROZEN_COLOUR = "6e7781"
OPERATOR_ID = 1
# What a Markdown read answers for an HTML block it will not render. A body
# written through `X-Vikunja-Format: markdown` with nothing in it stores the same
# comment, so both read as this (check 18).
PLACEHOLDER = "<!-- raw HTML omitted -->"
DURABLE_REFS = ("develop", "main", "master")
GITHUB_REF = re.compile(
    r"github\.com/[^/\s\"'<>]+/[^/\s\"'<>]+/(?:tree|blob)/([^/\s\"'<>?#]+)"
)
TASK_LINK = re.compile(r"/tasks/(\d+)")
# The retired five-line block: the four keys as a header or a bold bullet, and
# `docs` only as the migration's bold bullet, because a plain `Docs:` line is
# still part of the contract.
REMOVED_BLOCK_LINE = re.compile(
    r"^\s*(?:[-*+]\s+)?(?:\*\*|__)?(repo|site|branch|pr)(?:\*\*|__)?:",
    re.IGNORECASE,
)
REMOVED_BLOCK_BULLET = re.compile(
    r"^\s*[-*+]\s+(?:\*\*|__)(docs)(?:\*\*|__)?:",
    re.IGNORECASE,
)
# Both hosts: the board moved to kub.internal, and an older card still names kub.local.
ABSOLUTE_TASK_LINKS = ("vikunja.kub.internal/tasks/", "vikunja.kub.local/tasks/")

Fetcher = Callable[[str], Any]


class Finding(NamedTuple):
    """One defect: a card id (0 for a project) and the check that saw it."""

    task_id: int
    check: int
    message: str


class AuditContext(NamedTuple):
    """The board-wide data a card check needs besides the card itself."""

    instance_ids: Set[int]
    columns: Dict[str, List[Dict[str, Any]]]
    by_id: Dict[int, Dict[str, Any]]


class Check(NamedTuple):
    """One audit rule: its number, name, predicate and the buckets it covers.

    `buckets` is `None` for a project-level check; every other check runs once
    per card in one of the named buckets.
    """

    number: int
    name: str
    predicate: Callable[[Dict[str, Any], AuditContext], List[Finding]]
    buckets: Optional[Tuple[str, ...]]


def _is_empty_date(value: Any) -> bool:
    return not value or str(value).startswith(EMPTY_DATE)


def _date_value(value: Any) -> Any:
    return "" if _is_empty_date(value) else value


def _as_list(value: Any) -> List[Any]:
    return list(value) if value else []


def normalize_task(
    raw: Dict[str, Any],
    bucket_titles: Dict[int, str],
    description_markdown: Optional[str] = None,
) -> Dict[str, Any]:
    """One API task as the card dict every check reads.

    `description` is the stored HTML, which check 2 needs to tell a converted
    link from one written as characters. `description_markdown` is the same body
    read with `?format=markdown`, which is what the operator edits and what the
    budget counts; it falls back to the HTML when no such read was made.
    """
    related = raw.get("related_tasks") or {}
    description = raw.get("description") or ""
    return {
        "id": int(raw["id"]),
        "title": raw.get("title") or "",
        "description": description,
        "description_markdown": description
        if description_markdown is None
        else description_markdown,
        "priority": int(raw.get("priority") or 0),
        "percent_done": float(raw.get("percent_done") or 0.0),
        "hex_color": raw.get("hex_color") or "",
        "start_date": _date_value(raw.get("start_date")),
        "due_date": _date_value(raw.get("due_date")),
        "done": bool(raw.get("done")),
        "done_at": _date_value(raw.get("done_at")),
        "created": _date_value(raw.get("created")),
        "created_by": raw.get("created_by") or {},
        "reminders": _as_list(raw.get("reminders")),
        "assignees": _as_list(raw.get("assignees")),
        "labels": _as_list(raw.get("labels")),
        "bucket": bucket_titles.get(raw.get("bucket_id"), ""),
        "position": float(raw.get("position") or 0.0),
        "related_tasks": {
            "blocked": _as_list(related.get("blocked")),
            "blocking": _as_list(related.get("blocking")),
        },
        "comments": [],
    }


def kind_of(card: Dict[str, Any]) -> Optional[str]:
    for label in card["labels"]:
        if label.get("title") in KIND_LABELS:
            return label["title"]
    return None


def is_task(card: Dict[str, Any]) -> bool:
    """A card the agent's surface owns — a kindless card counts as a task."""
    return kind_of(card) not in ("feature", "story")


def is_frozen(card: Dict[str, Any]) -> bool:
    return any(label.get("title") == "frozen" for label in card["labels"])


def is_open(card: Dict[str, Any]) -> bool:
    """An open column and not already done: a finished card keeps no column rules.

    The column is the authority and `done` is a hint (see `cardstate`), so a
    card in `Backlog` or `Doing` that still carries a stale `done: true` is
    audited like any other open card. A card in `Done` is history even when the
    flag says false, which is the direction a dangling `done_bucket_id` leaves.
    """
    return card["bucket"] in OPEN_COLUMNS and not cardstate.is_done(
        card["bucket"], card["done"]
    )


def _open_task(card: Dict[str, Any]) -> bool:
    """An open card of a kind the column rules govern."""
    return is_open(card) and is_task(card)


def _frozen_open(card: Dict[str, Any]) -> bool:
    """A frozen card that is still in flight rather than in history."""
    return is_frozen(card) and card["bucket"] != DONE_BUCKET


def dead_task_links(text: str, instance_ids: Set[int]) -> List[int]:
    """Sorted /tasks/<id> links in `text` that name no card on the instance."""
    return sorted(
        {
            int(task_id)
            for task_id in TASK_LINK.findall(text)
            if int(task_id) not in instance_ids
        }
    )


def check_1(card: Dict[str, Any], _ctx: Optional[AuditContext] = None) -> List[Finding]:
    if not _open_task(card):
        return []
    missing = []
    if kind_of(card) is None:
        missing.append("no kind label")
    if card["priority"] == 0:
        missing.append("priority is 0")
    if not missing:
        return []
    return [Finding(card["id"], 1, ", ".join(missing))]


def check_12(project: Dict[str, Any], _ctx: Optional[AuditContext] = None) -> List[Finding]:
    if project["task_count"] == 0:
        return []
    if tuple(project["bucket_titles"]) == CONTRACT_BUCKETS:
        return []
    return [
        Finding(
            0,
            12,
            "project %r (%d): buckets are %s, expected the six in contract order"
            % (project["title"], project["id"], project["bucket_titles"]),
        )
    ]


def check_15(project: Dict[str, Any], _ctx: Optional[AuditContext] = None) -> List[Finding]:
    """The view's done bucket is its `Done` column, or `done` never flips.

    Vikunja marks a card done from the move alone: `updateTaskBucket` compares
    the target bucket against `ProjectView.DoneBucketID`, and a view whose id is
    0 or names a bucket that no longer exists marks nothing. The move answers
    200, the card sits in `Done`, and every read still says `done: false` — the
    silent state a board was found in on 2026-12-01. Creating the six contract
    buckets over a view's three seeded ones leaves exactly that: the seeded ids
    dangle, so the check asks that the id names this view's own `Done` bucket.
    """
    if project["task_count"] == 0:
        return []
    if project["done_bucket_id"] == project["done_bucket"]:
        return []
    return [
        Finding(
            0,
            15,
            "project %r (%d): done_bucket_id is %d, not the view's Done bucket (%d); "
            "a move into Done will not set the card done"
            % (
                project["title"],
                project["id"],
                project["done_bucket_id"],
                project["done_bucket"],
            ),
        )
    ]


def check_2(card: Dict[str, Any], _ctx: Optional[AuditContext] = None) -> List[Finding]:
    """A description written without `format=markdown` stores Markdown as characters."""
    description = card["description"]
    if "](" in description and "<a " not in description:
        return [Finding(card["id"], 2, "Markdown stored as characters, not a link")]
    return []


def check_3(card: Dict[str, Any], _ctx: Optional[AuditContext] = None) -> List[Finding]:
    """The block is gone: the project is the repository and the PR lives in a comment.

    The stored HTML is read as text, so `<p>repo: …</p>` is seen, and the Markdown
    body is scanned as written, so the bold bullet survives conversion without
    taking a quoted `<p>repo: …</p>` example for a block line.
    """
    if not _open_task(card):
        return []
    found = []
    for body in (stored_text(card["description"]), card["description_markdown"]):
        for line in body.splitlines():
            match = REMOVED_BLOCK_LINE.match(line) or REMOVED_BLOCK_BULLET.match(line)
            if match:
                key = match.group(1).lower() + ":"
                if key not in found:
                    found.append(key)
    if not found:
        return []
    return [
        Finding(
            card["id"],
            3,
            "body carries the removed block line(s): %s" % ", ".join(found),
        )
    ]


def check_10(card: Dict[str, Any], _ctx: Optional[AuditContext] = None) -> List[Finding]:
    """The body is 2,500 characters at most.

    The measurement is `cardbody.problem`, the one the skill's recipe counts
    with, so the writer and the audit agree; its docstring says what is counted
    and why.
    """
    if not _open_task(card):
        return []
    # `normalize_task` fills this from the HTML when no Markdown read was made,
    # so the fallback lives there once rather than again here.
    found = cardbody.problem(card["description_markdown"])
    return [Finding(card["id"], 10, found)] if found else []


def check_19(card: Dict[str, Any], _ctx: Optional[AuditContext] = None) -> List[Finding]:
    """A new handover opens with a Summary a reader can judge without the diff.

    Shape only: `cardbody.summary_problem` asks for a prose paragraph of at
    least 120 characters, wrapped lines joined, never a bullet list, a link or
    a code block. Whether the prose is readable is the reader's call.
    """
    if card["bucket"] != "Validation" or not is_task(card):
        return []
    found = []
    for comment in handover_comments(card):
        if (comment.get("created") or "")[:10] < SUMMARY_RULE_SINCE:
            continue
        problem = cardbody.summary_problem(stored_text(comment.get("comment") or ""))
        if problem:
            found.append(Finding(card["id"], 19, problem))
    return found


def check_20(card: Dict[str, Any], _ctx: Optional[AuditContext] = None) -> List[Finding]:
    """A new bot-written card opens with a Summary a reader can judge.

    The operator's own cards are exempt: a card a person wrote is theirs to
    shape. Cards created before the rule are history.
    """
    if not _open_task(card):
        return []
    creator = (card.get("created_by") or {}).get("username") or ""
    if creator != "bot-opencode":
        return []
    if (card.get("created") or "")[:10] < SUMMARY_RULE_SINCE:
        return []
    problem = cardbody.summary_problem(card["description_markdown"])
    return [Finding(card["id"], 20, problem)] if problem else []


def check_18(card: Dict[str, Any], _ctx: Optional[AuditContext] = None) -> List[Finding]:
    """The body is the placeholder a Markdown read answers in place of an HTML block.

    A description read with `?format=markdown` answers `<!-- raw HTML omitted -->`
    for every block it will not render as Markdown. A session that wrote that
    answer back — read, unchanged, then `PATCH` with `X-Vikunja-Format: markdown`
    — replaced the card with the placeholder, and the board stores the comment
    alone. The text is gone: the session that held it is the only copy.

    A body written empty through the same header stores the same comment, so the
    check cannot tell a destroyed body from one that was never written. Neither
    is a body to plan from, so both are reported.

    The check is on the stored HTML because a Markdown read of the placeholder is
    an empty string: the `?format=markdown` read is the last place to look. The
    scope is every sibling body check's — an open task — by choice: a `Done` card
    is history, and a feature or story is the operator's.
    """
    if not _open_task(card):
        return []
    if card["description"].strip() == PLACEHOLDER:
        return [
            Finding(
                card["id"],
                18,
                "description is only `<!-- raw HTML omitted -->`; the body is gone "
                "or was never written",
            )
        ]
    return []


def check_4(card: Dict[str, Any], _ctx: Optional[AuditContext] = None) -> List[Finding]:
    """A branch has no durable URL, so a tree/blob link to one dies with the branch."""
    body = card["description"]
    refs: List[str] = []
    for match in GITHUB_REF.finditer(body):
        if match.group(1) in DURABLE_REFS:
            continue
        tail = re.match(r"[^\"'\s<>?#)]*", body[match.end() :])
        ref = match.group(1) + (tail.group(0) if tail else "")
        if ref not in refs:
            refs.append(ref)
    return [Finding(card["id"], 4, "links a branch `%s`" % ref) for ref in refs]


def check_5(card: Dict[str, Any], ctx: AuditContext) -> List[Finding]:
    """A card link is relative and resolves; the absolute host ties it to one machine."""
    found: List[Finding] = []
    body = card["description"]
    host = next(
        (link.split("/")[0] for link in ABSOLUTE_TASK_LINKS if link in body), ""
    )
    if host:
        found.append(
            Finding(
                card["id"],
                5,
                "absolute %s link; a task link is /tasks/<id>" % host,
            )
        )
    dead = dead_task_links(body, ctx.instance_ids)
    if dead:
        found.append(
            Finding(
                card["id"],
                5,
                "dead card link(s): %s"
                % ", ".join("/tasks/%d" % task_id for task_id in dead),
            )
        )
    return found


def check_6(card: Dict[str, Any], _ctx: Optional[AuditContext] = None) -> List[Finding]:
    """Frozen records, on the card: when, until when, and a reminder that brings it back."""
    if not _frozen_open(card):
        return []
    missing = []
    if not card["start_date"]:
        missing.append("start_date")
    if not card["due_date"]:
        missing.append("due_date")
    if not any(
        reminder.get("relative_period") == -86400
        and reminder.get("relative_to") == "due_date"
        for reminder in card["reminders"]
    ):
        missing.append("a reminder one day before due_date")
    if card["hex_color"].lstrip("#").lower() != FROZEN_COLOUR:
        missing.append("hex_color 6e7781")
    if not any(assignee.get("id") == OPERATOR_ID for assignee in card["assignees"]):
        missing.append("the operator as assignee")
    if not missing:
        return []
    return [Finding(card["id"], 6, "frozen but missing %s" % ", ".join(missing))]


def check_7(card: Dict[str, Any], _ctx: Optional[AuditContext] = None) -> List[Finding]:
    """A freeze says what holds it, in a relation or in a comment."""
    if not _frozen_open(card):
        return []
    related = card["related_tasks"]
    if related["blocked"] or related["blocking"]:
        return []
    if any(
        "frozen" in comment.get("comment", "").lower() for comment in card["comments"]
    ):
        return []
    return [Finding(card["id"], 7, "frozen with no relation and no freeze comment")]


def handover_comments(card: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Comments that carry both a `PR:` line and a `Cards:` line.

    A comment posted with `?format=markdown` — the recipe the skill gives, so
    that its links are clickable — is stored as HTML, so its lines are found in
    the converted text rather than the stored one (#1437). The comment is
    returned as stored: the link checks below read both shapes.
    """
    found = []
    for comment in card["comments"]:
        lines = [
            line.strip()
            for line in stored_text(comment.get("comment", "")).splitlines()
        ]
        if any(line.startswith("PR:") for line in lines) and any(
            line.startswith("Cards:") for line in lines
        ):
            found.append(comment)
    return found


def _line_values(text: str, prefix: str) -> List[str]:
    """Every value on a `PR:` or `Cards:` line — the contract allows several."""
    return [
        line.strip()[len(prefix) :].strip()
        for line in stored_text(text).splitlines()
        if line.strip().startswith(prefix)
    ]


class _StoredText(HTMLParser):
    """The one reader of a stored body: HTML back to the Markdown contract lines.

    The board stores descriptions and `?format=markdown` comments as HTML, while
    a comment posted without that flag is stored as the plain text sent. One
    parser handles both shapes: a link becomes `[text](href)`, a list item
    `- `, each block keeps its line, and inline tags leave no break so a
    `<code>Verification</code>` in a sentence is a mention, not a heading.
    """

    BLOCKS = frozenset(
        {
            "a",
            "address",
            "article",
            "aside",
            "blockquote",
            "br",
            "dd",
            "div",
            "dl",
            "dt",
            "figcaption",
            "figure",
            "footer",
            "h1",
            "h2",
            "h3",
            "h4",
            "h5",
            "h6",
            "header",
            "hr",
            "li",
            "main",
            "nav",
            "ol",
            "p",
            "pre",
            "section",
            "table",
            "tbody",
            "td",
            "tfoot",
            "th",
            "thead",
            "tr",
            "ul",
        }
    )

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.parts: List[str] = []
        self.links: List[Optional[str]] = []

    def handle_starttag(self, tag: str, attrs: Any) -> None:
        if tag == "a":
            href = next((value for key, value in attrs if key == "href"), None)
            self.links.append(href)
            if href is not None:
                self.parts.append("[")
        elif tag == "li":
            self.parts.append("- ")
        elif tag in self.BLOCKS:
            self.parts.append("\n")

    def handle_endtag(self, tag: str) -> None:
        if tag == "a":
            href = self.links.pop() if self.links else None
            if href is not None:
                self.parts.append("](%s)" % href)
        elif tag == "li":
            self.parts.append("\n")
        elif tag == "br":
            return
        elif tag in self.BLOCKS:
            self.parts.append("\n")

    def handle_data(self, data: str) -> None:
        self.parts.append(data)


_STORED_MARKUP = re.compile(
    r"<(%s)\b" % "|".join(sorted(_StoredText.BLOCKS)), re.IGNORECASE
)


def stored_text(text: str) -> str:
    """A card body or comment as the Markdown the contract talks about.

    A comment posted with `?format=markdown` — the recipe the skill gives, so
    that its links are clickable — is stored as HTML, while one posted without
    it is stored as the plain text that was sent. A description is stored as
    HTML too. One reader handles both, so `check_3`, `check_14` and the
    `board-gate` plugin (`storedText()` in `gate.js`) agree on what a line is
    (#1437). Asking the API for `?format=markdown` is not the answer: measured
    on the live instance, that conversion joins a paragraph's lines, so `PR:`
    stops starting a line and every line-anchored rule stops matching.
    """
    raw = text or ""
    # A card may hold only plain-text comments, and a comment is stored in one
    # shape or the other. Plain text is returned untouched, so a sentence that
    # merely contains angle brackets is not read as markup; one that literally
    # spells a block tag would be read as HTML, which the board never stores as
    # plain text.
    if not _STORED_MARKUP.search(raw):
        return raw
    parser = _StoredText()
    parser.feed(raw)
    parser.close()
    out = "".join(parser.parts).replace("\xa0", " ")
    out = re.sub(r"[ \t]+\n", "\n", out)
    out = re.sub(r"\n{3,}", "\n\n", out)
    # A list belongs to the paragraph above it: the HTML that separates them is
    # markup, not a block break, so a `Claim:` line keeps its items.
    out = re.sub(r"\n\s*\n(?=\s*- )", "\n", out)
    return out.strip()


def check_8(card: Dict[str, Any], ctx: AuditContext) -> List[Finding]:
    """A finished task hands over its PRs and its related cards, both clickable."""
    if card["bucket"] != "Validation" or not is_task(card):
        return []
    handovers = handover_comments(card)
    if not handovers:
        return [
            Finding(
                card["id"],
                8,
                "in Validation without a handover comment "
                "(a `PR:` line and a `Cards:` line)",
            )
        ]
    found = []
    for comment in handovers:
        text = comment.get("comment", "")
        for pr in _line_values(text, "PR:"):
            if pr != "none" and "](http" not in pr and '<a href="http' not in pr:
                found.append(
                    Finding(
                        card["id"],
                        8,
                        "handover `PR:` is neither a link nor `none`: %s" % pr,
                    )
                )
        for cards in _line_values(text, "Cards:"):
            if cards == "none":
                continue
            ids = [int(value) for value in TASK_LINK.findall(cards)]
            if not ids:
                found.append(
                    Finding(
                        card["id"], 8, "handover `Cards:` names no /tasks/<id> link"
                    )
                )
            dead = dead_task_links(cards, ctx.instance_ids)
            if dead:
                found.append(
                    Finding(
                        card["id"],
                        8,
                        "handover links dead card(s): %s"
                        % ", ".join("/tasks/%d" % value for value in dead),
                    )
                )
    return found


def check_9(card: Dict[str, Any], _ctx: Optional[AuditContext] = None) -> List[Finding]:
    """A task moved to Done after the change must already carry its handover."""
    if not is_task(card):
        return []
    if card["bucket"] != "Done" or card["done_at"][:10] <= CHANGE_DATE:
        return []
    if handover_comments(card):
        return []
    return [
        Finding(
            card["id"],
            9,
            "moved to Done after %s without a handover comment" % CHANGE_DATE,
        )
    ]


def check_11(card: Dict[str, Any], ctx: AuditContext) -> List[Finding]:
    """A card sits below every card it waits on in its column, and inside its band otherwise."""
    if not _open_task(card):
        return []
    column_cards = ctx.columns.get(card["bucket"], [])
    by_id = ctx.by_id
    index = {other["id"]: n for n, other in enumerate(column_cards)}
    here = card["id"]
    waits: Set[int] = set()
    seen = {here}
    todo = [here]
    while todo:
        current = todo.pop()
        related = (by_id.get(current) or {}).get("related_tasks") or {}
        for other in related.get("blocked") or []:
            other_id = other["id"]
            if other_id in seen:
                continue
            seen.add(other_id)
            landed = by_id.get(other_id) or {}
            # The column decides and the flag is only the hint for a blocker no
            # board read placed (see `cardstate`), through `cardstate.blocker_holds`.
            # The live board showed the two
            # disagreeing in both directions — #299 sat in Done reading
            # done: false, and #298 in Doing read done: true through its
            # relation — so a flag arm alone either held a finished card or
            # released an unfinished one.
            if not cardstate.blocker_holds(
                landed.get("bucket"), landed.get("done") or other.get("done")
            ):
                continue
            todo.append(other_id)
            if other_id in index and other_id != here:
                waits.add(other_id)
    if waits:
        above = sorted(other_id for other_id in waits if index[other_id] >= index[here])
        if above:
            return [Finding(here, 11, "sits above #%d, which it waits on" % above[0])]
        return []
    lower = [
        other
        for other in column_cards[: index[here]]
        if is_task(other)
        and not cardstate.is_done(other["bucket"], other["done"])
        and other["priority"] < card["priority"]
    ]
    if lower:
        return [
            Finding(
                here, 11, "sits below #%d, which has a lower priority" % lower[0]["id"]
            )
        ]
    return []


def check_14(card: Dict[str, Any], _ctx: Optional[AuditContext] = None) -> List[Finding]:
    """A Validation card's handover carries every fact the gate requires."""
    if card["bucket"] != "Validation" or not is_task(card):
        return []
    recent = [
        comment
        for comment in handover_comments(card)
        if (comment.get("created") or "")[:10] > HANDOVER_FACTS_DATE
    ]
    if not recent:
        return []
    found = []
    for comment in recent:
        text = stored_text(comment.get("comment") or "")
        missing = handover.problems(text, stored_text(card["description"]))
        if missing:
            found.append(Finding(card["id"], 14, "; ".join(missing)))
    return found


def opens_with_marker(text: str, markers: Tuple[str, ...]) -> bool:
    """Whether a comment holds a block that opens with one of `markers`.

    A comment may hold a reservation line and a claim under it, or the claim
    alone, so every blank-line-separated block is read and the first that opens
    with a marker counts. A line that merely mentions one is not a block. A
    comment the board stored as HTML is read as the Markdown it came from, so a
    `<p>Claim: …</p>` block counts the same as a typed one (#1437).
    """
    block: List[str] = []
    for line in stored_text(text).splitlines():
        if line.strip():
            block.append(line)
            continue
        if block:
            if block[0].strip().startswith(markers):
                return True
            block = []
    return bool(block) and block[0].strip().startswith(markers)


def opens_with_claim(text: str) -> bool:
    """Whether a comment holds a block that opens with `Claim:`."""
    return opens_with_marker(text, ("Claim:",))


def check_16(card: Dict[str, Any], _ctx: Optional[AuditContext] = None) -> List[Finding]:
    """A `Doing` card that already carries a handover is a move that never landed.

    #298 sat in `Doing` at 0.5 with a merged PR and a `PR merged:` handover, so a
    later session read it as resumable work and would have redone it. A `Doing`
    card is right to resume — a crash before the claim writes nothing — so the
    stale half is the column, and this is where every reader sees it.

    Check 13 is its sibling, not its duplicate: 13 reports the *progress* that
    disagrees with the column (1.0 in `Doing`), and this reports a *handover* in
    a column a handover leaves. The 1.0 card is 13's finding alone, so one defect
    raises one finding.

    The gate runs the audit *before* a card enters `Validation`, so a rule that
    fired on every `Doing` handover would refuse the very move that fixes the
    card. A `Claim:` written after the handover is the session
    that has taken the card up again, which is the difference between a stale
    board and a resumed card; the finding clears the moment a session claims it.
    A `Parked:` block written after the handover clears it the same way: a card
    waiting on the operator's answer stays where it got to, so its handover and
    its `Doing` column agree.
    A crash between the comment and the move writes the claim *before* its
    handover, so that case still fires.
    """
    if card["bucket"] != "Doing" or not is_task(card):
        return []
    if card["percent_done"] >= 1.0:
        return []
    handovers = handover_comments(card)
    if not handovers:
        return []
    newest = max((comment.get("created") or "") for comment in handovers)
    resumed = any(
        (comment.get("created") or "") > newest
        for comment in card["comments"]
        if opens_with_marker(comment.get("comment") or "", ("Claim:", "Parked:"))
    )
    if resumed:
        return []
    return [
        Finding(
            card["id"],
            16,
            "in Doing at %.2g but already carries a handover; "
            "the finish moves to Validation" % card["percent_done"],
        )
    ]


def check_17(card: Dict[str, Any], _ctx: Optional[AuditContext] = None) -> List[Finding]:
    """A waiting card's label and its reason agree.

    The `waiting` label is the gate a session filters on; the `Waiting:` comment
    is the reason a person reads. One without the other is the defect: a label
    with no reason cannot be judged, and a reason with no label is invisible to
    the read. Attaching the label and posting the comment set both; detaching
    the label and posting a `Woke:` block clear both.
    """
    if card["bucket"] == "Done" or not is_task(card):
        return []
    problem = waiting.problem(card, card["comments"])
    return [Finding(card["id"], 17, problem)] if problem else []


def check_13(card: Dict[str, Any], _ctx: Optional[AuditContext] = None) -> List[Finding]:
    """Progress matches the column: none in Backlog, all of it by Validation."""
    if not _open_task(card):
        return []
    progress = card["percent_done"]
    if card["bucket"] == "Backlog" and progress > 0:
        return [Finding(card["id"], 13, "percent_done %.2g in Backlog" % progress)]
    if card["bucket"] == "Doing" and progress >= 1.0:
        return [
            Finding(
                card["id"],
                13,
                "percent_done 1.0 in Doing; a finish moves to Validation",
            )
        ]
    if card["bucket"] == "Validation" and progress < 1.0:
        return [Finding(card["id"], 13, "percent_done %.2g in Validation" % progress)]
    return []


CHECKS: Tuple[Check, ...] = (
    Check(1, "kind-and-priority", check_1, OPEN_COLUMNS),
    Check(2, "markdown-links", check_2, NON_DONE_BUCKETS),
    Check(3, "removed-block-lines", check_3, OPEN_COLUMNS),
    Check(4, "branch-links", check_4, NON_DONE_BUCKETS),
    Check(5, "task-links", check_5, NON_DONE_BUCKETS),
    Check(6, "frozen-record", check_6, NON_DONE_BUCKETS),
    Check(7, "freeze-reason", check_7, NON_DONE_BUCKETS),
    Check(8, "handover-links", check_8, ("Validation",)),
    Check(9, "done-handover", check_9, ("Done",)),
    Check(10, "body-budget", check_10, OPEN_COLUMNS),
    Check(11, "card-order", check_11, OPEN_COLUMNS),
    Check(12, "contract-buckets", check_12, None),
    Check(13, "column-progress", check_13, OPEN_COLUMNS),
    Check(14, "handover-facts", check_14, ("Validation",)),
    Check(15, "done-bucket", check_15, None),
    Check(16, "stale-handover", check_16, ("Doing",)),
    Check(17, "waiting-label", check_17, NON_DONE_BUCKETS),
    Check(18, "placeholder-body", check_18, OPEN_COLUMNS),
    Check(19, "handover-summary", check_19, ("Validation",)),
    Check(20, "body-summary", check_20, OPEN_COLUMNS),
)

CHECKS_BY_NUMBER: Dict[int, Check] = {check.number: check for check in CHECKS}


def _in_scope(check: Check, bucket: str) -> bool:
    """Whether a card in `bucket` gets this check.

    `NON_DONE_BUCKETS` is also the old "anything except Done" rule, so a card
    in a stray bucket (already a project-level check 12 finding) keeps the
    non-Done checks instead of being skipped.
    """
    if check.buckets == NON_DONE_BUCKETS:
        return bucket != DONE_BUCKET
    return bucket in (check.buckets or ())


def findings(
    cards: List[Dict[str, Any]], project: Dict[str, Any], instance_ids: Set[int]
) -> List[Finding]:
    """Every finding one project's cards raise, sorted by check then card."""
    columns: Dict[str, List[Dict[str, Any]]] = {}
    for card in cards:
        columns.setdefault(card["bucket"], []).append(card)
    for column in columns.values():
        column.sort(key=lambda c: c["position"])
    context = AuditContext(
        instance_ids=instance_ids,
        columns=columns,
        by_id={card["id"]: card for card in cards},
    )
    out: List[Finding] = []
    for check in CHECKS:
        if check.buckets is None:
            out.extend(check.predicate(project, context))
            continue
        for card in cards:
            if _in_scope(check, card["bucket"]):
                out.extend(check.predicate(card, context))
    return sorted(out, key=lambda f: (f.check, f.task_id))


def format_finding(f: Finding) -> str:
    check = CHECKS_BY_NUMBER.get(f.check)
    label = "check %d" % f.check
    if check is not None:
        label += " (%s)" % check.name
    if f.task_id:
        return "#%d %s: %s" % (f.task_id, label, f.message)
    return "%s: %s" % (label, f.message)


def waivers_path() -> Path:
    """`waivers.txt` sits beside this script, so one clone carries both."""
    return Path(__file__).with_name("waivers.txt")


def parse_waivers(path: Path) -> Dict[tuple, str]:
    """`<task_id> <check> <reason>` per line; `#` comments and blanks ignored."""
    if not path.is_file():
        return {}
    parsed: Dict[tuple, str] = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        parts = line.split(" ", 2)
        if len(parts) < 2:
            continue
        try:
            key = (int(parts[0]), int(parts[1]))
        except ValueError:
            continue
        parsed[key] = parts[2].strip() if len(parts) > 2 else ""
    return parsed


def apply_waivers(
    found: List[Finding],
    waivers: Dict[tuple, str],
    scope: Optional[Set[int]] = None,
) -> tuple:
    """Split findings into (active, waived, stale); a project finding is never waived.

    `scope` is the task ids this run read. A waiver for a task outside it belongs
    to another project's run and is not stale here; `scope=None` is the `--all`
    run, where every unmatched waiver is stale because no project could account
    for it — that is how a waiver whose card is gone gets pruned.
    """
    active: List[Finding] = []
    waived: List[tuple] = []
    for finding in found:
        reason = (
            waivers.get((finding.task_id, finding.check)) if finding.task_id else None
        )
        if reason is None:
            active.append(finding)
        else:
            waived.append((finding, reason))
    matched = {(f.task_id, f.check) for f, _ in waived}
    stale = sorted(
        key
        for key in waivers
        if key not in matched and (scope is None or key[0] in scope)
    )
    return active, waived, stale


def _kanban_view(fetch: Fetcher, project_id: int) -> Optional[Dict[str, Any]]:
    for view in pager.items(fetch("/projects/%d/views" % project_id)):
        if view.get("view_kind") == "kanban":
            return view
    return None


def _wants_comments(card: Dict[str, Any]) -> bool:
    # `Doing` is here for check 16: a card whose handover never moved is only
    # visible in its comments, and a `Doing` column holds a handful of cards.
    if card["bucket"] in ("Validation", "Doing") and is_task(card):
        return True
    # Check 17 reads the reason beside the `waiting` label. The label itself is
    # free in the board read; only a labelled card pays for its comments.
    if waiting.is_waiting(card) and card["bucket"] != "Done":
        return True
    if is_frozen(card) and card["bucket"] != "Done":
        return True
    return card["bucket"] == "Done" and card["done_at"][:10] > CHANGE_DATE


def _load_project(fetch: Fetcher, project: Dict[str, Any]) -> tuple:
    """The board view of one project: its project dict and normalized cards.

    `GET …/buckets/tasks` answers buckets, each carrying its own `tasks`; a
    task's `bucket_id` and `position` are populated by that read.
    """
    view = _kanban_view(fetch, project["id"])
    buckets: List[Dict[str, Any]] = []
    cards: List[Dict[str, Any]] = []
    if view is not None:
        buckets = pager.items(
            fetch("/projects/%d/views/%d/buckets" % (project["id"], view["id"]))
        )
        titles = {b["id"]: b["title"] for b in buckets}
        path = "/projects/%d/views/%d/buckets/tasks" % (project["id"], view["id"])
        board = pager.board_pages(fetch, path)
        # The same board again as Markdown, keyed by card: check 10's budget is
        # counted on the text the operator edits, and the default read is HTML.
        # Only the open columns need it, so a long `Done` column is not paged
        # twice (card #1433): `wanted` stops once the open buckets are complete.
        open_bucket_ids = [
            b["id"] for b in buckets if b["title"] in OPEN_COLUMNS
        ]
        markdown: Dict[int, str] = {}
        if open_bucket_ids:
            for bucket in pager.board_pages(
                fetch, path + "?format=markdown", wanted=open_bucket_ids
            ):
                for raw in bucket.get("tasks") or []:
                    markdown[int(raw["id"])] = raw.get("description") or ""
        for bucket in board:
            for raw in bucket.get("tasks") or []:
                cards.append(normalize_task(raw, titles, markdown.get(int(raw["id"]))))
    described = {
        "id": project["id"],
        "title": project["title"],
        "bucket_titles": [b["title"] for b in buckets],
        "task_count": len(cards),
    }
    described["done_bucket"] = next(
        (b["id"] for b in buckets if b["title"] == DONE_BUCKET), 0
    )
    described["done_bucket_id"] = int((view or {}).get("done_bucket_id") or 0)
    return described, cards


def parse_args(argv: Optional[Iterable[str]] = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Read-only audit of the Vikunja board contract."
    )
    group = parser.add_mutually_exclusive_group(required=False)
    group.add_argument("--project", help="a board project's id or title")
    group.add_argument(
        "--all", action="store_true", help="every board project except alerts"
    )
    parser.add_argument(
        "--task",
        type=int,
        default=None,
        help="check one card only; needs --project",
    )
    parser.add_argument(
        "--waivers",
        default=None,
        help="the accepted findings file (default: beside this script)",
    )
    args = parser.parse_args(list(argv) if argv is not None else None)
    if not args.project and not args.all:
        parser.error("one of the arguments --project --all is required")
    if args.task is not None and not args.project:
        parser.error("--task needs --project")
    return args


def main(argv: Optional[Iterable[str]] = None, fetch: Optional[Fetcher] = None) -> int:
    """Exit 0 when the board is clean, 1 when it has findings, 2 when it could not run.

    A transport failure is the third case: `run_audit` reads exit 1 as the
    board refusing a card, so a DNS or connection failure that exits 1 with an
    empty stdout makes a handover report "the audit refuses card N:" with
    nothing after it (#1311). The read is therefore wrapped here, where both a
    real `Api.get` and a stubbed `fetch` pass through.
    """
    try:
        return _run(argv, fetch)
    except (client.BoardError, urllib.error.URLError) as error:
        print("the audit could not reach the board: %s" % error, file=sys.stderr)
        return 2


def _targets_for(
    projects: List[Dict[str, Any]], args: argparse.Namespace, target: str
) -> Optional[List[Dict[str, Any]]]:
    boards = [p for p in projects if not p.get("is_archived")]
    if args.all:
        return [
            p for p in boards if p["id"] != ALERTS[1] and p["title"] != ALERTS[0]
        ]
    targets = [p for p in boards if str(p["id"]) == target or p["title"] == target]
    if not targets:
        print("no board project named %r" % target, file=sys.stderr)
        return None
    return targets


def _load_project_cards(
    fetch: Fetcher,
    project: Dict[str, Any],
    task: Optional[int],
    seen_task_ids: Set[int],
) -> tuple:
    described, cards = _load_project(fetch, project)
    for card in cards:
        seen_task_ids.add(card["id"])
        # A per-card run judges one card, so only that card's comments are
        # read (card #1292). Every card paid a comment call before, which
        # made `--task` cost as much as the whole board it filters.
        if task is not None and card["id"] != task:
            continue
        if _wants_comments(card):
            card["comments"] = pager.items(fetch("/tasks/%d/comments" % card["id"]))
    return described, cards


def _instance_ids(
    fetch: Fetcher, loaded: List[tuple], seen_task_ids: Set[int]
) -> Set[int]:
    # Check 5 and 8 ask whether a `/tasks/<id>` link resolves. The target
    # board supplies its own ids; a link outside it is resolved one card at a
    # time instead of loading every project's task list in a `--project` run
    # (card #1433).
    instance_ids = set(seen_task_ids)
    referenced = set()
    for _, cards in loaded:
        for card in cards:
            if card["bucket"] != "Done":
                referenced.update(
                    int(value) for value in TASK_LINK.findall(card["description"])
                )
            if card["bucket"] == "Validation" and is_task(card):
                for comment in card["comments"]:
                    referenced.update(
                        int(value)
                        for value in TASK_LINK.findall(comment.get("comment", ""))
                    )
    for task_id in sorted(referenced - instance_ids):
        try:
            fetch("/tasks/%d" % task_id)
        except client.BoardError as error:
            if "404" in str(error):
                continue
            raise
        instance_ids.add(task_id)
    return instance_ids


def _load_targets(
    fetch: Fetcher, targets: List[Dict[str, Any]], task: Optional[int]
) -> tuple:
    loaded: List[tuple] = []
    seen_task_ids: Set[int] = set()
    for project in targets:
        loaded.append(_load_project_cards(fetch, project, task, seen_task_ids))
    return loaded, seen_task_ids


def _waiver_scope(
    args: argparse.Namespace, seen_task_ids: Set[int]
) -> Optional[Set[int]]:
    # A scoped run reads one project's cards, so only their waivers are in
    # scope; `--all` reads every board and leaves no waiver unaccounted for.
    if args.all:
        return None
    if args.task is not None:
        return {args.task}
    return seen_task_ids


def _target_error(args: argparse.Namespace, target: str) -> Optional[str]:
    if not os.environ.get("VIKUNJA_MCP_TOKEN"):
        return "VIKUNJA_MCP_TOKEN is not set; the audit reads with the bot token"
    if args.task is not None and not target:
        return "--task needs --project"
    if target.lower() == ALERTS[0] or target == str(ALERTS[1]):
        return (
            "the alerts project (9) belongs to Alertmanager, not to a session; "
            "it is not audited"
        )
    return None


def _run(argv: Optional[Iterable[str]] = None, fetch: Optional[Fetcher] = None) -> int:
    try:
        args = parse_args(argv)
    except SystemExit as exc:
        return int(exc.code or 0)
    target = (args.project or "").strip()
    error = _target_error(args, target)
    if error is not None:
        print(error, file=sys.stderr)
        return 2
    fetch = fetch or client.Api().get

    projects = pager.items(fetch("/projects"))
    targets = _targets_for(projects, args, target)
    if targets is None:
        return 2

    loaded, seen_task_ids = _load_targets(fetch, targets, args.task)

    if args.task is not None and args.task not in seen_task_ids:
        print("no card #%d in that project" % args.task, file=sys.stderr)
        return 2

    instance_ids = _instance_ids(fetch, loaded, seen_task_ids)
    found: List[Finding] = []
    for described, cards in loaded:
        found.extend(findings(cards, described, instance_ids))

    if args.task is not None:
        # Project-level findings (task id 0) belong to every card's verdict: a
        # board whose columns are not the contract six is a defect the audit
        # exists to refuse, and dropping it would pass a per-card move the
        # project run refuses.
        found = [f for f in found if f.task_id in (0, args.task)]

    waivers = parse_waivers(Path(args.waivers) if args.waivers else waivers_path())
    active, waived, stale = apply_waivers(
        found, waivers, _waiver_scope(args, seen_task_ids)
    )
    for finding, reason in waived:
        print("WAIVED %s (%s)" % (format_finding(finding), reason))
    for finding in active:
        print(format_finding(finding))
    for task_id, check in stale:
        print("note: stale waiver %d check %d" % (task_id, check))
    print(
        "findings: %d, waived: %d, stale waivers: %d"
        % (len(found), len(waived), len(stale))
    )
    return 1 if active else 0


if __name__ == "__main__":
    raise SystemExit(main())
