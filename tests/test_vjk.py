"""vjk is the thin REST transport the sessions kept re-writing by hand."""

import ast
import http.server
import os
import pathlib
import subprocess
import threading
import time

import shutil
import tempfile
import unittest
from unittest import mock

ROOT = pathlib.Path(__file__).resolve().parents[1]
VJK = ROOT / "bin" / "vjk"


class FakeVikunja:
    def __init__(self):
        self.calls = []
        self.reply = (200, {"Content-Type": "application/json"}, b'{"ok":true}')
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


    def test_get_sends_token_and_prints_body(self):
        vikunja = self.vikunja
        vikunja.reply = (200, {"Content-Type": "application/json"}, b'{"id":1466}')

        done = run_vjk(
            ["GET", "/tasks/1466?expand=buckets"],
            env={"VIKUNJA_BASE": vikunja.base, "VIKUNJA_MCP_TOKEN": "s3cret"},
        )

        assert done.returncode == 0, done.stderr
        assert done.stdout == '{"id":1466}'
        assert len(vikunja.calls) == 1
        call = vikunja.calls[0]
        assert call["method"] == "GET"
        assert call["path"] == "/api/v2/tasks/1466?expand=buckets"
        assert call["headers"].get("authorization") == "Bearer s3cret"
        assert "content-type" not in call["headers"]
        assert call["body"] == b""




    def test_patch_defaults_to_merge_patch_content_type(self):
        vikunja = self.vikunja
        vikunja.reply = (200, {"Content-Type": "application/json"}, b'{"id":1466}')

        done = run_vjk(
            ["PATCH", "/tasks/1466", "--data", '{"priority":2}'],
            env={"VIKUNJA_BASE": vikunja.base, "VIKUNJA_MCP_TOKEN": "s3cret"},
        )

        assert done.returncode == 0, done.stderr
        call = vikunja.calls[0]
        assert call["method"] == "PATCH"
        assert call["headers"].get("content-type") == "application/merge-patch+json"
        assert call["body"] == b'{"priority":2}'




    def test_post_reads_body_from_stdin(self):
        vikunja = self.vikunja
        vikunja.reply = (201, {"Content-Type": "application/json"}, b'{"id":9}')

        done = run_vjk(
            ["POST", "/tasks/1466/comments?format=markdown", "--data", "-"],
            env={"VIKUNJA_BASE": vikunja.base, "VIKUNJA_MCP_TOKEN": "s3cret"},
            input='{"comment":"Claim: Prerequisites:\\nnone — test"}',
        )

        assert done.returncode == 0, done.stderr
        call = vikunja.calls[0]
        assert call["method"] == "POST"
        assert call["headers"].get("content-type") == "application/json"
        assert call["body"] == b'{"comment":"Claim: Prerequisites:\\nnone \xe2\x80\x94 test"}'




    def test_data_at_file_and_custom_header(self):
        vikunja = self.vikunja
        tmp_path = self.tmp_path
        body_file = tmp_path / "comment.json"
        body_file.write_text('{"comment":"handover"}', encoding="utf-8")
        vikunja.reply = (201, {"Content-Type": "application/json"}, b'{"id":10}')

        done = run_vjk(
            [
                "PUT",
                "/projects/2/views/13/buckets/31/tasks",
                "--data",
                f"@{body_file}",
                "--header",
                "X-Vikunja-Format: markdown",
            ],
            env={"VIKUNJA_BASE": vikunja.base, "VIKUNJA_MCP_TOKEN": "s3cret"},
        )

        assert done.returncode == 0, done.stderr
        call = vikunja.calls[0]
        assert call["headers"].get("x-vikunja-format") == "markdown"
        assert call["body"] == b'{"comment":"handover"}'




    def test_token_falls_back_to_board_env_file_only(self):
        vikunja = self.vikunja
        tmp_path = self.tmp_path
        env_file = tmp_path / "homelab.env"
        env_file.write_text(
            'OTHER_SECRET=nope\nVIKUNJA_MCP_TOKEN="filetok"\n', encoding="utf-8"
        )

        done = run_vjk(
            ["GET", "/tasks/1466"],
            env={"VIKUNJA_BASE": vikunja.base, "BOARD_ENV": str(env_file)},
            home=tmp_path,
        )

        assert done.returncode == 0, done.stderr
        assert vikunja.calls[0]["headers"].get("authorization") == "Bearer filetok"




    def test_missing_token_exits_2_with_guidance(self):
        vikunja = self.vikunja
        tmp_path = self.tmp_path
        done = run_vjk(
            ["GET", "/tasks/1466"],
            env={"VIKUNJA_BASE": vikunja.base},
            home=tmp_path,
        )

        assert done.returncode == 2
        assert "VIKUNJA_MCP_TOKEN" in done.stderr
        assert "point BOARD_ENV" in done.stderr
        assert "export the secrets" not in done.stderr
        assert vikunja.calls == []




    def test_token_falls_back_to_default_secrets_file(self):
        vikunja = self.vikunja
        tmp_path = self.tmp_path
        default_file = tmp_path / ".config" / "secrets" / "homelab.env"
        default_file.parent.mkdir(parents=True)
        default_file.write_text('VIKUNJA_MCP_TOKEN="filetok"\n', encoding="utf-8")

        done = run_vjk(
            ["GET", "/tasks/1466"],
            env={"VIKUNJA_BASE": vikunja.base},
            home=tmp_path,
        )

        assert done.returncode == 0, done.stderr
        assert vikunja.calls[0]["headers"].get("authorization") == "Bearer filetok"




    def test_http_error_prints_status_and_body_and_exits_1(self):
        vikunja = self.vikunja
        vikunja.reply = (
            422,
            {"Content-Type": "application/json"},
            b'{"message":"unexpected additional properties"}',
        )

        done = run_vjk(
            ["PATCH", "/tasks/1466", "--data", '{"bad":1}'],
            env={"VIKUNJA_BASE": vikunja.base, "VIKUNJA_MCP_TOKEN": "s3cret"},
        )

        assert done.returncode == 1
        assert done.stdout == ""
        assert "422" in done.stderr
        assert "unexpected additional properties" in done.stderr




    def test_redirect_is_refused_and_target_is_not_called(self):
        vikunja = self.vikunja
        target = FakeVikunja()
        try:
            vikunja.reply = (
                302,
                {"Location": target.base + "/leaked", "Content-Type": "text/plain"},
                b"moved",
            )

            done = run_vjk(
                ["GET", "/tasks/1466"],
                env={"VIKUNJA_BASE": vikunja.base, "VIKUNJA_MCP_TOKEN": "s3cret"},
            )

            assert done.returncode == 1
            assert "302" in done.stderr
            assert target.calls == []
        finally:
            target.close()




    def test_delete_with_empty_204_prints_nothing(self):
        vikunja = self.vikunja
        vikunja.reply = (204, {}, b"")

        done = run_vjk(
            ["DELETE", "/tasks/1466/labels/3"],
            env={"VIKUNJA_BASE": vikunja.base, "VIKUNJA_MCP_TOKEN": "s3cret"},
        )

        assert done.returncode == 0, done.stderr
        assert done.stdout == ""
        assert vikunja.calls[0]["method"] == "DELETE"
        assert vikunja.calls[0]["path"] == "/api/v2/tasks/1466/labels/3"




    def test_missing_data_file_exits_2_without_traceback(self):
        vikunja = self.vikunja
        tmp_path = self.tmp_path
        done = run_vjk(
            ["POST", "/tasks/1466/comments", "--data", f"@{tmp_path / 'missing.json'}"],
            env={"VIKUNJA_BASE": vikunja.base, "VIKUNJA_MCP_TOKEN": "s3cret"},
        )

        assert done.returncode == 2
        assert done.stderr.startswith("vjk:")
        assert "Traceback" not in done.stderr
        assert vikunja.calls == []




    def test_data_at_file_expands_user(self):
        vikunja = self.vikunja
        tmp_path = self.tmp_path
        (tmp_path / "claim.json").write_text('{"comment":"claim"}', encoding="utf-8")
        vikunja.reply = (201, {"Content-Type": "application/json"}, b'{"id":11}')

        done = run_vjk(
            ["POST", "/tasks/1466/comments", "--data", "@~/claim.json"],
            env={"VIKUNJA_BASE": vikunja.base, "VIKUNJA_MCP_TOKEN": "s3cret"},
            home=tmp_path,
        )

        assert done.returncode == 0, done.stderr
        assert vikunja.calls[0]["body"] == b'{"comment":"claim"}'




    def test_malformed_base_url_is_clean_error(self):
        done = run_vjk(
            ["GET", "/tasks/1466"],
            env={"VIKUNJA_BASE": "not a url", "VIKUNJA_MCP_TOKEN": "s3cret"},
        )

        assert done.returncode == 2
        assert done.stderr.startswith("vjk:")
        assert "VIKUNJA_BASE" in done.stderr
        assert "Traceback" not in done.stderr




    def test_negative_timeout_is_clean_error(self):
        vikunja = self.vikunja
        done = run_vjk(
            ["GET", "/tasks/1466", "--timeout", "-1"],
            env={"VIKUNJA_BASE": vikunja.base, "VIKUNJA_MCP_TOKEN": "s3cret"},
        )

        assert done.returncode == 2
        assert done.stderr.startswith("vjk:")
        assert "timeout" in done.stderr.lower()
        assert "Traceback" not in done.stderr
        assert vikunja.calls == []




    def test_mid_read_timeout_is_clean_error(self):
        vikunja = self.vikunja
        vikunja.delay = 0.4

        done = run_vjk(
            ["GET", "/tasks/1466", "--timeout", "0.1"],
            env={"VIKUNJA_BASE": vikunja.base, "VIKUNJA_MCP_TOKEN": "s3cret"},
        )

        assert done.returncode == 1
        assert done.stderr.startswith("vjk:")
        assert "timed out" in done.stderr
        assert "Traceback" not in done.stderr




    def test_unknown_option_without_value_names_the_option(self):
        vikunja = self.vikunja
        done = run_vjk(
            ["GET", "/tasks/1466", "--bogus"],
            env={"VIKUNJA_BASE": vikunja.base, "VIKUNJA_MCP_TOKEN": "s3cret"},
        )

        assert done.returncode == 2
        assert done.stderr.startswith("vjk:")
        assert "unknown option" in done.stderr
        assert "--bogus" in done.stderr
        assert "needs a value" not in done.stderr
        assert vikunja.calls == []




    def test_clean_env_scrubs_unknown_vikunja_and_board_settings(self):
        with mock.patch.dict(os.environ, {"VIKUNJA_OPERATOR_ONLY": "secret", "BOARD_FUTURE_SETTING": "secret"}):
            full = clean_env({"VIKUNJA_BASE": "http://example.test/api/v2"})

        assert "VIKUNJA_OPERATOR_ONLY" not in full
        assert "BOARD_FUTURE_SETTING" not in full
        assert full["VIKUNJA_BASE"] == "http://example.test/api/v2"




    def test_env_scrub_derives_new_vjk_reads_without_a_manual_list(self):
        source = VJK.read_text(encoding="utf-8") + (
            '\nFUTURE = os.environ.get("MY_FUTURE_SETTING")\n'
        )

        assert "MY_FUTURE_SETTING" in vjk_env_names(source)




    def test_env_scrub_rejects_a_dynamic_vjk_environment_read(self):
        with self.assertRaisesRegex(AssertionError, "dynamically"):
            vjk_env_names("import os\nname = 'X'\nos.environ.get(name)\n")




    def test_env_scrub_handles_imported_environ_aliases(self):
        source = (
            "from os import environ as env, getenv\n"
            "env.get('ALIAS_SETTING')\n"
            "getenv('IMPORTED_SETTING')\n"
        )

        assert {"ALIAS_SETTING", "IMPORTED_SETTING"} <= vjk_env_names(source)




    def test_known_vjk_environment_reads_are_discovered(self):
        assert {
            "VIKUNJA_MCP_TOKEN",
            "BOARD_ENV",
            "VIKUNJA_BASE",
            "VIKUNJA_TIMEOUT",
        } <= vjk_env_names()




    def test_option_token_is_not_swallowed_as_a_value(self):
        vikunja = self.vikunja
        done = run_vjk(
            ["GET", "/tasks/1466", "--data", "--header", "X-Test: yes"],
            env={"VIKUNJA_BASE": vikunja.base, "VIKUNJA_MCP_TOKEN": "s3cret"},
        )

        assert done.returncode == 2
        assert done.stderr.startswith("vjk:")
        assert "--data" in done.stderr
        assert "option" in done.stderr
        assert "Traceback" not in done.stderr
        assert vikunja.calls == []


if __name__ == "__main__":
    unittest.main()
