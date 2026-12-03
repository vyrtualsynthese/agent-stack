import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import plugin from "./index.js"

const SECRET_DIFF = `diff --git a/config.env b/config.env
--- /dev/null
+++ b/config.env
@@ -0,0 +1,2 @@
+DB_HOST=localhost
+DB_PASSWORD=hunter2hunter2
`

const CLEAN_DIFF = `diff --git a/src/app.py b/src/app.py
--- a/src/app.py
+++ b/src/app.py
@@ -1 +1 @@
-print("old")
+print("new")
`

function harness(directory = "/tmp") {
  const hooks = {}
  const ctx = {
    tool: { hook: async (name, fn) => (hooks[name] = fn) },
    session: { get: async () => ({ location: { directory } }) },
  }
  return {
    ctx,
    before(tool, input, agent) {
      return hooks["execute.before"]({ tool, input, agent, sessionID: "ses_1" })
    },
  }
}

function scratch(files) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "diff-secret-guard-"))
  const made = {}
  for (const [name, content] of Object.entries(files)) {
    const file = path.join(directory, name)
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, content)
    made[name] = file
  }
  return made
}

test("a reviewer reading a secret-bearing diff is refused", async () => {
  const files = scratch({ "review.diff": SECRET_DIFF })
  const h = harness()
  await plugin.setup(h.ctx)
  await assert.rejects(
    h.before("read", { path: files["review.diff"] }, "reviewer"),
    (error) => {
      assert.match(error.message, /diff-secret-guard/)
      assert.ok(error.message.includes(files["review.diff"]))
      assert.match(error.message, /card #1212/)
      assert.doesNotMatch(error.message, /hunter2hunter2/)
      return true
    },
  )
})

test("both review lanes and the security reader are guarded", async () => {
  const files = scratch({ "review.diff": SECRET_DIFF })
  for (const agent of ["reviewer", "reviewer-deep", "auditor"]) {
    const h = harness()
    await plugin.setup(h.ctx)
    await assert.rejects(
      h.before("read", { path: files["review.diff"] }, agent),
      undefined,
      agent,
    )
  }
})

test("the session itself may read the same file", async () => {
  // The guard is the handover, not the worktree: a writer inspecting its own
  // diff is not the leak the card names.
  const files = scratch({ "review.diff": SECRET_DIFF })
  const h = harness()
  await plugin.setup(h.ctx)
  await h.before("read", { path: files["review.diff"] }, "build")
  await h.before("read", { path: files["review.diff"] }, "implementer")
})

test("a reviewer reading a clean diff passes", async () => {
  const files = scratch({ "review.diff": CLEAN_DIFF })
  const h = harness()
  await plugin.setup(h.ctx)
  await h.before("read", { path: files["review.diff"] }, "reviewer")
})

test("a secret diff pasted into the dispatch prompt is refused", async () => {
  const h = harness()
  await plugin.setup(h.ctx)
  await assert.rejects(
    h.before(
      "subagent",
      { agent: "reviewer", description: "review", prompt: `Review:\n${SECRET_DIFF}` },
      "build",
    ),
    /diff-secret-guard/,
  )
  // A dispatch to a lane that is not a reader is not this guard's business.
  await h.before(
    "subagent",
    { agent: "general", description: "run", prompt: `Review:\n${SECRET_DIFF}` },
    "build",
  )
})

test("a reviewer grepping the secret diff file is refused", async () => {
  const files = scratch({ "review.diff": SECRET_DIFF, "src": CLEAN_DIFF })
  const h = harness()
  await plugin.setup(h.ctx)
  await assert.rejects(
    h.before("grep", { pattern: "PASSWORD", path: files["review.diff"] }, "reviewer"),
    /diff-secret-guard/,
  )
  // A directory grep returns matching lines from files the guard never opened,
  // which is the limitation the docs already record for `.env`.
  await h.before("grep", { pattern: "PASSWORD", path: path.dirname(files.src) }, "reviewer")
})

test("the control reads the content, not the file name", async () => {
  // The card's defect is that `.diff` is not `.env` to a name-matched rule.
  // The same bytes are refused under each name, so the extension buys nothing.
  const files = scratch({
    "review.diff": SECRET_DIFF,
    "config.env": SECRET_DIFF,
    "notes.txt": SECRET_DIFF,
  })
  for (const file of Object.values(files)) {
    const h = harness()
    await plugin.setup(h.ctx)
    await assert.rejects(
      h.before("read", { path: file }, "reviewer"),
      /diff-secret-guard/,
      file,
    )
  }
})

test("a relative path is resolved against the session's directory", async () => {
  const files = scratch({ "review.diff": SECRET_DIFF })
  const h = harness(path.dirname(files["review.diff"]))
  await plugin.setup(h.ctx)
  await assert.rejects(
    h.before("read", { path: "review.diff" }, "reviewer"),
    /diff-secret-guard/,
  )
})

test("an unreadable target fails open", async (t) => {
  const logged = t.mock.method(console, "error", () => {})
  const h = harness()
  await plugin.setup(h.ctx)
  await h.before("read", { path: "/no/such/directory/review.diff" }, "reviewer")
  assert.equal(logged.mock.callCount(), 0)
})

test("a tool other than read, grep or subagent is ignored", async () => {
  const h = harness()
  await plugin.setup(h.ctx)
  await h.before("glob", { pattern: "*.diff" }, "reviewer")
  await h.before("shell", { command: "git diff" }, "reviewer")
})
