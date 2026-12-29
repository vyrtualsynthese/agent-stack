"""vjk is the thin REST transport the sessions kept re-writing by hand."""

import ast
import http.server
import os
import pathlib
import signal
import subprocess
import threading
import time

import shutil
import tempfile
import unittest
from unittest import mock

ROOT = pathlib.Path(__file__).resolve().parents[1]
VJK = ROOT / "bin" / "vjk"
JSON = {"Content-Type": "application/json"}


class FakeVikunja:
    def __init__(self):
        self.calls = []
        self.reply = (200, JSON, b'{"ok":true}')
        self.delay = 0
        outer = self

        class Handler(http.server.BaseHTTPRequestHandler):
            def _handle(self):
                length = int(self.headers.get("Content-Length") or 0)
                body = self.rfile.read(length) if length else b""
                call = {
                    "method": self.command,
                    "path": self.path,
                    "headers": {k.lower(): v for k, v in self.headers.items()},
                    "body": body,
                }
                outer.calls.append(call)
                status, headers, payload = (
                    outer.reply(call) if callable(outer.reply) else outer.reply
                )
                self.send_response(status)
                for name, value in headers.items():
                    self.send_header(name, value)
                self.send_header("Content-Length", str(len(payload)))
                self.end_headers()
                if outer.delay:
                    self.wfile.flush()
                    time.sleep(outer.delay)
                if payload:
                    self.wfile.write(payload)

            do_GET = do_POST = do_PUT = do_PATCH = do_DELETE = _handle

            def log_message(self, *args):
                pass

        self.httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        self.thread = threading.Thread(target=self.httpd.serve_forever, daemon=True)
        self.thread.start()

    @property
    def base(self):
        port = self.httpd.server_address[1]
        return f"http://127.0.0.1:{port}/api/v2"

    def close(self):
        self.httpd.shutdown()
        self.httpd.server_close()


def vjk_env_names(source=None):
    """Every environment variable bin/vjk reads, derived from its source."""
    if source is None:
        source = VJK.read_text(encoding="utf-8")
    tree = ast.parse(source)

    def literal(node):
        if isinstance(node, ast.Constant) and isinstance(node.value, str):
            return node.value
        raise AssertionError("bin/vjk reads an environment variable dynamically")

    names = set()
    os_names = {"os"}
    environ_names = set()
    getenv_names = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                if alias.name == "os":
                    os_names.add(alias.asname or alias.name)
        elif isinstance(node, ast.ImportFrom) and node.module == "os":
            for alias in node.names:
                bound = alias.asname or alias.name
                if alias.name == "environ":
                    environ_names.add(bound)
                elif alias.name == "getenv":
                    getenv_names.add(bound)

    def is_environ(node):
        return (
            isinstance(node, ast.Attribute) and node.attr == "environ"
        ) or (isinstance(node, ast.Name) and node.id in environ_names)

    for node in ast.walk(tree):
        if isinstance(node, ast.Call):
            func = node.func
            if isinstance(func, ast.Name) and func.id in getenv_names:
                if not node.args:
                    raise AssertionError(
                        "bin/vjk reads an environment variable dynamically"
                    )
                names.add(literal(node.args[0]))
                continue
            if not isinstance(func, ast.Attribute):
                continue
            owner = func.value
            environ_call = func.attr in ("get", "setdefault", "pop") and is_environ(owner)
            getenv_call = func.attr == "getenv" and (
                (isinstance(owner, ast.Name) and owner.id in os_names)
                or is_environ(owner)
            )
            if environ_call or getenv_call:
                if not node.args:
                    raise AssertionError(
                        "bin/vjk reads an environment variable dynamically"
                    )
                names.add(literal(node.args[0]))
        elif isinstance(node, ast.Subscript) and is_environ(node.value):
            names.add(literal(node.slice))
    return names


def clean_env(env=None):
    full = os.environ.copy()
    names = vjk_env_names() | {
        name for name in full if name.startswith(("VIKUNJA_", "BOARD_"))
    }
    for name in names:
        full.pop(name, None)
    full.update(env or {})
    return full


def run_vjk(args, *, env=None, input=None, home=None):
    full = clean_env(env)
    if home is not None:
        full["HOME"] = str(home)
    return subprocess.run(
        [str(VJK), *args],
        input=input,
        text=True,
        capture_output=True,
        env=full,
        timeout=10,
    )


class VjkTests(unittest.TestCase):
    def setUp(self):
        self.vikunja = FakeVikunja()
        self.addCleanup(self.vikunja.close)
        self.tmp_path = pathlib.Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp_path, ignore_errors=True)

    def call(self, args, *, reply=None, env=None, home=None, input=None, delay=0):
        self.vikunja.calls.clear()
        self.vikunja.reply = reply or (200, JSON, b'{"ok":true}')
        self.vikunja.delay = delay
        if env is None:
            env = {
                "VIKUNJA_BASE": self.vikunja.base,
                "VIKUNJA_MCP_TOKEN": "s3cret",
            }
        return run_vjk(args, env=env, home=home, input=input)

    def test_requests_send_method_headers_and_body(self):
        with self.subTest(case="get"):
            done = self.call(
                ["GET", "/tasks/1466?expand=buckets"],
                reply=(200, JSON, b'{"id":1466}'),
            )
            assert done.returncode == 0, done.stderr
            assert done.stdout == '{"id":1466}'
            assert len(self.vikunja.calls) == 1
            call = self.vikunja.calls[0]
            assert call["method"] == "GET"
            assert call["path"] == "/api/v2/tasks/1466?expand=buckets"
            assert call["headers"].get("authorization") == "Bearer s3cret"
            assert "content-type" not in call["headers"]
            assert call["body"] == b""

        with self.subTest(case="patch"):
            done = self.call(
                ["PATCH", "/tasks/1466", "--data", '{"priority":2}'],
                reply=(200, JSON, b'{"id":1466}'),
            )
            assert done.returncode == 0, done.stderr
            call = self.vikunja.calls[0]
            assert call["method"] == "PATCH"
            assert call["headers"].get("content-type") == "application/merge-patch+json"
            assert call["body"] == b'{"priority":2}'

        with self.subTest(case="post-stdin"):
            done = self.call(
                ["POST", "/tasks/1466/comments?format=markdown", "--data", "-"],
                reply=(201, JSON, b'{"id":9}'),
                input='{"comment":"Claim: Prerequisites:\\nnone — test"}',
            )
            assert done.returncode == 0, done.stderr
            call = self.vikunja.calls[0]
            assert call["method"] == "POST"
            assert call["headers"].get("content-type") == "application/json"
            assert call["body"] == b'{"comment":"Claim: Prerequisites:\\nnone \xe2\x80\x94 test"}'

        with self.subTest(case="put-at-file"):
            body_file = self.tmp_path / "comment.json"
            body_file.write_text('{"comment":"handover"}', encoding="utf-8")
            done = self.call(
                [
                    "PUT",
                    "/projects/2/views/13/buckets/31/tasks",
                    "--data",
                    f"@{body_file}",
                    "--header",
                    "X-Vikunja-Format: markdown",
                ],
                reply=(201, JSON, b'{"id":10}'),
            )
            assert done.returncode == 0, done.stderr
            call = self.vikunja.calls[0]
            assert call["headers"].get("x-vikunja-format") == "markdown"
            assert call["body"] == b'{"comment":"handover"}'

        with self.subTest(case="at-file-expands-user"):
            (self.tmp_path / "claim.json").write_text(
                '{"comment":"claim"}', encoding="utf-8"
            )
            done = self.call(
                ["POST", "/tasks/1466/comments", "--data", "@~/claim.json"],
                reply=(201, JSON, b'{"id":11}'),
                home=self.tmp_path,
            )
            assert done.returncode == 0, done.stderr
            assert self.vikunja.calls[0]["body"] == b'{"comment":"claim"}'

        with self.subTest(case="delete-204"):
            done = self.call(
                ["DELETE", "/tasks/1466/labels/3"], reply=(204, {}, b"")
            )
            assert done.returncode == 0, done.stderr
            assert done.stdout == ""
            assert self.vikunja.calls[0]["method"] == "DELETE"
            assert self.vikunja.calls[0]["path"] == "/api/v2/tasks/1466/labels/3"

    def test_token_resolution(self):
        with self.subTest(case="env-file"):
            home = self.tmp_path / "env-file"
            env_file = home / "homelab.env"
            home.mkdir()
            env_file.write_text(
                'OTHER_SECRET=nope\nVIKUNJA_MCP_TOKEN="filetok"\n', encoding="utf-8"
            )
            done = self.call(
                ["GET", "/tasks/1466"],
                env={
                    "VIKUNJA_BASE": self.vikunja.base,
                    "BOARD_ENV": str(env_file),
                },
                home=home,
            )
            assert done.returncode == 0, done.stderr
            assert self.vikunja.calls[0]["headers"].get("authorization") == "Bearer filetok"

        with self.subTest(case="default-file"):
            home = self.tmp_path / "default-file"
            default_file = home / ".config" / "secrets" / "homelab.env"
            default_file.parent.mkdir(parents=True)
            default_file.write_text('VIKUNJA_MCP_TOKEN="filetok"\n', encoding="utf-8")
            done = self.call(
                ["GET", "/tasks/1466"],
                env={"VIKUNJA_BASE": self.vikunja.base},
                home=home,
            )
            assert done.returncode == 0, done.stderr
            assert self.vikunja.calls[0]["headers"].get("authorization") == "Bearer filetok"

        with self.subTest(case="missing-token"):
            done = self.call(
                ["GET", "/tasks/1466"],
                env={"VIKUNJA_BASE": self.vikunja.base},
                home=self.tmp_path / "missing-token",
            )
            assert done.returncode == 2
            assert "VIKUNJA_MCP_TOKEN" in done.stderr
            assert "point BOARD_ENV" in done.stderr
            assert "export the secrets" not in done.stderr
            assert self.vikunja.calls == []

    def test_responses_and_timeouts_exit_cleanly(self):
        with self.subTest(case="http-error"):
            done = self.call(
                ["PATCH", "/tasks/1466", "--data", '{"bad":1}'],
                reply=(
                    422,
                    JSON,
                    b'{"message":"unexpected additional properties"}',
                ),
            )
            assert done.returncode == 1
            assert done.stdout == ""
            assert "422" in done.stderr
            assert "unexpected additional properties" in done.stderr

        with self.subTest(case="redirect-refused"):
            target = FakeVikunja()
            try:
                done = self.call(
                    ["GET", "/tasks/1466"],
                    reply=(
                        302,
                        {"Location": target.base + "/leaked", "Content-Type": "text/plain"},
                        b"moved",
                    ),
                )
                assert done.returncode == 1
                assert "302" in done.stderr
                assert target.calls == []
            finally:
                target.close()

        with self.subTest(case="mid-read-timeout"):
            done = self.call(
                ["GET", "/tasks/1466", "--timeout", "0.1"], delay=0.4
            )
            assert done.returncode == 1
            assert done.stderr.startswith("vjk:")
            assert "timed out" in done.stderr
            assert "Traceback" not in done.stderr

    def test_closed_stdout_pipe_exits_without_traceback(self):
        env = clean_env(
            {
                "VIKUNJA_BASE": self.vikunja.base,
                "VIKUNJA_MCP_TOKEN": "s3cret",
            }
        )
        self.vikunja.reply = (200, JSON, b'{"ok":true}' * 4096)
        proc = subprocess.Popen(
            [str(VJK), "GET", "/tasks/1466"],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            env=env,
        )
        proc.stdout.close()
        stderr = proc.stderr.read().decode("utf-8", "replace")
        proc.stderr.close()
        returncode = proc.wait(timeout=10)
        assert "Traceback" not in stderr
        assert "BrokenPipeError" not in stderr
        assert returncode == -signal.SIGPIPE

    def test_invalid_input_exits_2_cleanly(self):
        with self.subTest(case="missing-data-file"):
            done = self.call(
                ["POST", "/tasks/1466/comments", "--data", f"@{self.tmp_path / 'missing.json'}"],
            )
            assert done.returncode == 2
            assert done.stderr.startswith("vjk:")
            assert "Traceback" not in done.stderr
            assert self.vikunja.calls == []

        with self.subTest(case="malformed-base-url"):
            done = self.call(
                ["GET", "/tasks/1466"],
                env={"VIKUNJA_BASE": "not a url", "VIKUNJA_MCP_TOKEN": "s3cret"},
            )
            assert done.returncode == 2
            assert done.stderr.startswith("vjk:")
            assert "VIKUNJA_BASE" in done.stderr
            assert "Traceback" not in done.stderr

        with self.subTest(case="negative-timeout"):
            done = self.call(["GET", "/tasks/1466", "--timeout", "-1"])
            assert done.returncode == 2
            assert done.stderr.startswith("vjk:")
            assert "timeout" in done.stderr.lower()
            assert "Traceback" not in done.stderr
            assert self.vikunja.calls == []

        with self.subTest(case="unknown-option"):
            done = self.call(["GET", "/tasks/1466", "--bogus"])
            assert done.returncode == 2
            assert done.stderr.startswith("vjk:")
            assert "unknown option" in done.stderr
            assert "--bogus" in done.stderr
            assert "needs a value" not in done.stderr
            assert self.vikunja.calls == []

        with self.subTest(case="option-token-not-a-value"):
            done = self.call(
                ["GET", "/tasks/1466", "--data", "--header", "X-Test: yes"]
            )
            assert done.returncode == 2
            assert done.stderr.startswith("vjk:")
            assert "--data" in done.stderr
            assert "option" in done.stderr
            assert "Traceback" not in done.stderr
            assert self.vikunja.calls == []

    def test_env_scrub_derives_names_and_rejects_dynamic_reads(self):
        with mock.patch.dict(
            os.environ,
            {
                "VIKUNJA_OPERATOR_ONLY": "secret",
                "BOARD_FUTURE_SETTING": "secret",
            },
        ):
            full = clean_env({"VIKUNJA_BASE": "http://example.test/api/v2"})
        assert "VIKUNJA_OPERATOR_ONLY" not in full
        assert "BOARD_FUTURE_SETTING" not in full
        assert full["VIKUNJA_BASE"] == "http://example.test/api/v2"

        source = VJK.read_text(encoding="utf-8") + (
            '\nFUTURE = os.environ.get("MY_FUTURE_SETTING")\n'
        )
        assert "MY_FUTURE_SETTING" in vjk_env_names(source)

        with self.assertRaisesRegex(AssertionError, "dynamically"):
            vjk_env_names("import os\nname = 'X'\nos.environ.get(name)\n")

        aliases = (
            "from os import environ as env, getenv\n"
            "env.get('ALIAS_SETTING')\n"
            "getenv('IMPORTED_SETTING')\n"
        )
        assert {"ALIAS_SETTING", "IMPORTED_SETTING"} <= vjk_env_names(aliases)

        assert {
            "VIKUNJA_MCP_TOKEN",
            "BOARD_ENV",
            "VIKUNJA_BASE",
            "VIKUNJA_TIMEOUT",
        } <= vjk_env_names()


if __name__ == "__main__":
    unittest.main()
