"""Test-fixture double for the instance's cardstate module.

`audit.py` imports the instance's board modules at run time. The suite points
`VIKUNJA_BOARD_DIR` here so the checks run in any checkout with no network and
no write into the public tree's ancestor walk.
"""

DONE = "Done"
RELEASED = ("Validation", "Done")


def is_done(column=None, flag=None):
    if column:
        return column == DONE
    return bool(flag)


def is_released(column=None, flag=None):
    if column:
        return column in RELEASED
    return bool(flag)


def blocker_holds(column=None, flag=None, pull_request_open=False):
    if pull_request_open:
        return True
    return not is_released(column, flag)
