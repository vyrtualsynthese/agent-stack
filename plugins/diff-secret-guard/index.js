import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { LANES, MARKER, promptRefusalFor, refusalFor } from "./guard.js"

const READ_TOOLS = new Set(["read", "grep"])
const MAX_BYTES = 16 * 1024 * 1024

/** The path a `read` or `grep` call names, in the harness's spelling. */
function targetOf(input) {
  for (const key of ["path", "filePath", "file_path"]) {
    if (typeof input?.[key] === "string") return input[key]
  }
  return null
}

/** `~` and `$HOME` expand the way the permission rules expand them. */
function expandHome(file) {
  if (file === "~" || file === "$HOME") return os.homedir()
  if (file.startsWith("~/")) return path.join(os.homedir(), file.slice(2))
  if (file.startsWith("$HOME/")) return path.join(os.homedir(), file.slice(6))
  return file
}

/** The directory the session's tool calls resolve relative paths against. */
async function sessionDirectory(ctx, sessionID) {
  if (!sessionID) return null
  try {
    const session = await ctx.session.get({ sessionID })
    return session?.location?.directory ?? null
  } catch {
    return null
  }
}

/** The file's text, or null for a directory, a binary or anything unreadable. */
function contentOf(file) {
  try {
    const stat = fs.statSync(file)
    if (!stat.isFile() || stat.size > MAX_BYTES) return null
    const text = fs.readFileSync(file, "utf8")
    // A NUL byte means binary; the scan is over lines of text.
    return text.includes("\u0000") ? null : text
  } catch {
    return null
  }
}

/**
 * Refuse a credential-shaped line in a diff that a review lane is about to
 * read, or in a diff pasted into a dispatch prompt for one.
 *
 * `execute.before` is the only hook that can refuse; a throw is the only
 * refusal, and the message reaches the model verbatim. Hooks fire in child
 * sessions too, where `event.agent` names the lane, so a reviewer's own read is
 * covered without the session doing anything. The plugin fails open on its own
 * faults: a guard that refuses when it could not read a file stops every
 * review, and the leak it prevents is rarer than that outage.
 */
export default {
  id: "diff-secret-guard",
  async setup(ctx) {
    /** The refusal for one event, or null. Never throws its own faults. */
    const decide = async (event) => {
      if (event.tool === "subagent") {
        if (!LANES.has(event.input?.agent)) return null
        const prompt = event.input?.prompt
        if (typeof prompt !== "string") return null
        return promptRefusalFor(prompt, "the dispatch prompt")
      }
      if (!READ_TOOLS.has(event.tool)) return null
      if (!LANES.has(event.agent)) return null
      const file = targetOf(event.input)
      if (!file) return null
      // The tool resolves a relative path against the session's directory, not
      // the server's working directory; the guard has to look where the tool
      // will look, or it stats nothing and passes a leak it never saw.
      const base = path.isAbsolute(file)
        ? ""
        : ((await sessionDirectory(ctx, event.sessionID)) ?? process.cwd())
      const resolved = path.resolve(base, expandHome(file))
      const content = contentOf(resolved)
      if (content === null) return null
      return refusalFor(content, resolved)
    }

    await ctx.tool.hook("execute.before", async (event) => {
      let refusal
      try {
        refusal = await decide(event)
      } catch (error) {
        console.error(`${MARKER} hook failed:`, error)
        return
      }
      if (refusal) throw new Error(refusal)
    })
  },
}
