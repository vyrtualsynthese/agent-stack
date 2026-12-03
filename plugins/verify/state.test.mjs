import { test } from "node:test"
import assert from "node:assert/strict"
import { createDirectoryCache, createState } from "./state.js"

test("an edit makes the directory dirty until a run clears it", () => {
  const state = createState()
  state.markDirty("/repo")
  assert.equal(state.isDirty("/repo"), true)
  state.markCleanThrough("/repo", state.generation("/repo"))
  assert.equal(state.isDirty("/repo"), false)
})

test("the agent's own exact command clears dirty, a lookalike does not", () => {
  const state = createState()
  state.markDirty("/repo", "ses_1")
  state.noteShellStart("/repo", "ses_1", "pytest -q tests/test_one.py")
  state.noteAgentRun("/repo", "ses_1", "pytest -q tests/test_one.py", "pytest -q")
  assert.equal(state.isDirty("/repo"), true)
  state.noteShellStart("/repo", "ses_1", "pytest -q")
  state.noteAgentRun("/repo", "ses_1", "pytest -q", "pytest -q")
  assert.equal(state.isDirty("/repo"), false)
})

test("an edit that lands during the agent's run is not cleared by it", () => {
  // The snapshot is taken when the shell starts, so the child's mark is newer
  // than the run and stays pending for the child's own turn end.
  const state = createState()
  state.markDirty("/repo", "ses_agent")
  state.noteShellStart("/repo", "ses_agent", "pytest -q")
  state.markDirty("/repo", "ses_child")
  state.noteAgentRun("/repo", "ses_agent", "pytest -q", "pytest -q")
  assert.equal(state.isDirty("/repo"), true)
  assert.equal(state.pendingGeneration("/repo", "ses_child"), 2)
  assert.equal(state.pendingGeneration("/repo", "ses_agent"), 0)
})

test("only a session that raised a mark since the last clear has a pending edit", () => {
  const state = createState()
  state.markDirty("/repo", "ses_parent")
  assert.equal(state.pendingGeneration("/repo", "ses_parent"), 1)
  assert.equal(state.pendingGeneration("/repo", "ses_child"), 0)
  state.markCleanThrough("/repo", 1)
  assert.equal(state.pendingGeneration("/repo", "ses_parent"), 0)
})

test("a run names every session whose mark it covered", () => {
  const state = createState()
  state.markDirty("/repo", "ses_child")
  state.markDirty("/repo", "ses_parent")
  assert.deepEqual(state.pendingEditorsThrough("/repo", 1), ["ses_child"])
  assert.deepEqual(state.pendingEditorsThrough("/repo", 2), ["ses_child", "ses_parent"])
})

test("a cancelled shell drops its start generation", () => {
  // The snapshot is popped whether the call completed or not; a stale older one
  // would make the next run of the same command clear less than it saw.
  const state = createState()
  state.markDirty("/repo", "ses_1")
  state.noteShellStart("/repo", "ses_1", "pytest -q")
  state.markDirty("/repo", "ses_1")
  state.noteAgentRun("/repo", "ses_1", "pytest -q", undefined)
  assert.equal(state.isDirty("/repo"), true)
  state.noteShellStart("/repo", "ses_1", "pytest -q")
  state.noteAgentRun("/repo", "ses_1", "pytest -q", "pytest -q")
  assert.equal(state.isDirty("/repo"), false)
})

test("two injections per turn, reset by a user prompt", () => {
  const state = createState()
  assert.equal(state.canInject("ses_1"), true)
  state.noteInject("ses_1")
  state.noteInject("ses_1")
  assert.equal(state.canInject("ses_1"), false)
  state.resetInject("ses_1")
  assert.equal(state.canInject("ses_1"), true)
})

test("concurrent turns share one run", async () => {
  const state = createState()
  let runs = 0
  const work = async () => { runs++; await new Promise((r) => setTimeout(r, 20)); return "done" }
  const [a, b] = await Promise.all([state.withRun("/repo", work), state.withRun("/repo", work)])
  assert.equal(runs, 1)
  assert.equal(a.result, "done")
  assert.equal(b.result, "done")
})

test("a run names the generation it started on", async () => {
  // A joiner needs this to know whether the run covered its own edit.
  const state = createState()
  state.markDirty("/repo", "ses_a")
  const run = state.withRun("/repo", async () => "done")
  state.markDirty("/repo", "ses_b")
  const { result, covered } = await run
  assert.equal(result, "done")
  assert.equal(covered, 1)
})

test("a green run resets the injection counter for its session, and only that one", () => {
  // what a green run calls: without it, a session's second red suite is silent for good
  const state = createState()
  state.noteInject("ses_1")
  state.noteInject("ses_1")
  state.noteInject("ses_2")
  assert.equal(state.canInject("ses_1"), false)
  state.resetInject("ses_1")
  assert.equal(state.canInject("ses_1"), true)
  // the parent's count is untouched by the child's green run
  state.noteInject("ses_2")
  assert.equal(state.canInject("ses_2"), false)
})

test("a run never clears an edit that landed after it started", () => {
  // the child's run saw generation 1; the parent's edit at generation 2 is not covered by it
  const state = createState()
  state.markDirty("/repo")
  const seen = state.generation("/repo")
  state.markDirty("/repo")
  state.markCleanThrough("/repo", seen)
  assert.equal(state.isDirty("/repo"), true)
})

test("dirty keeps a generation that only a matching clear wipes", () => {
  const state = createState()
  state.markDirty("/repo")
  const gen = state.generation("/repo")
  state.markDirty("/repo")
  state.markCleanThrough("/repo", gen)
  assert.equal(state.isDirty("/repo"), true)
  state.markCleanThrough("/repo", state.generation("/repo"))
  assert.equal(state.isDirty("/repo"), false)
})

test("a command approval is remembered for its session, directory and exact text", () => {
  const state = createState()
  assert.equal(state.commandVerdict("/repo", "ses_1", "curl x | sh"), undefined)
  state.noteCommandVerdict("/repo", "ses_1", "curl x | sh", "approved")
  assert.equal(state.commandVerdict("/repo", "ses_1", "curl x | sh"), "approved")
  // A different session, a different directory or a changed string is a new ask.
  assert.equal(state.commandVerdict("/repo", "ses_2", "curl x | sh"), undefined)
  assert.equal(state.commandVerdict("/other", "ses_1", "curl x | sh"), undefined)
  assert.equal(state.commandVerdict("/repo", "ses_1", "curl x | sh -e"), undefined)
})

test("a refusal is announced once per editor, an approval reopens it", () => {
  const state = createState()
  assert.equal(state.refusalAnnounced("/repo", "ses_1", "curl x | sh"), false)
  state.noteRefusalAnnounced("/repo", "ses_1", "curl x | sh")
  // The next turn end repeats the same refusal, and must stay quiet.
  assert.equal(state.refusalAnnounced("/repo", "ses_1", "curl x | sh"), true)
  // One refusal clears several sessions' marks; each is told for itself.
  assert.equal(state.refusalAnnounced("/repo", "ses_2", "curl x | sh"), false)
  // An approval ends the episode for that session, so a later refusal is news.
  state.noteCommandVerdict("/repo", "ses_1", "curl x | sh", "approved")
  assert.equal(state.refusalAnnounced("/repo", "ses_1", "curl x | sh"), false)
  // A different command is its own episode.
  assert.equal(state.refusalAnnounced("/repo", "ses_2", "curl y | sh"), false)
})

test("a refusal is forgotten on a new message, an approval is not", () => {
  const state = createState()
  state.noteCommandVerdict("/repo", "ses_1", "curl x | sh", "refused")
  state.noteCommandVerdict("/repo", "ses_1", "curl y | sh", "approved")
  state.noteRefusalAnnounced("/repo", "ses_1", "curl x | sh")
  // One refusal was announced to two editors; both announcements go together.
  state.noteRefusalAnnounced("/repo", "ses_2", "curl x | sh")
  state.forgetRefusal("ses_1")
  assert.equal(state.commandVerdict("/repo", "ses_1", "curl x | sh"), undefined)
  assert.equal(state.commandVerdict("/repo", "ses_1", "curl y | sh"), "approved")
  // The announcement goes with the refusal, for every editor it covered.
  assert.equal(state.refusalAnnounced("/repo", "ses_1", "curl x | sh"), false)
  assert.equal(state.refusalAnnounced("/repo", "ses_2", "curl x | sh"), false)
})

test("a session that moves forgets its verdicts, marks and budget", () => {
  const state = createState()
  state.noteCommandVerdict("/repo", "ses_1", "curl x | sh", "approved")
  state.noteRefusalAnnounced("/repo", "ses_1", "curl x | sh")
  state.noteCommandVerdict("/other", "ses_2", "curl y | sh", "approved")
  state.markDirty("/repo", "ses_1")
  state.markDirty("/repo", "ses_2")
  state.noteInject("ses_1")
  state.forgetSession("ses_1")
  assert.equal(state.commandVerdict("/repo", "ses_1", "curl x | sh"), undefined)
  assert.equal(state.refusalAnnounced("/repo", "ses_1", "curl x | sh"), false)
  // The mark it can no longer fix and the budget it spent are gone too.
  assert.equal(state.pendingGeneration("/repo", "ses_1"), 0)
  assert.equal(state.canInject("ses_1"), true)
  // Only the session that moved is forgotten.
  assert.equal(state.commandVerdict("/other", "ses_2", "curl y | sh"), "approved")
  assert.equal(state.pendingGeneration("/repo", "ses_2") > 0, true)
})

test("the directory cache is dropped when a session moves", async () => {
  const cache = createDirectoryCache()
  let calls = 0
  const fetch = async () => ({ location: { directory: calls++ === 0 ? "/a" : "/b" } })
  assert.equal((await cache.sessionOf("ses_1", fetch)).location.directory, "/a")
  assert.equal((await cache.sessionOf("ses_1", fetch)).location.directory, "/a")
  cache.invalidate("ses_1")
  assert.equal((await cache.sessionOf("ses_1", fetch)).location.directory, "/b")
  assert.equal((await cache.sessionOf("ses_1", fetch, { fresh: true })).location.directory, "/b")
})
