"""Test-fixture double for the instance's handover module."""

import re
from typing import List

HANDOVER_LINES = ("PR:", "Cards:", "Memory:")
HANDOVER_SHAPES = {
    "PR:": "the handover's PR: line must be a link, 'PR: [#110](<url>)', or 'none'",
    "Cards:": "the handover's Cards: line must be a card link, "
    "'Cards: [/tasks/<id>](/tasks/<id>)', or 'none'",
    "Memory:": "the handover's Memory: line must name the memory summary, "
    "e.g. 'Memory: <summary>'",
    "Verification": "the handover must carry a 'Verification' line in the comment "
    "or the card body",
}
TASK_LINK = re.compile(r"/tasks/(\d+)")


def problems(comment: str, description: str) -> List[str]:
    lines = [line.strip() for line in comment.splitlines()]
    values = {
        prefix: [
            line[len(prefix) :].strip() for line in lines if line.startswith(prefix)
        ]
        for prefix in HANDOVER_LINES
    }
    missing = []
    if not any(
        value == "none" or "](http" in value or '<a href="http' in value
        for value in values["PR:"]
    ):
        missing.append(HANDOVER_SHAPES["PR:"])
    if not any(
        value == "none" or TASK_LINK.search(value) for value in values["Cards:"]
    ):
        missing.append(HANDOVER_SHAPES["Cards:"])
    if not any(values["Memory:"]):
        missing.append(HANDOVER_SHAPES["Memory:"])
    verification = lines + [
        line.strip() for line in str(description or "").splitlines()
    ]
    if not any(line.startswith("Verification") for line in verification):
        missing.append(HANDOVER_SHAPES["Verification"])
    return missing
