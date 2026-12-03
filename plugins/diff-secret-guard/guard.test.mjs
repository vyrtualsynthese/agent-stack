import { test } from "node:test"
import assert from "node:assert/strict"
import { findSecret, findSecretInPrompt, looksLikeDiff, refusalFor, secretKind } from "./guard.js"

const DIFF = `diff --git a/config.env b/config.env
new file mode 100644
--- /dev/null
+++ b/config.env
@@ -0,0 +1,3 @@
+DB_HOST=localhost
+DB_PASSWORD=hunter2hunter2
+DB_PORT=5432
`

const CLEAN = `diff --git a/src/app.py b/src/app.py
index 1111111..2222222 100644
--- a/src/app.py
+++ b/src/app.py
@@ -1,3 +1,3 @@
 def main():
-    print("old")
+    print("new")
`

const PROMPT = `Review this diff for card 1212.

\`\`\`diff
diff --git a/config.env b/config.env
--- /dev/null
+++ b/config.env
@@ -0,0 +1,2 @@
+DB_HOST=localhost
+DB_PASSWORD=hunter2hunter2
\`\`\`
`

test("a diff that adds a dotenv password line is refused", () => {
  const hit = findSecret(DIFF)
  assert.equal(hit.line, 7)
  assert.match(hit.kind, /credential/)
  assert.match(refusalFor(DIFF, "review.diff"), /review\.diff:7/)
  assert.match(refusalFor(DIFF, "review.diff"), /card #1212/)
  // The refusal names the place, never the value: the message lands in the
  // reviewer's own context, which is the one place the secret must not go.
  assert.doesNotMatch(refusalFor(DIFF, "review.diff"), /hunter2hunter2/)
})

test("a removed secret line is refused too", () => {
  const text = `--- a/config.env
+++ b/config.env
@@ -1,2 +1,1 @@
-DB_PASSWORD=hunter2hunter2
 DB_HOST=localhost
`
  assert.equal(findSecret(text).line, 4)
})

test("a secret on a context line is refused", () => {
  // A patch carries three context lines by default, so an unchanged secret
  // line is part of what reaches the provider even when the change is elsewhere.
  const text = `--- a/config.env
+++ b/config.env
@@ -1,3 +1,3 @@
 DB_HOST=localhost
 DB_PASSWORD=hunter2hunter2
-DB_PORT=5432
+DB_PORT=5433
`
  assert.equal(findSecret(text).line, 5)
})

test("a clean diff passes", () => {
  assert.ok(looksLikeDiff(CLEAN))
  assert.equal(findSecret(CLEAN), null)
  assert.equal(refusalFor(CLEAN, "review.diff"), null)
})

test("a source file that hard-codes a password is not a diff and passes", () => {
  // The reviewer is allowed to read the tree: a hard-coded secret in source
  // is a finding it must see. Only the diff route being handed over is guarded.
  const source = 'def connect():\n    password = "hunter2hunter2"\n'
  assert.equal(looksLikeDiff(source), false)
  assert.equal(findSecret(source), null)
})

test("a placeholder, a reference or a type annotation passes", () => {
  const lines = [
    "+DB_PASSWORD=${DB_PASSWORD}",
    "+API_KEY=",
    "+TOKEN=changeme",
    "+CLIENT_SECRET=<redacted>",
    '+PASSWORD=""',
    "+  password: str",
    "+  api_key: Optional[str] = None",
    '+  token = os.getenv("GITHUB_TOKEN")',
    "+  password: SomeType[Secret]",
    "+SECRET_NAME=my-secret",
  ]
  for (const line of lines) {
    assert.equal(secretKind(line.slice(1)), null, line)
  }
})

test("provider token shapes are caught without a key name", () => {
  const cases = [
    "+-----BEGIN OPENSSH PRIVATE KEY-----",
    "+aws_secret=AEXAMPLEKEYABCDEFGHIJ",
    "+x=AKIAIOSFODNN7EXAMPLE",
    "+Authorization: Bearer abcdefghijklmnopqrstuvwxyz123456",
    '+  "token": "ghp_abcdefghijklmnopqrstuvwxyz0123456789"',
    "+slack=xoxb-123456789012-abcdefghijkl",
    "+google=AIzaabcdefghijklmnopqrstuvwxyz012345678",
    "+DATABASE_URL=postgres://app:s3cr3tpass@db.internal/app",
  ]
  for (const line of cases) {
    assert.ok(secretKind(line.slice(1)), line)
  }
})

test("a removed private key line is not mistaken for a file header", () => {
  const text = `--- a/id_rsa
+++ b/id_rsa
@@ -1,2 +1,1 @@
------BEGIN OPENSSH PRIVATE KEY-----
 b3BlbnNzaC1rZXktdjEAAAAA
`
  assert.equal(findSecret(text).line, 4)
})

test("an exported dotenv line is scanned in a prompt", () => {
  assert.equal(findSecretInPrompt("export DB_PASSWORD=hunter2hunter2\n").line, 1)
})

test("prose that is not a diff is left alone", () => {
  const text = "The database password is in keys.env and was rotated yesterday."
  assert.equal(findSecret(text), null)
})

test("a pasted diff in a dispatch prompt is scanned", () => {
  assert.ok(looksLikeDiff(PROMPT))
  const hit = findSecret(PROMPT)
  assert.equal(hit.line, 9)
})

test("a dotenv file pasted without diff markers is scanned in a prompt", () => {
  const prompt = "Review the change against these values:\nDB_PASSWORD=hunter2hunter2\n"
  assert.equal(findSecret(prompt), null)
  assert.equal(findSecretInPrompt(prompt).line, 2)
  // A hunk pasted without its headers is the same leak.
  assert.equal(findSecretInPrompt("The changed line:\n+DB_PASSWORD=hunter2hunter2\n").line, 2)
  assert.equal(findSecretInPrompt("-token: ghp_abcdefghijklmnopqrstuvwxyz0123456789\n").line, 1)
  // Prose is not an assignment, and neither is a source line without a value.
  assert.equal(findSecretInPrompt("The password is in keys.env.\n"), null)
  assert.equal(findSecretInPrompt('password = ""\n'), null)
  // A pasted source line that does carry a value is refused: the reviewer can
  // read the file itself, but the value must not ride the prompt.
  assert.ok(findSecretInPrompt('password = "hunter2hunter2"\n'))
})

test("a value that starts with @ is not a placeholder", () => {
  assert.ok(secretKind("DB_PASSWORD=@dmin-secret"))
})

test("short, bracketed and basic-auth values are candidates", () => {
  // Each was passed as a placeholder by the first cut: a four-digit PIN, a
  // password with parentheses, and the base64 blob behind `curl -u`.
  assert.ok(secretKind("PASSWORD=1234"))
  assert.ok(secretKind("DB_PASSWORD=p@ss(w0rd)"))
  assert.ok(
    secretKind("Authorization: Basic dXNlcjpwYXNzd29yZA=="),
  )
  // A type annotation and a call are still excluded.
  assert.equal(secretKind("password: dict"), null)
  assert.equal(secretKind("password = get_password()"), null)
})

test("the common secret key names are recognised", () => {
  for (const line of [
    "CREDENTIALS=abcdefgh",
    "SECRET_KEY=abcdefgh",
    "JWT_SECRET=abcdefgh",
    "AWS_SECRET_ACCESS_KEY=abcdefgh",
    "MYSQL_ROOT_PASSWORD=abcdefgh",
  ]) {
    assert.ok(secretKind(line), line)
  }
})

test("a diff header alone does not make a secret out of a file name", () => {
  const text = `diff --git a/config.env b/config.env
--- a/config.env
+++ b/config.env
@@ -1 +1 @@
-DB_HOST=old
+DB_HOST=new
`
  assert.equal(findSecret(text), null)
})
