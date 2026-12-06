import fs from "node:fs"
import os from "node:os"
import path from "node:path"

// The tools that write a file. `patch` and `apply_patch` are included because a
// harness may ship them under either name; the card was written about `edit` and
// `write`, which is where the accident (#1100) happened.
export const WRITE_TOOLS = new Set(["edit", "write", "patch", "apply_patch", "multiedit"])

// The tools that read a file or a directory by path. `grep` and `glob` search a
// directory and quote what they match in it, and `list` names the entries; all
// four are a read of the target as far as the protected directories are
// concerned. `grep`'s pattern is not a path and is never read here. This build
// exposes the first three (measured 2026-12-03); `list` costs one member and
// covers a build that ships a directory-listing tool.
export const READ_TOOLS = new Set(["read", "grep", "glob", "list"])

// The tools that read a whole tree under the directory they are given. A search
// rooted at a parent of a protected directory reads it too, so the ancestor
// direction is checked for these and not for `read`. Card #1284 review: `grep`
// with path `/home/u` returned matching lines from inside `~/.ssh`.
export const SEARCH_TOOLS = new Set(["grep", "glob", "list"])

// The directories whose contents no agent reads: the operator's identities and
// the admin cluster credential. Card #1284.
export const PROTECTED_DIRS = [
  path.join(os.homedir(), ".ssh"),
  path.join(os.homedir(), ".kube"),
]

export const MARKER = "[worktree-guard]"

// The shipped `plan` agent's one write. It is not a project tree, and it is the
// directory the plan prompt names, so a session must not lose it to this guard.
const PLAN_DIR = path.join(os.homedir(), ".opencode", "plan")

const TMP_DIRS = [...new Set(["/tmp", os.tmpdir()])]

/**
 * `edit:*` rules expand `~` and `$HOME`; the tool input may carry either form.
 * Resolve it here so `~/projets/config/x` cannot hide behind a literal `~`.
 */
function expandHome(file, home = os.homedir()) {
  if (file === "~" || file === "$HOME") return home
  if (file.startsWith("~/")) return path.join(home, file.slice(2))
  if (file.startsWith("$HOME/")) return path.join(home, file.slice(6))
  return file
}

/**
 * A lexical containment test: no `realpath`, on purpose. The shared asset
 * folders (`out/validated`, `models`, `.venv`, …) are symlinks from the worktree
 * into the canonical checkout, and writing a render through one is ordinary
 * work. Comparing the resolved real path would refuse it. `..` is still caught,
 * because `path.resolve` collapses it before this test.
 */
function inside(directory, target) {
  const relative = path.relative(directory, target)
  return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative))
}

/** The files a patch names, from the three formats a patch tool has used. */
function patchTargets(text) {
  if (typeof text !== "string") return []
  const targets = []
  for (const line of text.split("\n")) {
    const star = /^\*\*\* (?:Add|Update|Delete) File: (.+)$/.exec(line)
    if (star) {
      targets.push(star[1].trim())
      continue
    }
    const move = /^\*\*\* Move to: (.+)$/.exec(line)
    if (move) {
      targets.push(move[1].trim())
      continue
    }
    const renamed = /^rename to (.+)$/.exec(line)
    if (renamed) {
      targets.push(renamed[1].trim())
      continue
    }
    const removed = /^--- (?:a\/)?(.+)$/.exec(line)
    if (removed && removed[1].trim() !== "/dev/null") {
      targets.push(removed[1].trim())
      continue
    }
    const added = /^\+\+\+ (?:b\/)?(.+)$/.exec(line)
    if (added && added[1].trim() !== "/dev/null") {
      targets.push(added[1].trim())
      continue
    }
    const indexed = /^Index: (.+)$/.exec(line)
    if (indexed) targets.push(indexed[1].trim())
  }
  return targets
}

/** Every path a write tool's input names, in the input's own spelling. */
export function writeTargets(input = {}) {
  const targets = []
  const collect = (object) => {
    if (!object || typeof object !== "object") return
    for (const key of ["path", "filePath", "file_path", "file"]) {
      if (typeof object[key] === "string") targets.push(object[key])
    }
  }
  collect(input)
  if (Array.isArray(input.edits)) for (const edit of input.edits) collect(edit)
  for (const key of ["patchText", "patch", "diff"]) {
    targets.push(...patchTargets(input[key]))
  }
  return targets.filter((target) => target && target !== "/dev/null")
}

function permitted(target, sessionDirectory, tmpDirs, planDirectory) {
  if (inside(sessionDirectory, target)) return true
  if (tmpDirs.some((directory) => inside(directory, target))) return true
  return inside(planDirectory, target)
}

/**
 * The refusal for one tool call, or null when it may run.
 *
 * The policy is a pure function so the hook stays a thin adapter: the cases are
 * unit-tested without a session or an event bus. A missing session directory
 * allows the call — a guard that refuses when it could not read its own inputs
 * stops every write, and the accident it prevents is rarer than that outage.
 */
export function refusalFor({
  tool,
  input,
  sessionDirectory,
  tmpDirs = TMP_DIRS,
  planDirectory = PLAN_DIR,
}) {
  if (!WRITE_TOOLS.has(tool)) return null
  if (!sessionDirectory) return null
  for (const raw of writeTargets(input)) {
    const target = path.resolve(sessionDirectory, expandHome(raw))
    if (permitted(target, sessionDirectory, tmpDirs, planDirectory)) continue
    return [
      `${MARKER} Refused: ${raw} resolves to ${target}, outside this session's worktree.`,
      `The worktree is ${sessionDirectory}. A session writes only inside it, under /tmp,`,
      `or under ${planDirectory} (the shipped plan agent's directory).`,
      "The canonical checkout is the operator's review tree, so a change landed there has no",
      "branch and no review. Write it in the worktree and open a pull request. Card #1113.",
    ].join("\n")
  }
  return null
}

/** Every path a read tool names, in the input's own spelling. */
export function readTargets(input = {}) {
  const targets = []
  for (const key of ["path", "filePath", "file_path", "file", "directory"]) {
    if (typeof input[key] === "string") targets.push(input[key])
  }
  return targets.filter((target) => target && target !== "/dev/null")
}

/**
 * Every location a tool names, as `{ value, glob }`.
 *
 * `read` names one path, so `readTargets` is enough. The search tools name more
 * than one: a `glob` call takes an optional `path` *and* a pattern, and the
 * pattern is itself a path expression (`/home/u/.ssh/**`, `../.kube/*`).
 * Review of #1284 found that judging only `path` left `glob` able to name the
 * protected directory in the pattern with no `path` at all.
 *
 * `grep`'s `pattern` is deliberately not here: it is a regular expression, not a
 * location. Judging it made a search for the text `~/.ssh` resolve to the key
 * directory and be refused. A `glob` pattern is different — it names paths.
 *
 * A relative glob pattern is joined to the root it searches, which is the same
 * rule the tool applies when it walks. The caller anchors that root.
 */
export function searchTargets(tool, input = {}) {
  const targets = readTargets(input).map((value) => ({ value, glob: false }))
  if (tool !== "glob") return targets
  for (const key of ["pattern", "glob"]) {
    const value = input[key]
    if (typeof value !== "string" || !value) continue
    targets.push({ value, glob: true })
  }
  return targets
}

/**
 * Whether a glob pattern segment matches one literal path segment.
 *
 * Only the protected directory's own segment names are ever tested, so this is
 * a segment-level glob rather than a full path engine. `*` matches any run, `?`
 * one character, `[abc]` and `[!abc]` a class, and `**` matches anything.
 */
function segmentMatches(pattern, name) {
  if (pattern === "**") return true
  const re = pattern
    .replace(/[.+^${}()|\\]/g, "\\$&")
    .replace(/\*/g, ".*")
    .replace(/\?/g, ".")
    .replace(/\[!/g, "[^")
  return new RegExp(`^${re}$`).test(name)
}

/**
 * Whether a resolved glob could name the directory itself or an ancestor of it.
 *
 * Review of #1284: a pattern is judged with path semantics, so `/home/u/.s?/id`
 * passed a lexical `inside` test while the glob returned a key from `~/.ssh`.
 * This compares segment by segment, where a wildcard segment matches a name.
 */
function globPrefixMatch(pattern, prefix) {
  if (pattern.length === 0) return true
  const [head, ...rest] = pattern
  if (head === "**") {
    for (let i = 0; i <= prefix.length; i++) {
      if (globPrefixMatch(rest, prefix.slice(i))) return true
    }
    return false
  }
  if (prefix.length === 0) return false
  return segmentMatches(head, prefix[0]) && globPrefixMatch(rest, prefix.slice(1))
}

/** Whether a resolved glob could name a path strictly inside the directory. */
function globBeyondMatch(pattern, prefix) {
  if (pattern.length === 0) return false
  const [head, ...rest] = pattern
  if (head === "**") return true
  if (prefix.length === 0) return true
  return segmentMatches(head, prefix[0]) && globBeyondMatch(rest, prefix.slice(1))
}

/** Whether a glob pattern and a directory overlap: either one names the other. */
function globIntersects(pattern, directory) {
  const segments = pattern.split("/").filter(Boolean)
  const boundary = directory.split("/").filter(Boolean)
  return globPrefixMatch(segments, boundary) || globBeyondMatch(segments, boundary)
}

/**
 * Whether one resolved path reaches a protected directory: either the path is
 * inside it, or — for a tool that searches a tree — it contains it.
 *
 * The ancestor direction is checked apart because it is only a leak for a tool
 * that walks. A `read` of `/home/u` is a directory error, not a read of the key,
 * and it is allowed; a `grep` of `/home/u` returned matching lines from `~/.ssh`
 * (measured 2026-12-03), and that is refused.
 */
function reaches(directory, resolved) {
  return inside(directory, resolved) || inside(resolved, directory)
}

/**
 * A path with every symlink and `..` resolved *physically*.
 *
 * `realpath` is injected so the policy stays a plain function under test. The
 * order matters: `..` must not be collapsed before the symlinks are, because the
 * kernel resolves `..` against the symlink's target, not the link's directory.
 * Review of #1284 found that `link/../.ssh/id` with `link -> ~/.ssh` was judged
 * as `worktree/.ssh/id` (allowed) while the kernel opened the key. So the caller
 * hands this a path that still carries its `..` segments, and only the existing
 * prefix is resolved here; the unresolved tail is joined afterwards, where a
 * lexical collapse is safe because the prefix is already canonical.
 *
 * A name that does not exist yet is split at its nearest existing ancestor: the
 * ancestor is resolved and the tail re-joined. A target nothing resolves (a
 * permission error on a parent) comes back as written, which is the conservative
 * direction here because a literal `.ssh` path is refused on its spelling alone.
 */
function canonical(target, realpath) {
  let head = target
  const tail = []
  while (true) {
    try {
      const resolved = realpath(head)
      return path.resolve(resolved, ...tail)
    } catch {
      const parent = path.dirname(head)
      if (parent === head) return path.resolve(target)
      tail.unshift(path.basename(head))
      head = parent
    }
  }
}

/**
 * `realpath` as the resolver to inject, defaulting to the OS one.
 *
 * `fs.realpathSync` is *not* it: it resolves `..` lexically before asking the
 * filesystem (measured on Node 26.13.1), so `link/../x` with `link -> ~/.ssh`
 * lands on an innocent path while the kernel opens the key.
 * `realpathSync.native` is a `realpath(3)` call and gets it right. The plain
 * form is the fallback for a platform without `native`.
 */
export const realpathNative = fs.realpathSync.native ?? fs.realpathSync

/**
 * The refusal for one read, or null when it may run.
 *
 * Card #1284: the `read` tool honours a `policies` read rule on this build, but
 * the built-in `grep` and `glob` do not (upstream #64059, #64623) and neither
 * does any tool reached through a symlink (upstream #58638: `FileAccess.resolve`
 * never calls `realpath`). So the one reader that never touches a shell is
 * guarded here, where the path is resolved before it is judged.
 *
 * The spelling is resolved against the session's directory, then through every
 * symlink, so `~/…`, an absolute path and a link inside the worktree get the same
 * answer. The protected directories are resolved the same way, so a `~/.ssh`
 * that is itself a symlink still matches what a read of it resolves to.
 *
 * A session with no directory is allowed: a guard that refuses when it could not
 * read its own inputs stops every read, and the accident is rarer.
 */
export function readRefusalFor({
  tool,
  input = {},
  sessionDirectory,
  protectedDirs = PROTECTED_DIRS,
  homeDirectory = os.homedir(),
  realpath = realpathNative,
}) {
  if (!READ_TOOLS.has(tool)) return null
  if (!sessionDirectory) return null
  const searching = SEARCH_TOOLS.has(tool)
  for (const { value: raw, glob } of searchTargets(tool, input)) {
    const expanded = expandHome(raw, homeDirectory)
    // A relative glob pattern is joined to the root it searches, as the tool
    // does when it walks. A plain path is anchored to the session directory.
    const root =
      glob && !path.isAbsolute(expanded) && typeof input.path === "string"
        ? input.path
        : sessionDirectory
    const base = glob && !path.isAbsolute(expanded) ? `${root}/${expanded}` : expanded
    // Anchored with a string join rather than `path.resolve`, so a `..` survives
    // to `realpath` and is collapsed against the symlink's target by the kernel's
    // own rule. `path.resolve` would fold it lexically here, which is the hole
    // review of #1284 found.
    const target = path.isAbsolute(base) ? base : `${sessionDirectory}/${base}`
    const resolved = canonical(target, realpath)
    // Both the literal spelling and the resolved one. On this machine `~/.ssh`
    // and `~/.kube` are real directories, so the two agree; a build where one is
    // itself a directory symlink would otherwise judge only the real target and
    // let the home spelling through. The resolved check is the security-relevant
    // one: a member that symlinks out of the directory, such as `~/.ssh/config`
    // here, is judged by where it points and stays readable, which is what
    // `tests/test_ssh_policy.py` pins for the repository copy of that file.
    const guarded = protectedDirs.find((directory) => {
      const boundary = canonical(directory, realpath)
      // A glob pattern is compared as a pattern: review of #1284 found
      // `/home/u/.s?/id` passed a lexical test and returned a key.
      if (glob) return globIntersects(resolved, boundary) || globIntersects(resolved, directory)
      const reach = searching ? reaches : inside
      return reach(boundary, resolved) || reach(directory, resolved)
    })
    if (!guarded) continue
    const boundary = canonical(guarded, realpath)
    // Name the boundary the call actually matched: when the protected directory
    // is itself a link, the literal spelling and the resolved one differ, and a
    // message that looks wrong invites the retry the refusal exists to stop.
    const where = boundary === guarded ? guarded : `${boundary} (${guarded})`
    return [
      `${MARKER} Refused: ${raw} resolves to ${resolved}, inside ${where}.`,
      "That directory holds the operator's private keys or the admin cluster credential, and an",
      "agent never reads it. The file-level rules do not cover this path on every tool — `grep`,",
      "`glob` and any symlink reach it without a prompt — so the guard resolves the path and refuses",
      "it here. Set KUBECONFIG=~/.kube/mcp-readonly.yaml (a read-only kubeconfig) for cluster work,",
      "and ask the operator for anything else. Card #1284.",
    ].join("\n")
  }
  return null
}

// The tools that take a worktree away. The harness registers the tool as
// `worktree_remove`; the prefixed spellings cover a build that exposes it
// through Code Mode under that name, and an extra member here costs nothing.
export const REMOVAL_TOOLS = new Set([
  "worktree_remove",
  "opencode_worktree_remove",
  "opencode.worktree_remove",
  "worktree.remove",
])

// The same window a claim's freshness check uses (#1178): a session stamps its
// record on every write, so a killed process stops moving while a live one is at
// most one write behind. A record older than this is not live on freshness
// alone; `liveInside` then asks whether it may still be in a turn (#1237).
// 120 minutes is measured (#1186, 2026-12-02): the longest silent wait of a live
// session while it was working was 72.7 minutes, a parent whose background
// subagent was still running. The board's session check carries the same number
// and a test pins the pair.
export const LIVE_WINDOW_MS = 120 * 60 * 1000

/** The directory a removal tool would delete, in the input's own spelling. */
export function removalTarget(input = {}) {
  for (const key of ["directory", "path", "worktree"]) {
    if (typeof input[key] === "string" && input[key].length) return input[key]
  }
  return null
}

/** Shell words with their quotes removed: enough to find a path in a command. */
function shellWords(text) {
  const words = []
  let current = ""
  let quote = null
  for (const char of text) {
    if (quote) {
      if (char === quote) quote = null
      else current += char
      continue
    }
    if (char === "'" || char === '"') {
      quote = char
      continue
    }
    if (/\s/.test(char)) {
      if (current) {
        words.push(current)
        current = ""
      }
      continue
    }
    current += char
  }
  if (current) words.push(current)
  return words
}

/** A shell word as a directory to check: a trailing slash still means the directory. */
function removalPath(word) {
  if (word.endsWith("/")) return word.replace(/\/+$/, "") || "/"
  return word
}

// A glob expands within one path component, so the literal path before its
// first wildcard bounds everything it can match. A variable, a command
// substitution or a brace expansion can carry `/` and `..`, so no prefix
// bounds those and the target cannot be read at all.
const SHELL_GLOB = /[*?\[]/
const SHELL_UNBOUNDED = /[$`{}]/

/**
 * One shell removal word as a candidate: `target` is the directory to check,
 * or `unresolved` when the shell could make it name any directory. A glob is
 * reduced to the directory that contains it (`/w/proj-*` -> `/w`), which is a
 * superset of what it matches and so never narrows the live-session check.
 */
function shellRemovalCandidate(word, verb) {
  const expanded = expandHome(word)
  if (SHELL_UNBOUNDED.test(expanded)) return { raw: word, verb, unresolved: true }
  const wildcard = expanded.search(SHELL_GLOB)
  if (wildcard !== -1) {
    const slash = expanded.lastIndexOf("/", wildcard)
    if (slash === -1) return { raw: word, verb, unresolved: true }
    return { raw: word, verb, target: removalPath(expanded.slice(0, slash + 1)) }
  }
  // `expandHome` resolves `~` and `$HOME`; a bare `~user` is still a shell
  // expansion this parser cannot place.
  if (expanded.startsWith("~")) return { raw: word, verb, unresolved: true }
  return { raw: word, verb, target: removalPath(expanded) }
}

/**
 * The directories a shell command would remove, best effort.
 *
 * The harness's `worktree_remove` tool is the reliable door, but the #1190
 * cleanup removed a worktree and its branch from a shell command, so the same
 * question is asked of `git worktree remove` and `rm`. A command is split on
 * `&&`, `||`, `;` and newlines, then the path argument after the verb is read.
 *
 * A target the shell would expand into something this parser cannot place — a
 * variable, a command substitution, a brace expansion, a glob with no literal
 * directory before it, or a removal it can see with no operand (fed by a pipe
 * or `xargs`) — is returned as `unresolved` rather than guessed at. It reads
 * the command's own words, so a removal nested in `sh -c '…'` is not parsed.
 * #1238: the loop that read `git worktree remove "$p"` was allowed because `$p`
 * resolved to a path under the caller's directory and matched no session; the
 * guard had read no target.
 */
export function shellRemovalCandidates(command) {
  if (typeof command !== "string" || !command) return []
  const candidates = []
  for (const segment of command.split(/(?:&&|\|\||;|\n)+/)) {
    const words = shellWords(segment)
    // `git help ...` prints the manual and removes nothing.
    if (words[0] === "git" && words[1] === "help") continue
    const worktree = words.findIndex(
      (word, index) => word === "worktree" && words[index + 1] === "remove",
    )
    if (worktree !== -1) {
      const args = words.slice(worktree + 2)
      // Any help flag means git prints usage; a path after it is not removed.
      if (args.some((word) => word === "-h" || word === "--help")) continue
      const rest = args.filter((word) => !word.startsWith("-"))
      // No operand means a pipe or `xargs` supplies it, and there is nothing to read.
      if (rest.length) candidates.push(shellRemovalCandidate(rest[0], "worktree"))
      else
        candidates.push({
          raw: "git worktree remove",
          verb: "worktree",
          unresolved: true,
          unnamed: true,
        })
      continue
    }
    const remove = words.findIndex((word) => word === "rm" || word.endsWith("/rm"))
    if (remove !== -1) {
      const operands = words
        .slice(remove + 1)
        .filter((word) => !word.startsWith("-") && !/[<>|&]/.test(word))
      if (!operands.length && words.includes("xargs")) {
        candidates.push({ raw: "xargs rm", verb: "rm", unresolved: true, unnamed: true })
        continue
      }
      for (const word of operands) candidates.push(shellRemovalCandidate(word, "rm"))
    }
  }
  return candidates
}

/** The directories a tool call would remove, in the input's own spelling. */
export function removalCandidates(tool, input = {}) {
  if (REMOVAL_TOOLS.has(tool)) {
    const target = removalTarget(input)
    return target ? [{ raw: target, target, verb: "worktree" }] : []
  }
  if (tool === "shell") return shellRemovalCandidates(input.command)
  return []
}

const EPOCH_2000_MS = 946684800000
const isStamp = (ms) => Number.isFinite(ms) && ms >= EPOCH_2000_MS

/**
 * A turn starts by stamping `time.busy` and ends by stamping `time.idle`. Both
 * are optional: a missing `busy` means no turn ever started, and a missing
 * `idle` means the last turn has not ended. A stamp that cannot be placed in
 * time is unknown. This answers "the record may still be in a turn", never
 * "the process is alive": a killed process leaves the same pair behind.
 */
function turnMayBeInFlight(time) {
  const busy = time?.busy
  const idle = time?.idle
  // An unreadable stamp is never proof of death, so it is kept as in flight.
  if ((busy !== undefined && !isStamp(busy)) || (idle !== undefined && !isStamp(idle))) {
    return true
  }
  if (busy === undefined) return false // no turn ever started
  if (idle === undefined) return true // the last turn never ended
  return busy > idle
}

/** The sessions inside one resolved target whose record is still moving. */
function liveInside(target, sessions, now) {
  const live = []
  for (const session of sessions) {
    if (!session || typeof session !== "object") continue
    const directory = session.location?.directory
    if (typeof directory !== "string" || !directory) continue
    if (!inside(target, path.resolve(directory))) continue
    const updated = session.time?.updated
    // The stamp is milliseconds. A unit change would land it in 1970, and an
    // answer that cannot be placed in time is treated as unknown, never dead —
    // the same rule a claim's freshness check applies (#1178).
    if (!isStamp(updated)) {
      live.push({ id: session.id, updated: null })
      continue
    }
    if (now - updated <= LIVE_WINDOW_MS) {
      live.push({ id: session.id, updated })
      continue
    }
    // The record has stopped moving, which is not proof the process is gone: a
    // session waiting on a tool writes nothing while it waits (#1186 measured
    // 613 minutes on the `question` tool). A session with the board in reach
    // confirms a stale record against `GET /api/session/active` (#1232), but the
    // plugin context exposes
    // no active list; what its `ctx.session.list` carries is `time.busy` and
    // `time.idle`. A record whose last transition is into a turn may still be
    // running, and a killed process looks the same, so this fails closed
    // (#1237).
    if (turnMayBeInFlight(session.time)) {
      live.push({ id: session.id, updated, inTurn: true })
    }
  }
  return live
}

function refusalForTarget(target, live, now) {
  const inTurn = live.some((session) => session.inTurn)
  const names = live
    .map((session) => {
      if (session.updated === null) return `${session.id} (no timestamp)`
      const minutes = Math.max(0, Math.round((now - session.updated) / 60000))
      if (session.inTurn) {
        return `${session.id} (record ${minutes}m old, last transition into a turn)`
      }
      return `${session.id} (last write ${minutes}m ago)`
    })
    .join(", ")
  return [
    inTurn
      ? `${MARKER} Refused: ${target} may still be in use by a session — ${names}.`
      : `${MARKER} Refused: ${target} is in use by a live session — ${names}.`,
    "A cleanup removes a worktree only after the session working in it has ended.",
    "The session record must be older than the 120-minute liveness window before its directory is treated as free,",
    "and a stale record whose last transition is into a turn is still refused: a session waiting on a tool writes nothing while it waits,",
    "and a killed process leaves the same record. Wait for it to end, or remove the worktree by hand if you know that session is gone. Card #1190; card #1237 for the stale-turn rule.",
  ].join("\n")
}

/**
 * The refusal for one worktree removal, or null when it may run.
 *
 * The accident (#1190): a sweep-side cleanup removed a worktree while another
 * session was still working in it. Prose could not stop that, because the
 * cleanup had no way to ask. This is the question — a session record whose
 * `location.directory` is inside the target and whose `time.updated` is inside
 * the live window is a session still using it. It answers for both the harness's
 * `worktree_remove` tool and a shell command that removes the same directory.
 *
 * `force` does not excuse a live session: it lets git discard a dirty tree, not
 * a running conversation. A session whose directory cannot be read is ignored
 * (it has no location to protect); a session whose timestamp is missing is kept,
 * because an answer that cannot be placed in time is never proof of death.
 */
export function removalRefusal({
  tool,
  input = {},
  sessions = [],
  now = Date.now(),
  sessionDirectory,
}) {
  const base = sessionDirectory || process.cwd()
  for (const candidate of removalCandidates(tool, input)) {
    if (candidate.unresolved) return unresolvedRefusal(candidate)
    const target = path.resolve(base, expandHome(candidate.target))
    const live = liveInside(target, sessions, now)
    if (live.length) return refusalForTarget(target, live, now)
  }
  return null
}

/**
 * The refusal when a shell removal names a target the guard cannot read.
 *
 * #1238: the guard used to leave a variable alone rather than guess at it, and
 * a loop that read `git worktree remove "$p"` then removed 48 worktrees —
 * including the caller's own — because `$p` resolved to a path under the
 * caller's directory and matched no session. `nothing to check` is not `safe`.
 * Resolving a variable or a command substitution honestly means running a
 * shell, so the shell form is refused and the tool that names one directory is
 * offered instead.
 */
function unresolvedRefusal(candidate) {
  const target = candidate.unnamed ? "a target it does not name" : `the target ${candidate.raw}`
  const fix =
    candidate.verb === "worktree"
      ? "Name the directory literally (`git worktree remove /path/to/worktree`) or call the `worktree_remove` tool, which is checked against every session."
      : "Name the directory literally so the guard can read it."
  return [
    `${MARKER} Refused: the shell command removes ${target}, and the guard cannot read the path.`,
    "A variable, a command substitution, a brace expansion, a glob with no literal directory before it,",
    "or a removal fed by a pipe or `xargs` can name any directory, so the live-session check cannot run",
    "and the command could delete a directory a session is still working in.",
    `${fix} Card #1238.`,
  ].join("\n")
}

/** The refusal when the session list cannot be read for a removal, or null. */
export function unreadableRemovalRefusal({
  tool,
  input = {},
  reason,
  sessionDirectory,
}) {
  const candidates = removalCandidates(tool, input)
  if (candidates.length === 0) return null
  // The target, not the session list, is what the caller must fix.
  const unresolved = candidates.find((candidate) => candidate.unresolved)
  if (unresolved) return unresolvedRefusal(unresolved)
  const base = sessionDirectory || process.cwd()
  const targets = candidates.map((candidate) =>
    path.resolve(base, expandHome(candidate.target)),
  )
  return [
    `${MARKER} Refused: could not list OpenCode sessions to prove no live session is in ${targets.join(", ")}.`,
    `The session list answered: ${reason || "nothing"}. A cleanup fails closed here: removing a`,
    "worktree under a live session is the accident this guard exists to stop (Card #1190). Remove it",
    "by hand once the session has ended, or restore the service and retry.",
  ].join("\n")
}
