import { spawn } from "node:child_process"

export function tail(text, maxBytes = 4096, maxLines = 60) {
  let value = String(text ?? "")
  const bytes = Buffer.from(value)
  if (bytes.length > maxBytes) {
    const start = bytes.length - maxBytes
    value = bytes.subarray(start).toString("utf8")
    if (start > 0 && bytes[start - 1] !== 10) {
      const newline = value.indexOf("\n")
      if (newline !== -1) value = value.slice(newline + 1)
    }
  }
  const lines = value.split("\n")
  if (lines.length > maxLines) value = lines.slice(-maxLines).join("\n")
  return value
}

export function runSuite({ command, cwd, timeoutMs }, spawnImpl = spawn) {
  const started = Date.now()
  return new Promise((resolve) => {
    let child
    try {
      child = spawnImpl(command, {
        cwd,
        shell: "/bin/sh",
        detached: true,
      })
    } catch (error) {
      resolve({
        ok: false,
        exitCode: null,
        timedOut: false,
        output: String(error?.message ?? error),
        durationMs: Date.now() - started,
      })
      return
    }

    const chunks = []
    let spawnError = null
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      try {
        process.kill(-child.pid, "SIGKILL")
      } catch {
        child.kill("SIGKILL")
      }
    }, timeoutMs)
    timer.unref?.()

    child.stdout?.on("data", (chunk) => chunks.push(chunk))
    child.stderr?.on("data", (chunk) => chunks.push(chunk))
    child.on("error", (error) => {
      spawnError = error
    })
    child.on("close", (code, signal) => {
      clearTimeout(timer)
      if (signal === "SIGKILL") timedOut = true
      const output = tail(Buffer.concat(chunks).toString("utf8"))
      resolve({
        ok: code === 0 && !timedOut && !spawnError,
        exitCode: code,
        timedOut,
        output: output || (spawnError ? String(spawnError.message) : ""),
        durationMs: Date.now() - started,
      })
    })
  })
}
