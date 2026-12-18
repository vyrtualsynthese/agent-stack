"""Test-fixture double for the instance's waiting module."""

import re
from typing import Any, Dict, Iterable, List, Optional

WAITING_LABEL = "waiting"
WAITING = "Waiting:"
WOKE = "Woke:"


def is_waiting(card: Dict[str, Any]) -> bool:
    return any(
        (label or {}).get("title") == WAITING_LABEL
        for label in card.get("labels") or []
    )


def _text(comment: Any) -> str:
    if isinstance(comment, dict):
        return str(comment.get("comment") or "")
    return str(comment or "")


def _blocks(comment: Any) -> List[str]:
    return [
        block.strip()
        for block in re.split(r"\n[ \t]*\n", _text(comment))
        if block.strip()
    ]


def reason(comments: Iterable[Any]) -> Optional[str]:
    waiting: Optional[str] = None
    woke = False
    for comment in comments:
        for block in _blocks(comment):
            if block.startswith(WAITING):
                waiting = block[len(WAITING) :].strip()
                woke = False
            elif block.startswith(WOKE):
                waiting = None
                woke = True
    return None if woke or not waiting else waiting


def problem(card: Dict[str, Any], comments: Iterable[Any]) -> Optional[str]:
    labelled = is_waiting(card)
    held = reason(comments) is not None
    if labelled and not held:
        return (
            "carries the waiting label without a `Waiting:` reason; "
            "post a `Waiting:` comment or detach the label"
        )
    if held and not labelled:
        return (
            "carries a `Waiting:` reason without the waiting label; "
            "attach the waiting label or post a `Woke:` block"
        )
    return None
