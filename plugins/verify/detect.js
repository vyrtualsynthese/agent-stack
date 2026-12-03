import fs from "node:fs"
import path from "node:path"

const DEFAULT_TIMEOUT_MS = 300_000

const found = (command, dir, source, timeoutMs = DEFAULT_TIMEOUT_MS) => ({
  command,
  cwd: dir,
  timeoutMs,
  source,
})

const has = (dir, name) => fs.existsSync(path.join(dir, name))
const isDir = (dir, name) => {
  try {
    return fs.statSync(path.join(dir, name)).isDirectory()
  } catch {
    return false
  }
}

function readJson(dir, name) {
  try {
    return JSON.parse(fs.readFileSync(path.join(dir, name), "utf8"))
  } catch {
    return null
  }
}

function explicit(dir) {
  const settings = readJson(dir, ".opencode/verify.json")
  if (!settings || typeof settings.command !== "string" || !settings.command.trim()) return null
  const seconds = Number(settings.timeout_seconds)
  const timeoutMs = Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : DEFAULT_TIMEOUT_MS
  return found(settings.command.trim(), dir, "verify-json", timeoutMs)
}

function packageJson(dir) {
  const packageInfo = readJson(dir, "package.json")
  const script = packageInfo?.scripts?.test
  if (typeof script !== "string" || !script.trim()) return null
  if (/no test specified/i.test(script)) return null
  return found("npm test", dir, "package.json")
}

export function detectCommand(dir) {
  if (!dir || !isDir(dir, ".")) return null

  return (
    explicit(dir) ??
    packageJson(dir) ??
    (has(dir, ".venv/bin/python") && isDir(dir, "tests")
      ? found(`${path.join(dir, ".venv/bin/python")} -m pytest -q`, dir, "venv")
      : null) ??
    (has(dir, "uv.lock") && isDir(dir, "tests") ? found("uv run pytest -q", dir, "uv.lock") : null) ??
    (has(dir, "requirements-dev.txt") && isDir(dir, "tests")
      // `python -m pytest`, not `pytest`: the bare console script leaves the
      // repository root off sys.path, so `import setup_lib` fails and every test
      // file errors at collection. Measured on this repository, 2026-11-30.
      ? found(
          "uv run --offline --with-requirements requirements-dev.txt python -m pytest -q",
          dir,
          "requirements",
        )
      : null) ??
    (isDir(dir, "tests") && pytestConfigured(dir)
      ? found("python3 -m pytest -q", dir, "pytest-config")
      : null) ??
    (has(dir, "go.mod") ? found("go test ./...", dir, "go.mod") : null) ??
    (has(dir, "Cargo.toml") ? found("cargo test", dir, "Cargo.toml") : null) ??
    (makefileTest(dir) ? found("make test", dir, "Makefile") : null)
  )
}

function pytestConfigured(dir) {
  if (has(dir, "pytest.ini") || has(dir, "tox.ini")) return true
  const pyproject = path.join(dir, "pyproject.toml")
  if (!fs.existsSync(pyproject)) return false
  try {
    return fs.readFileSync(pyproject, "utf8").includes("[tool.pytest")
  } catch {
    return false
  }
}

function makefileTest(dir) {
  const makefile = path.join(dir, "Makefile")
  if (!fs.existsSync(makefile)) return false
  try {
    return /^test:/m.test(fs.readFileSync(makefile, "utf8"))
  } catch {
    return false
  }
}
