const MAX_INJECTIONS = 2

export function createState() {
  const generations = new Map()
  const cleared = new Map()
  // The generations each session raised, so a turn end only answers for an edit
  // it made. Keyed by directory, then session.
  const editors = new Map()
  const injections = new Map()
  const runs = new Map()
  // The generation a `shell` call saw when it started, keyed by session and
  // command. A run may only clear what it saw at that moment.
  const shells = new Map()
  // What the harness answered about a repository-supplied command, keyed by
  // directory, session and the exact command text. A repository edits that string
  // and a turn runs under one session, so both are part of the identity.
  const verdicts = new Map()
  // The refusal episodes already announced, keyed by directory, session and
  // command. A refusal clears the marks of every session at or below the turn's,
  // so the notice goes to all of them in that turn, and this keeps it to once per
  // editor and command.
  const announced = new Set()

  const generationOf = (dir) => generations.get(dir) ?? 0
  const shellKey = (sessionID, command) => `${sessionID}\u0000${command}`
  const verdictKey = (dir, sessionID, command) => `${dir}\u0000${sessionID}\u0000${command}`
  const clearThrough = (dir, generation) => {
    if (generation > generationOf(dir)) return
    if (generation > (cleared.get(dir) ?? 0)) cleared.set(dir, generation)
    const seen = editors.get(dir)
    if (!seen) return
    for (const [sessionID, marks] of seen) {
      for (const at of marks) if (at <= generation) marks.delete(at)
      if (marks.size === 0) seen.delete(sessionID)
    }
    if (seen.size === 0) editors.delete(dir)
  }

  return {
    markDirty(dir, sessionID) {
      const at = generationOf(dir) + 1
      generations.set(dir, at)
      if (sessionID) {
        const seen = editors.get(dir) ?? new Map()
        // Every mark is kept, not just the latest: each turn end answers for the
        // run its own mark raised, even when the session has edited again since.
        const marks = seen.get(sessionID) ?? new Set()
        marks.add(at)
        seen.set(sessionID, marks)
        editors.set(dir, seen)
      }
    },
    markCleanThrough(dir, generation) {
      clearThrough(dir, generation)
    },
    generation: generationOf,
    isDirty(dir) {
      return generationOf(dir) > (cleared.get(dir) ?? 0)
    },
    // The last mark this session made that no run has cleared, or 0 when it has
    // none. A turn end with no pending edit joins nothing and reports nothing.
    pendingGeneration(dir, sessionID) {
      const marks = editors.get(dir)?.get(sessionID)
      if (!marks) return 0
      const clearedAt = cleared.get(dir) ?? 0
      let at = 0
      for (const mark of marks) if (mark > clearedAt && mark > at) at = mark
      return at
    },
    // Every session whose pending mark a run that started at `generation` saw.
    // The run verified the tree they edited, so each is told of a failure.
    pendingEditorsThrough(dir, generation) {
      const seen = editors.get(dir)
      if (!seen) return []
      const clearedAt = cleared.get(dir) ?? 0
      return [...seen]
        .filter(([, marks]) => [...marks].some((at) => at > clearedAt && at <= generation))
        .map(([sessionID]) => sessionID)
    },
    noteShellStart(dir, sessionID, command) {
      if (!dir || !sessionID || typeof command !== "string") return
      const key = shellKey(sessionID, command)
      const queue = shells.get(key) ?? []
      queue.push({ dir, generation: generationOf(dir) })
      shells.set(key, queue)
    },
    noteAgentRun(dir, sessionID, command, expected) {
      if (typeof command !== "string") return false
      const key = shellKey(sessionID, command)
      const queue = shells.get(key)
      const start = queue?.shift()
      if (queue && queue.length === 0) shells.delete(key)
      // No expectation means the call did not complete: the snapshot is dropped
      // so a cancelled shell cannot shadow a later run of the same command.
      if (typeof expected !== "string" || !expected.trim()) return false
      if (command.trim() !== expected.trim()) return false
      // Clear through the generation at the shell's start, never the one at its
      // end: an edit that landed while the suite ran belongs to its session.
      clearThrough(dir, start?.dir === dir ? start.generation : 0)
      return true
    },
    canInject(sessionID) {
      return (injections.get(sessionID) ?? 0) < MAX_INJECTIONS
    },
    noteInject(sessionID) {
      injections.set(sessionID, (injections.get(sessionID) ?? 0) + 1)
    },
    resetInject(sessionID) {
      injections.delete(sessionID)
    },
    withRun(dir, fn) {
      if (runs.has(dir)) return runs.get(dir)
      // A joiner must know what the run covered: it only verifies edits up to
      // the generation the run started on.
      const covered = generationOf(dir)
      const promise = Promise.resolve()
        .then(fn)
        .then((result) => ({ result, covered }))
        .finally(() => runs.delete(dir))
      runs.set(dir, promise)
      return promise
    },
    // The harness's last answer about this exact command in this session and
    // directory: "approved", "refused", or absent for one never asked.
    commandVerdict(dir, sessionID, command) {
      if (!dir || !sessionID || typeof command !== "string") return undefined
      return verdicts.get(verdictKey(dir, sessionID, command))
    },
    // Record the harness's answer for this exact command in this session and
    // directory, so an approval is not re-asked at every turn end.
    noteCommandVerdict(dir, sessionID, command, verdict) {
      if (!dir || !sessionID || typeof command !== "string") return
      verdicts.set(verdictKey(dir, sessionID, command), verdict)
      // An approval ends that session's refusal episode: a later refusal is news.
      if (verdict === "approved") announced.delete(verdictKey(dir, sessionID, command))
    },
    // True when this refusal still has to be announced for this editor. One
    // refusal clears the marks of several sessions at once, so each of them is
    // told in that turn, and none is told again at every turn end. The check is
    // pure: the announcement is claimed only once the prompt has gone out.
    refusalAnnounced(dir, sessionID, command) {
      if (!dir || !sessionID || typeof command !== "string") return true
      return announced.has(verdictKey(dir, sessionID, command))
    },
    noteRefusalAnnounced(dir, sessionID, command) {
      if (!dir || !sessionID || typeof command !== "string") return
      announced.add(verdictKey(dir, sessionID, command))
    },
    // A session that moved to another checkout keeps nothing about the one it
    // left: not an approval given against that tree, not a mark it can no longer
    // fix, and not an injection budget it spent in the other directory.
    forgetSession(sessionID) {
      if (!sessionID) return
      for (const store of [verdicts, announced]) {
        for (const key of [...store.keys()]) {
          if (key.split("\u0000")[1] === sessionID) store.delete(key)
        }
      }
      for (const [dir, seen] of [...editors]) {
        seen.delete(sessionID)
        if (seen.size === 0) editors.delete(dir)
      }
      injections.delete(sessionID)
    },
    // A sentence from the operator is a new intent: a refusal given before it does
    // not stand forever, so the next turn end asks again. An approval is kept,
    // because a "yes" was answered once for this exact string. The refusal episode
    // spans every editor it was announced to, so their announcements go too.
    forgetRefusal(sessionID) {
      if (!sessionID) return
      for (const [key, verdict] of [...verdicts]) {
        if (verdict !== "refused" || key.split("\u0000")[1] !== sessionID) continue
        verdicts.delete(key)
        const [dir, , command] = key.split("\u0000")
        for (const other of [...announced]) {
          const [otherDir, , otherCommand] = other.split("\u0000")
          if (otherDir === dir && otherCommand === command) announced.delete(other)
        }
      }
    },
  }
}

export function createDirectoryCache() {
  const sessions = new Map()
  return {
    async sessionOf(sessionID, fetch, { fresh = false } = {}) {
      if (!fresh && sessions.has(sessionID)) return sessions.get(sessionID)
      const session = await fetch(sessionID)
      sessions.set(sessionID, session)
      return session
    },
    invalidate(sessionID) {
      if (sessionID) sessions.delete(sessionID)
      else sessions.clear()
    },
  }
}
