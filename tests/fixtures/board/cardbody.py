"""Test-fixture double for the instance's cardbody module."""

BUDGET_CHARS = 2500


def problem(body):
    if len(body) > BUDGET_CHARS:
        return "body is %d characters, budget %d" % (len(body), BUDGET_CHARS)
    return None
