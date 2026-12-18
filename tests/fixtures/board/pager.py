"""Test-fixture double for the instance's pager module."""

from typing import Any, Callable, Dict, List, Set

PAGE_SIZE = 100


def items(data: Any) -> List[Dict[str, Any]]:
    if isinstance(data, list):
        return data
    return list((data or {}).get("items") or [])


def board_pages(get: Callable[[str], Any], path: str, wanted: Any = None) -> List[Dict[str, Any]]:
    wanted_ids = {int(one) for one in wanted} if wanted is not None else None
    separator = "&" if "?" in path else "?"
    columns: Dict[int, Dict[str, Any]] = {}
    seen: Set[int] = set()
    page = 1
    while True:
        buckets = items(
            get("%s%spage=%d&per_page=%d" % (path, separator, page, PAGE_SIZE))
        )
        added = 0
        for bucket in buckets:
            column = columns.setdefault(
                int(bucket["id"]),
                {
                    "id": bucket["id"],
                    "title": bucket.get("title"),
                    "count": bucket.get("count"),
                    "tasks": [],
                },
            )
            for task in bucket.get("tasks") or []:
                task_id = int(task["id"])
                if task_id in seen:
                    continue
                seen.add(task_id)
                column["tasks"].append(task)
                added += 1
        if not added:
            break
        complete = [
            column
            for column in columns.values()
            if wanted_ids is None or int(column["id"]) in wanted_ids
        ]
        if all(
            column["count"] is not None and len(column["tasks"]) >= int(column["count"])
            for column in complete
        ):
            break
        page += 1
    return list(columns.values())
