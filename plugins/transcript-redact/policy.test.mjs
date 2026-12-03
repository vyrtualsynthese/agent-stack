import { test } from "node:test"
import assert from "node:assert/strict"
import { createIndex } from "./policy.js"

function info(id, file, command = "env") {
  return { id, file, command, metadata: { sessionID: "ses_1" } }
}

test("a created shell's file is handed out when it exits", () => {
  const index = createIndex()
  index.remember(info("sh_1", "/store/sh_1.out"))

  assert.equal(index.take("sh_1"), "/store/sh_1.out")
})

test("an exited shell is handed out once only", () => {
  const index = createIndex()
  index.remember(info("sh_1", "/store/sh_1.out"))

  assert.equal(index.take("sh_1"), "/store/sh_1.out")
  assert.equal(index.take("sh_1"), null)
})

test("an exit this index never saw the start of is not guessed at", () => {
  const index = createIndex()

  assert.equal(index.take("sh_loaded_before_the_plugin"), null)
})

test("a removed shell is forgotten without being redacted", () => {
  const index = createIndex()
  index.remember(info("sh_1", "/store/sh_1.out"))

  index.forget("sh_1")

  assert.equal(index.take("sh_1"), null)
})

test("a created event without a file or an id is ignored", () => {
  const index = createIndex()

  assert.equal(index.remember({ id: "sh_1" }), null)
  assert.equal(index.remember({ file: "/store/sh_1.out" }), null)
  assert.equal(index.remember(null), null)
  assert.equal(index.size, 0)
})

test("the oldest rows fall out so a long-lived server stays bounded", () => {
  const index = createIndex()
  for (let i = 0; i < 60; i += 1) {
    index.remember(info(`sh_${i}`, `/store/sh_${i}.out`))
  }

  assert.equal(index.size, 50)
  assert.equal(index.take("sh_0"), null)
  assert.equal(index.take("sh_59"), "/store/sh_59.out")
})

test("a repeated id replaces its file rather than growing the map", () => {
  const index = createIndex()
  index.remember(info("sh_1", "/store/first.out"))
  index.remember(info("sh_1", "/store/second.out"))

  assert.equal(index.size, 1)
  assert.equal(index.take("sh_1"), "/store/second.out")
})
