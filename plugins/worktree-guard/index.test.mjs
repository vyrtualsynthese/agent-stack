import { test } from "node:test"
import assert from "node:assert/strict"
import os from "node:os"
import plugin from "./index.js"
import { LIVE_WINDOW_MS } from "./guard.js"

const WORKTREE = "/home/u/worktrees/proj-card"
const OTHER = "/home/u/projets/config"
// The plugin uses `PROTECTED_DIRS`, which is built from the real home. A read
// test therefore names a path under it, not under the fake `/home/u`.
const HOME = os.homedir()

function feed() {
  const items = []
  const waiters = []
  return {
    push(event) {
      const waiter = waiters.shift()
      if (waiter) waiter(event)
      else items.push(event)
    },
    async *[Symbol.asyncIterator]() {
      while (true) {
        const next = items.length ? items.shift() : await new Promise((resolve) => waiters.push(resolve))
        yield next
      }
    },
  }
}

function harness(session) {
  const hooks = {}
  const events = feed()
  const lookup = (sessionID) => {
    if (session.fail) throw new Error("session lookup failed")
    if (session.sessions) return session.sessions[sessionID]
    return session.current
  }
  const ctx = {
    tool: { hook: async (name, fn) => { hooks[name] = fn } },
    session: {
      get: async ({ sessionID }) => lookup(sessionID),
      list: async () => {
        if (session.listFails) throw new Error("session list failed")
        if (session.pages) return session.pages.shift()
        return { data: session.all || [], cursor: {} }
      },
    },
    event: { subscribe: () => events },
  }
  const settled = () => new Promise((resolve) => setImmediate(resolve))
  return {
    ctx,
    settle: settled,
    async before(tool, input, sessionID = "ses_1") {
      return hooks["execute.before"]({ tool, input, sessionID })
    },
    async moved(sessionID = "ses_1", directory) {
      session.current = { id: sessionID, location: { directory } }
      events.push({ type: "session.moved", data: { sessionID } })
      await settled()
    },
  }
}

const at = (directory) => ({ current: { id: "ses_1", location: { directory } } })

test("a write inside the worktree and under /tmp runs", async () => {
  const h = harness(at(WORKTREE))
  await plugin.setup(h.ctx)
  await h.before("write", { path: `${WORKTREE}/src/app.py`, content: "x" })
  await h.before("edit", { path: "src/app.py", oldString: "a", newString: "b" })
  await h.before("write", { path: "/tmp/opencode/scratch.md", content: "x" })
})

test("a write into the canonical checkout is refused with the worktree named", async () => {
  const h = harness(at(WORKTREE))
  await plugin.setup(h.ctx)
  await assert.rejects(
    h.before("write", { path: `${OTHER}/opencode/AGENTS.md`, content: "x" }),
    (error) => {
      assert.match(error.message, /outside this session's worktree/)
      assert.ok(error.message.includes(WORKTREE))
      assert.ok(error.message.includes(`${OTHER}/opencode/AGENTS.md`))
      assert.match(error.message, /Card #1113/)
      return true
    },
  )
})

test("a non-write tool is ignored", async () => {
  const h = harness(at(WORKTREE))
  await plugin.setup(h.ctx)
  await h.before("read", { path: `${OTHER}/opencode/AGENTS.md` })
})

test("a session whose directory cannot be read fails open", async (t) => {
  t.mock.method(console, "error", () => {})
  const h = harness({ fail: true })
  await plugin.setup(h.ctx)
  await h.before("write", { path: `${OTHER}/x.md`, content: "x" })
})

test("a session without a location fails open", async () => {
  const h = harness({ current: { id: "ses_1" } })
  await plugin.setup(h.ctx)
  await h.before("write", { path: `${OTHER}/x.md`, content: "x" })
})

test("a session read before its location is set is asked again", async () => {
  const session = { current: { id: "ses_1" } }
  const h = harness(session)
  await plugin.setup(h.ctx)
  await h.before("write", { path: `${OTHER}/x.md`, content: "x" }) // no location: allowed
  session.current = { id: "ses_1", location: { directory: WORKTREE } }
  await assert.rejects(h.before("write", { path: `${OTHER}/x.md`, content: "x" }))
})

test("a moved session trusts the new directory, not the cached old one", async () => {
  const h = harness(at(OTHER))
  await plugin.setup(h.ctx)
  await h.before("write", { path: `${OTHER}/x.md`, content: "x" }) // allowed: the session is there
  await h.moved("ses_1", WORKTREE)
  await h.before("write", { path: `${WORKTREE}/x.md`, content: "x" })
  await assert.rejects(h.before("write", { path: `${OTHER}/x.md`, content: "x" }))
})

test("a child session is judged against its own directory", async () => {
  const h = harness({
    sessions: {
      ses_parent: { id: "ses_parent", location: { directory: OTHER } },
      ses_child: { id: "ses_child", parentID: "ses_parent", location: { directory: WORKTREE } },
    },
  })
  await plugin.setup(h.ctx)
  await assert.rejects(h.before("write", { path: `${OTHER}/x.md`, content: "x" }, "ses_child"))
  await h.before("write", { path: `${WORKTREE}/x.md`, content: "x" }, "ses_child")
})

// --- the agent read path (#1284) -------------------------------------------

test("a read of the kubeconfig is refused through the hook", async () => {
  const h = harness(at(WORKTREE))
  await plugin.setup(h.ctx)
  await assert.rejects(h.before("read", { path: `${HOME}/.kube/config` }), (error) => {
    assert.match(error.message, /inside .*\.kube/)
    assert.match(error.message, /Card #1284/)
    return true
  })
  await h.before("read", { path: `${WORKTREE}/src/app.py` })
})

test("grep on the ssh directory is refused through the hook", async () => {
  const h = harness(at(WORKTREE))
  await plugin.setup(h.ctx)
  await assert.rejects(
    h.before("grep", { path: `${HOME}/.ssh`, pattern: "BEGIN" }),
    /inside .*\.ssh/,
  )
})

test("a child session's read is judged too", async () => {
  const h = harness({
    sessions: {
      ses_child: { id: "ses_child", parentID: "ses_parent", location: { directory: WORKTREE } },
    },
  })
  await plugin.setup(h.ctx)
  await assert.rejects(
    h.before("read", { path: `${HOME}/.ssh/github` }, "ses_child"),
    /card #1284/i,
  )
})

// --- worktree removal (#1190) ---------------------------------------------

const now = Date.now()
const live = (id, directory) => ({
  id,
  location: { directory },
  time: { updated: now - 60_000 },
})

test("a worktree removal is refused while a session is live inside it", async () => {
  const h = harness({ current: { id: "ses_driver", location: { directory: OTHER } } })
  h.ctx.session.list = async () => ({
    data: [live("ses_card", `${WORKTREE}/src`)],
    cursor: {},
  })
  await plugin.setup(h.ctx)
  await assert.rejects(h.before("worktree_remove", { directory: WORKTREE }), (error) => {
    assert.match(error.message, /in use by a live session/)
    assert.ok(error.message.includes("ses_card"))
    assert.ok(error.message.includes(WORKTREE))
    return true
  })
})

test("a worktree removal runs when the session inside it has gone stale", async () => {
  const h = harness({ current: { id: "ses_driver", location: { directory: OTHER } } })
  h.ctx.session.list = async () => ({
    data: [
      {
        id: "ses_card",
        location: { directory: WORKTREE },
        time: {
          updated: now - LIVE_WINDOW_MS - 60_000,
          busy: now - LIVE_WINDOW_MS - 120_000,
          idle: now - LIVE_WINDOW_MS - 90_000,
        },
      },
    ],
    cursor: {},
  })
  await plugin.setup(h.ctx)
  await h.before("worktree_remove", { directory: WORKTREE })
})

test("a stale record still in a turn refuses the removal through the plugin", async () => {
  const h = harness({ current: { id: "ses_driver", location: { directory: OTHER } } })
  h.ctx.session.list = async () => ({
    data: [
      {
        id: "ses_waiting",
        location: { directory: WORKTREE },
        time: {
          updated: now - LIVE_WINDOW_MS - 30_000,
          busy: now - LIVE_WINDOW_MS - 60_000,
        },
      },
    ],
    cursor: {},
  })
  await plugin.setup(h.ctx)
  await assert.rejects(h.before("worktree_remove", { directory: WORKTREE }), (error) => {
    assert.match(error.message, /may still be in use/)
    assert.match(error.message, /turn/)
    assert.ok(error.message.includes("ses_waiting"))
    return true
  })
})

test("the Code Mode spelling of the removal tool is guarded too", async () => {
  const h = harness({ current: { id: "ses_driver", location: { directory: OTHER } } })
  h.ctx.session.list = async () => ({ data: [live("ses_card", WORKTREE)], cursor: {} })
  await plugin.setup(h.ctx)
  await assert.rejects(
    h.before("opencode_worktree_remove", { directory: WORKTREE }),
    /in use by a live session/,
  )
})

test("an unreadable session list refuses the removal instead of guessing", async (t) => {
  t.mock.method(console, "error", () => {})
  const h = harness({
    current: { id: "ses_driver", location: { directory: OTHER } },
    listFails: true,
  })
  await plugin.setup(h.ctx)
  await assert.rejects(h.before("worktree_remove", { directory: WORKTREE }), (error) => {
    assert.match(error.message, /could not list OpenCode sessions/)
    assert.match(error.message, /Card #1190/)
    return true
  })
})

test("a removal outside every session's directory is not refused", async () => {
  const h = harness({ current: { id: "ses_driver", location: { directory: OTHER } } })
  h.ctx.session.list = async () => ({ data: [live("ses_card", WORKTREE)], cursor: {} })
  await plugin.setup(h.ctx)
  await h.before("worktree_remove", { directory: `${OTHER}-scratch` })
})

test("a shell command that removes the worktree is refused as well", async () => {
  const h = harness({ current: { id: "ses_driver", location: { directory: OTHER } } })
  h.ctx.session.list = async () => ({ data: [live("ses_card", WORKTREE)], cursor: {} })
  await plugin.setup(h.ctx)
  await assert.rejects(
    h.before("shell", { command: `git worktree remove ${WORKTREE}` }),
    /in use by a live session/,
  )
  await assert.rejects(
    h.before("shell", { command: `rm -rf ${WORKTREE}` }),
    /in use by a live session/,
  )
  await h.before("shell", { command: "git worktree list" })
})

test("a live session on a later page still blocks the removal", async () => {
  const h = harness({
    current: { id: "ses_driver", location: { directory: OTHER } },
    pages: [
      { data: [], cursor: { next: "page-2" } },
      { data: [live("ses_card", WORKTREE)], cursor: {} },
    ],
  })
  await plugin.setup(h.ctx)
  await assert.rejects(
    h.before("worktree_remove", { directory: WORKTREE }),
    /in use by a live session/,
  )
})

test("a loop-driven shell removal is refused through the hook, even with no sessions", async () => {
  const h = harness({ current: { id: "ses_driver", location: { directory: OTHER } } })
  h.ctx.session.list = async () => ({ data: [], cursor: {} })
  await plugin.setup(h.ctx)
  await assert.rejects(
    h.before("shell", {
      command:
        `for p in $(git worktree list --porcelain | awk '/^worktree /{print $2}'); ` +
        `do git worktree remove "$p"; done`,
    }),
    /cannot read|without a path/,
  )
})
