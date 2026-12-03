import {
  MARKER,
  READ_TOOLS,
  WRITE_TOOLS,
  readRefusalFor,
  refusalFor,
  removalCandidates,
  removalRefusal,
  unreadableRemovalRefusal,
} from "./guard.js"

/**
 * Refuse a write outside the session's worktree, refuse a read of a protected
 * directory, and refuse a worktree removal while a live session is still inside
 * it.
 *
 * `execute.before` is the only hook that can refuse and a throw is the only
 * refusal: the message reaches the model verbatim, so it names the resolved
 * path, the worktree and the card. The policy lives in `guard.js`; this file is
 * the adapter, the session-directory cache and the session-list read.
 */
export default {
  id: "worktree-guard",
  async setup(ctx) {
    const directories = new Map()

    const sessionOf = async (sessionID) => {
      if (!sessionID) return undefined
      if (!directories.has(sessionID)) {
        const session = await ctx.session.get({ sessionID })
        const directory = session?.location?.directory
        // Cache only a real directory, so a session read before its location is
        // set is asked again rather than failing open for the whole session.
        if (directory) directories.set(sessionID, directory)
        return directory
      }
      return directories.get(sessionID)
    }

    // One page is not the answer: a long-running host has more sessions than a
    // single page carries, and the one inside the target may be on any page.
    const allSessions = async () => {
      const found = []
      let cursor
      do {
        const page = await ctx.session.list({
          limit: 100,
          ...(cursor ? { cursor } : {}),
        })
        const data = Array.isArray(page?.data) ? page.data : []
        found.push(...data)
        cursor = page?.cursor?.next
      } while (cursor)
      return found
    }

    await ctx.tool.hook("execute.before", async (event) => {
      if (removalCandidates(event.tool, event.input).length > 0) {
        let sessions
        try {
          sessions = await allSessions()
        } catch (error) {
          throw new Error(
            unreadableRemovalRefusal({
              tool: event.tool,
              input: event.input,
              reason: error instanceof Error ? error.message : String(error),
            }),
          )
        }
        let directory
        try {
          directory = await sessionOf(event.sessionID)
        } catch (error) {
          // The caller's own directory only resolves a relative target. An
          // absolute one is the tool's normal input, so let the policy decide.
          console.error(`${MARKER} could not read the session directory:`, error)
        }
        const removal = removalRefusal({
          tool: event.tool,
          input: event.input,
          sessions,
          sessionDirectory: directory,
        })
        if (removal) throw new Error(removal)
        return
      }
      const writes = WRITE_TOOLS.has(event.tool)
      if (!writes && !READ_TOOLS.has(event.tool)) return
      let directory
      try {
        directory = await sessionOf(event.sessionID)
      } catch (error) {
        // Fail open: a failed lookup must not stop every write in the session.
        console.error(`${MARKER} could not read the session directory; allowing the call:`, error)
        return
      }
      if (!directory) return
      if (!writes) {
        let read
        try {
          read = readRefusalFor({
            tool: event.tool,
            input: event.input,
            sessionDirectory: directory,
          })
        } catch (error) {
          console.error(`${MARKER} read check failed; allowing the call:`, error)
          return
        }
        if (read) throw new Error(read)
        return
      }
      const message = refusalFor({
        tool: event.tool,
        input: event.input,
        sessionDirectory: directory,
      })
      if (message) throw new Error(message)
    })
    // A session moved into its worktree changes the directory the guard trusts.
    // The cache is invalidated on the event `session.move` emits, as `verify` does.
    const controller = new AbortController()
    if (typeof ctx.event?.subscribe === "function") {
      void (async () => {
        try {
          for await (const event of ctx.event.subscribe({
            types: ["session.moved"],
            signal: controller.signal,
          })) {
            directories.delete(event.data?.sessionID)
          }
        } catch (error) {
          if (!controller.signal.aborted) {
            console.error(`${MARKER} event stream failed:`, error)
          }
        }
      })()
    }

    return () => controller.abort()
  },
}
