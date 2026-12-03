import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { tail, runSuite } from "./runner.js"

const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "verify-run-"))

test("tail keeps the end and caps bytes", () => {
  const text = "a".repeat(9000) + "THE-END"
  const capped = tail(text, 4096)
  assert.ok(Buffer.byteLength(capped) <= 4096)
  assert.ok(capped.endsWith("THE-END"))
})

test("tail caps the line count too", () => {
  const text = Array.from({ length: 100 }, (_, i) => `line ${i}`).join("\n")
  const capped = tail(text, 4096)
  assert.equal(capped.split("\n").length, 60)
  assert.ok(capped.endsWith("line 99"))
})

test("a passing command", async () => {
  const result = await runSuite({ command: "true", cwd, timeoutMs: 5000 })
  assert.equal(result.ok, true)
  assert.equal(result.exitCode, 0)
})

test("a failing command keeps its output", async () => {
  const result = await runSuite({ command: "echo boom && exit 3", cwd, timeoutMs: 5000 })
  assert.equal(result.ok, false)
  assert.equal(result.exitCode, 3)
  assert.match(result.output, /boom/)
})

test("a hung command is killed and reported as a failure", async () => {
  const result = await runSuite({ command: "sleep 30", cwd, timeoutMs: 150 })
  assert.equal(result.ok, false)
  assert.equal(result.timedOut, true)
  assert.ok(result.durationMs < 5000, `waited ${result.durationMs} ms`)
})

test("tail cuts at a line boundary when the byte cap falls inside a line", () => {
  const text = Array.from({ length: 1000 }, (_, i) => `line ${i} with enough words to fill the cap`).join("\n")
  const capped = tail(text, 500)
  assert.ok(/^line \d+ /.test(capped), capped.slice(0, 30))
  assert.ok(capped.split("\n").length <= 60)
})
