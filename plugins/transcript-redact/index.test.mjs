import { test } from "node:test"
import assert from "node:assert/strict"
import { createPlugin } from "./index.js"

function harness(events, redact) {
  const listeners = []
  const ctx = {
    event: {
      subscribe: async function* ({ types }) {
        for (const event of events) {
          if (types.includes(event.type)) yield event
          await new Promise((resolve) => setImmediate(resolve))
        }
        await new Promise((resolve) => setImmediate(resolve))
        listeners.push(types)
      },
    },
  }
  return { ctx, redact }
}

function created(id, file) {
  return { type: "shell.created", data: { info: { id, file, command: "env" } } }
}

function exited(id) {
  return { type: "shell.exited", data: { id, exit: 0, status: "exited" } }
}

async function settle() {
  for (let i = 0; i < 5; i += 1) {
    await new Promise((resolve) => setImmediate(resolve))
  }
}

test("a transcript is redacted when its shell exits", async () => {
  const calls = []
  const events = [created("sh_1", "/store/sh_1.out"), exited("sh_1")]
  const h = harness(events, async (file) => calls.push(file))

  await createPlugin(h.redact).setup(h.ctx)
  await settle()

  assert.deepEqual(calls, ["/store/sh_1.out"])
})

test("a shell that has not exited is not touched", async () => {
  const calls = []
  const events = [created("sh_1", "/store/sh_1.out")]
  const h = harness(events, async (file) => calls.push(file))

  await createPlugin(h.redact).setup(h.ctx)
  await settle()

  assert.deepEqual(calls, [])
})

test("a background shell is redacted at its real exit, not at creation", async () => {
  const calls = []
  const events = [created("sh_bg", "/store/sh_bg.out"), exited("sh_bg")]
  const h = harness(events, async (file) => calls.push(file))

  await createPlugin(h.redact).setup(h.ctx)
  await settle()

  assert.deepEqual(calls, ["/store/sh_bg.out"])
})

test("a redactor failure is logged, not raised into the shell", async () => {
  const original = console.error
  const logged = []
  console.error = (...args) => logged.push(args.join(" "))
  try {
    const events = [created("sh_1", "/store/sh_1.out"), exited("sh_1")]
    const h = harness(events, async () => {
      throw new Error("helper unavailable")
    })
    await createPlugin(h.redact).setup(h.ctx)
    await settle()
    assert.match(logged.join("\n"), /could not redact \/store\/sh_1\.out/)
  } finally {
    console.error = original
  }
})

test("an exit with no matching creation is skipped quietly", async () => {
  const calls = []
  const events = [exited("sh_unknown")]
  const h = harness(events, async (file) => calls.push(file))

  await createPlugin(h.redact).setup(h.ctx)
  await settle()

  assert.deepEqual(calls, [])
})

test("a file still being redacted is not started twice", async () => {
  let release
  const gate = new Promise((resolve) => (release = resolve))
  const calls = []
  const events = [
    created("sh_1", "/store/sh_same.out"),
    created("sh_2", "/store/sh_same.out"),
    exited("sh_1"),
    exited("sh_2"),
  ]
  const h = harness(events, async (file) => {
    calls.push(file)
    await gate
  })

  await createPlugin(h.redact).setup(h.ctx)
  await settle()
  assert.deepEqual(calls, ["/store/sh_same.out"])

  release()
  await settle()
  assert.deepEqual(calls, ["/store/sh_same.out"])
})
