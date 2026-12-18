"""Test-fixture double for the instance's client module: no network allowed."""

BASE = "https://vikunja.kub.internal/api/v2"


class BoardError(Exception):
    pass


class Api:
    def __init__(self, token=None):
        self.token = token

    def get(self, path):
        raise AssertionError("the offline fixture suite must never touch the network")
