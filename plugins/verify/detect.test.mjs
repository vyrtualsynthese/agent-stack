import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { detectCommand } from "./detect.js"

// The repository this plugin ships in: the case below is the one it must hit,
// because it has no uv.lock, no .venv, no pytest config and no Makefile target.
const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..")

function repo(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "verify-detect-"))
  for (const [name, body] of Object.entries(files)) {
    const target = path.join(dir, name)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.writeFileSync(target, body)
  }
  return dir
}

test("an explicit .opencode/verify.json wins", () => {
  const dir = repo({
    ".opencode/verify.json": JSON.stringify({ command: "make check", timeout_seconds: 42 }),
    "package.json": JSON.stringify({ scripts: { test: "vitest" } }),
  })
  assert.deepEqual(detectCommand(dir), {
    command: "make check", cwd: dir, timeoutMs: 42000, source: "verify-json",
  })
})

test("package.json test script is used", () => {
  const dir = repo({ "package.json": JSON.stringify({ scripts: { test: "vitest run" } }) })
  assert.equal(detectCommand(dir).command, "npm test")
})

test("the npm placeholder is not a test command", () => {
  const dir = repo({ "package.json": JSON.stringify({ scripts: { test: "echo \"Error: no test specified\" && exit 1" } }) })
  assert.equal(detectCommand(dir), null)
})

test("a linked virtualenv with a tests directory", () => {
  const dir = repo({ ".venv/bin/python": "", "tests/test_x.py": "" })
  const found = detectCommand(dir)
  assert.equal(found.command, path.join(dir, ".venv/bin/python") + " -m pytest -q")
  assert.equal(found.source, "venv")
})

test("uv.lock, pytest config, go, cargo and make", () => {
  assert.equal(detectCommand(repo({ "uv.lock": "", "tests/test_x.py": "" })).source, "uv.lock")
  assert.equal(detectCommand(repo({ "pytest.ini": "", "tests/test_x.py": "" })).source, "pytest-config")
  assert.equal(detectCommand(repo({ "go.mod": "" })).source, "go.mod")
  assert.equal(detectCommand(repo({ "Cargo.toml": "" })).source, "Cargo.toml")
  assert.equal(detectCommand(repo({ "Makefile": "test:\n\ttrue\n" })).source, "Makefile")
})

test("a requirements file beside tests/ is a suite", () => {
  const dir = repo({ "requirements-dev.txt": "pytest\n", "tests/test_x.py": "" })
  const found = detectCommand(dir)
  assert.equal(found.source, "requirements")
  assert.equal(
    found.command,
    "uv run --offline --with-requirements requirements-dev.txt python -m pytest -q",
  )
})

test("a requirements file alone is not enough without tests/", () => {
  assert.equal(detectCommand(repo({ "requirements-dev.txt": "pytest\n" })), null)
})

test("uv.lock wins over a requirements file, pytest config does not", () => {
  const both = repo({
    "uv.lock": "",
    "requirements-dev.txt": "pytest\n",
    "tests/test_x.py": "",
  })
  assert.equal(detectCommand(both).source, "uv.lock")
  const configured = repo({
    "requirements-dev.txt": "pytest\n",
    "pytest.ini": "",
    "tests/test_x.py": "",
  })
  assert.equal(detectCommand(configured).source, "requirements")
})

test("nothing matched means null", () => {
  assert.equal(detectCommand(repo({ "README.md": "hello" })), null)
})

test("uv.lock alone is not enough: a lockfile without tests is not a suite", () => {
  assert.equal(detectCommand(repo({ "uv.lock": "" })), null)
  assert.equal(detectCommand(repo({ "uv.lock": "", "tests/test_x.py": "" })).source, "uv.lock")
})
