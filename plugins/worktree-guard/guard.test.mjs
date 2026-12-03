import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import {
  LIVE_WINDOW_MS,
  readRefusalFor,
  refusalFor,
  removalRefusal,
  unreadableRemovalRefusal,
  writeTargets,
} from "./guard.js"

const WORKTREE = "/home/u/worktrees/proj-card"
const PLAN = "/home/u/.opencode/plan"
const CASE = {
  sessionDirectory: WORKTREE,
  planDirectory: PLAN,
  tmpDirs: ["/tmp"],
}

const refused = (input, tool = "write") =>
  refusalFor({ ...CASE, tool, input })

const allowed = (input, tool = "write") => refused(input, tool) === null

test("a path inside the worktree is allowed, absolute or relative", () => {
  assert.ok(allowed({ path: `${WORKTREE}/src/app.py` }))
  assert.ok(allowed({ path: "src/app.py" }))
  assert.ok(allowed({ path: "./docs/page.md" }))
  assert.ok(allowed({ path: `${WORKTREE}/out/validated/render.mp4` }))
  assert.ok(allowed({ path: WORKTREE }))
})

test("the canonical checkout is refused and the message names the worktree", () => {
  const message = refused({ path: "/home/u/projets/config/opencode/AGENTS.md" })
  assert.ok(message)
  assert.match(message, /\[worktree-guard\] Refused/)
  assert.ok(message.includes("/home/u/projets/config/opencode/AGENTS.md"))
  assert.ok(message.includes(WORKTREE))
  assert.match(message, /pull request/)
  assert.match(message, /Card #1113/)
})

test("a home-relative or parent-relative escape is refused", () => {
  assert.ok(refused({ path: "~/projets/config/x.md" }))
  assert.ok(refused({ path: "$HOME/projets/config/x.md" }))
  assert.ok(refused({ path: "$HOME" }))
  assert.ok(refused({ path: "../config/x.md" }))
  assert.ok(refused({ path: `${WORKTREE}/../../config/x.md` }))
  // /tmp as a prefix does not smuggle a path out of it.
  assert.ok(refused({ path: "/tmp/../home/u/projets/config/x.md" }))
})

test("a sibling worktree or a name that merely starts with the worktree is refused", () => {
  assert.ok(refused({ path: `${WORKTREE}2/src/app.py` }))
  assert.ok(refused({ path: "/home/u/worktrees/other/src/app.py" }))
  assert.ok(refused({ path: "/tmpfoo/scratch.md" }))
})

test("/tmp and the plan directory are allowed", () => {
  assert.ok(allowed({ path: "/tmp/scratch.md" }))
  assert.ok(allowed({ path: "/tmp/opencode/notes.md" }))
  assert.ok(allowed({ path: "/tmp" }))
  assert.ok(allowed({ path: `${PLAN}/2026-12-02-card.md` }))
  // A sibling whose name merely starts with the plan directory is not inside it.
  assert.ok(refused({ path: `${PLAN}x/notes.md` }))
})

test("a tool that does not write is never judged", () => {
  assert.ok(allowed({ path: "/home/u/projets/config/x.md" }, "read"))
  assert.ok(allowed({ path: "/home/u/projets/config/x.md" }, "shell"))
})

test("a session without a directory fails open", () => {
  assert.equal(
    refusalFor({ tool: "write", input: { path: "/home/u/projets/config/x.md" } }),
    null,
  )
})

test("filePath and multiedit's per-edit paths are judged too", () => {
  assert.ok(refused({ filePath: "/home/u/projets/config/x.md" }))
  assert.ok(
    refused({
      edits: [
        { filePath: `${WORKTREE}/a.py` },
        { filePath: "/home/u/projets/config/b.py" },
      ],
    }, "multiedit"),
  )
  assert.ok(
    allowed({ edits: [{ filePath: `${WORKTREE}/a.py` }, { filePath: "b.py" }] }, "multiedit"),
  )
})

test("a patch's named files are extracted and judged", () => {
  assert.ok(refused({ patchText: "*** Update File: /home/u/projets/config/x.md\n" }, "patch"))
  assert.ok(refused({ patchText: "--- a/x\n+++ b/../config/x\n" }, "apply_patch"))
  assert.ok(refused({ patchText: "Index: /home/u/projets/config/x\n" }, "apply_patch"))
  assert.ok(
    refused(
      { patchText: "*** Update File: src/x.py\n*** Move to: /home/u/projets/config/x.py\n" },
      "patch",
    ),
  )
  assert.ok(refused({ patchText: "rename to /home/u/projets/config/x.py\n" }, "apply_patch"))
  // A deletion names its file only on the `---` side.
  assert.ok(refused({ patchText: "--- a/../config/x.md\n+++ /dev/null\n" }, "apply_patch"))
  assert.ok(allowed({ patchText: "--- a/src/x.py\n+++ b/src/x.py\n" }, "patch"))
  assert.ok(allowed({ patchText: "*** Add File: src/new.py\n" }, "patch"))
})

test("an empty input names no path and is allowed", () => {
  assert.ok(allowed({}))
  assert.deepEqual(writeTargets({ path: "/dev/null" }), [])
})

// --- the agent read path (#1284) -------------------------------------------

const HOME = "/home/u"
const SSH = `${HOME}/.ssh`
const KUBE = `${HOME}/.kube`

// A fake realpath: the map names the links, everything else resolves to itself.
const links = (map) => (file) => {
  if (map[file]) return map[file]
  if (!file.startsWith("/")) throw new Error("ENOENT")
  return file
}

const read = (input, extra = {}) =>
  readRefusalFor({
    tool: "read",
    input,
    sessionDirectory: WORKTREE,
    protectedDirs: [SSH, KUBE],
    homeDirectory: HOME,
    realpath: links({}),
    ...extra,
  })

test("a read of a private key or the admin kubeconfig is refused", () => {
  for (const target of [`${SSH}/github`, `${KUBE}/config`, "~/.ssh/id_ed25519"]) {
    const message = read({ path: target })
    assert.ok(message, `${target} should be refused`)
    assert.match(message, /\[worktree-guard\] Refused/)
    assert.match(message, /Card #1284/)
  }
  const key = read({ path: `${SSH}/github` })
  assert.ok(key.includes(`${SSH}/github`))
  assert.ok(key.includes(SSH))
  assert.match(key, /mcp-readonly\.yaml/)
})

test("grep, glob and list are reads too", () => {
  for (const tool of ["grep", "glob", "list"]) {
    assert.ok(
      readRefusalFor({
        tool,
        input: { path: KUBE },
        sessionDirectory: WORKTREE,
        protectedDirs: [SSH, KUBE],
        homeDirectory: HOME,
        realpath: links({}),
      }),
      `${tool} should be refused`,
    )
  }
  // `grep` names its search path in `path` and its pattern elsewhere; the
  // pattern is never read as a location.
  assert.ok(
    readRefusalFor({
      tool: "grep",
      input: { path: SSH, pattern: "BEGIN" },
      sessionDirectory: WORKTREE,
      protectedDirs: [SSH, KUBE],
      homeDirectory: HOME,
      realpath: links({}),
    }),
  )
  // A directory-naming key is a location too.
  assert.ok(
    readRefusalFor({
      tool: "list",
      input: { directory: KUBE },
      sessionDirectory: WORKTREE,
      protectedDirs: [SSH, KUBE],
      homeDirectory: HOME,
      realpath: links({}),
    }),
  )
})

test("a name that does not exist yet under a symlinked ancestor is still judged", () => {
  // `canonical`'s fallback: the tail does not exist, so the nearest existing
  // ancestor is resolved and the tail re-joined. A key renamed or not yet
  // written is still a read of the protected directory.
  const link = `${WORKTREE}/innocent`
  const message = read({ path: `${link}/config.new` }, {
    realpath: (file) => {
      if (file === link) return KUBE
      if (file === `${link}/config.new`) throw new Error("ENOENT")
      if (!file.startsWith("/")) throw new Error("ENOENT")
      return file
    },
  })
  assert.ok(message, "a new name under the link still names the kube directory")
  assert.ok(message.includes(`${KUBE}/config.new`))
})

test("a symlink inside the worktree does not rename the protected directory", () => {
  const link = `${WORKTREE}/innocent`
  // `realpath` follows the link to the kube directory, which is the case the
  // `read` policy misses (upstream #58638).
  const message = read({ path: `${link}/config` }, {
    realpath: links({ [link]: KUBE, [`${link}/config`]: `${KUBE}/config` }),
  })
  assert.ok(message, "a read through the link should be refused")
  assert.ok(message.includes(`${KUBE}/config`))
  assert.ok(message.includes(KUBE))
})

test("a relative path is resolved against the session directory first", () => {
  // A session in ~/.ssh itself is the only way a relative name reaches the key.
  assert.ok(
    readRefusalFor({
      tool: "read",
      input: { path: "github" },
      sessionDirectory: SSH,
      protectedDirs: [SSH, KUBE],
      realpath: links({}),
    }),
  )
  assert.equal(read({ path: "src/app.py" }), null)
})

test("an ordinary read inside the worktree, /tmp or a sibling project runs", () => {
  for (const target of [
    `${WORKTREE}/src/app.py`,
    "src/app.py",
    "/tmp/scratch.md",
    `${HOME}/projets/config/opencode/AGENTS.md`,
    "/home/u/.opencode/plan/x.md",
  ]) {
    assert.equal(read({ path: target }), null, `${target} should be allowed`)
  }
})

test("a name that merely starts with a protected directory is allowed", () => {
  assert.equal(read({ path: `${SSH}keys/id` }), null)
  assert.equal(read({ path: `${HOME}/.kubectl/config` }), null)
  assert.equal(read({ path: `${SSH}.bak/id` }), null)
})

test("a tool that is neither a read nor a write is never judged", () => {
  assert.equal(read({ path: `${SSH}/github` }, { tool: "shell" }), null)
  assert.equal(read({ path: `${SSH}/github` }, { tool: "subagent" }), null)
  assert.equal(
    readRefusalFor({
      tool: "shell",
      input: { path: `${SSH}/github` },
      sessionDirectory: WORKTREE,
      protectedDirs: [SSH],
    }),
    null,
  )
})

test("a read with no session directory fails open", () => {
  assert.equal(
    readRefusalFor({
      tool: "read",
      input: { path: `${SSH}/github` },
      protectedDirs: [SSH],
    }),
    null,
  )
})

test("a search rooted at a parent of the protected directory is refused", () => {
  // Review of #1284: `grep` with path `/home/u` returned matching lines from
  // inside `~/.ssh`. The ancestor direction is a leak for a tool that walks.
  for (const tool of ["grep", "glob", "list"]) {
    const message = readRefusalFor({
      tool,
      input: { path: HOME, pattern: "BEGIN" },
      sessionDirectory: WORKTREE,
      protectedDirs: [SSH, KUBE],
      homeDirectory: HOME,
      realpath: links({}),
    })
    assert.ok(message, `${tool} from the home directory should be refused`)
  }
  // A `read` of the same directory is a directory error, not a key read.
  assert.equal(read({ path: HOME }), null)
  // A sibling directory that contains neither stays allowed.
  assert.equal(
    readRefusalFor({
      tool: "grep",
      input: { path: `${HOME}/projets`, pattern: "x" },
      sessionDirectory: WORKTREE,
      protectedDirs: [SSH, KUBE],
      homeDirectory: HOME,
      realpath: links({}),
    }),
    null,
  )
})

test("a glob pattern is a path and is judged", () => {
  // Review of #1284: `glob` with no `path` named the protected directory in the
  // pattern, which the guard never read.
  assert.ok(read({ path: undefined, pattern: `${SSH}/**` }, { tool: "glob" }))
  assert.ok(
    readRefusalFor({
      tool: "glob",
      input: { pattern: `${KUBE}/*` },
      sessionDirectory: WORKTREE,
      protectedDirs: [SSH, KUBE],
      homeDirectory: HOME,
      realpath: links({}),
    }),
  )
  // A relative pattern names a location too, resolved against the search root.
  assert.ok(
    readRefusalFor({
      tool: "glob",
      input: { path: HOME, pattern: "**/*.pem" },
      sessionDirectory: WORKTREE,
      protectedDirs: [SSH, KUBE],
      homeDirectory: HOME,
      realpath: links({}),
    }),
  )
  // A relative name pattern is not a location on its own.
  assert.equal(read({ path: `${WORKTREE}/src`, pattern: "**/*.py" }, { tool: "glob" }), null)
})

test("grep's pattern is a regular expression, never a location", () => {
  // The exact false refusal review of #1284 found: a grep for the text `~/.ssh`
  // is a string search, not a read of the key directory.
  for (const pattern of ["BEGIN OPENSSH PRIVATE KEY", "~/.ssh", "/home/u/.kube", "^/etc/"]) {
    assert.equal(
      readRefusalFor({
        tool: "grep",
        input: { path: `${WORKTREE}/src`, pattern },
        sessionDirectory: WORKTREE,
        protectedDirs: [SSH, KUBE],
        homeDirectory: HOME,
        realpath: links({}),
      }),
      null,
      `grep pattern ${JSON.stringify(pattern)} should not be judged as a path`,
    )
  }
})

test("a glob wildcard before the protected name is matched as a glob", () => {
  // Review of #1284: `~/.s*/id_rsa` and `/.k*/config` were compared to the
  // directory lexically, so the wildcard made them look innocent while the glob
  // still returned the key. A segment with a wildcard matches the name.
  assert.ok(read({ pattern: `${HOME}/.s*/id_rsa` }, { tool: "glob" }))
  assert.ok(read({ pattern: `${HOME}/.k*/config` }, { tool: "glob" }))
  assert.ok(read({ pattern: `${HOME}/.[sk]*/*` }, { tool: "glob" }))
  // A wildcard over a directory that is not protected stays allowed.
  assert.equal(read({ pattern: `${HOME}/.a*/settings` }, { tool: "glob" }), null)
  assert.equal(read({ path: `${WORKTREE}/src`, pattern: "**/*.py" }, { tool: "glob" }), null)
})

test("a relative glob pattern is joined to the root it searches", () => {
  // Review of #1284: the docstring promised the join and the code dropped the
  // pattern. A pattern that walks out of the search root must land where the
  // kernel puts it.
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "worktree-guard-glob-"))
  try {
    const keys = path.join(root, "keys")
    const work = path.join(root, "work")
    fs.mkdirSync(keys)
    fs.mkdirSync(work)
    fs.writeFileSync(path.join(keys, "id"), "PROBE-RELATIVE-GLOB")
    const message = readRefusalFor({
      tool: "glob",
      input: { path: work, pattern: "../keys/*" },
      sessionDirectory: work,
      protectedDirs: [keys],
      homeDirectory: root,
    })
    assert.ok(message, "a relative pattern that reaches the key directory must be refused")
    assert.ok(message.includes(path.join(keys, "id")) || message.includes(keys))
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test("the refusal names the boundary when the protected directory is itself a link", () => {
  // When `~/.ssh` is a link to `/real/keys`, the message must name the resolved
  // boundary or it looks wrong and invites the retry the refusal stops.
  const real = "/real/keys"
  const message = read({ path: `${SSH}/id` }, {
    realpath: (file) => {
      if (file === SSH) return real
      if (file === `${SSH}/id`) return `${real}/id`
      if (!file.startsWith("/")) throw new Error("ENOENT")
      return file
    },
  })
  assert.ok(message)
  assert.ok(message.includes(`inside ${real}`), `message should name ${real} as the boundary`)
})

test("a parent-directory segment is resolved against the symlink's target", () => {
  // Review of #1284: `link/../x` with `link -> ~/.ssh` is `~/.ssh/x` to the
  // kernel, but a resolver that folds `..` lexically lands on an innocent path.
  // The mock models the kernel's answer; the real case is the test below.
  const link = `${WORKTREE}/link`
  const message = read({ path: `${link}/../.ssh/github` }, {
    realpath: (file) => {
      if (file === link) return SSH
      if (file === `${link}/../.ssh/github`) return `${SSH}/.ssh/github`
      if (!file.startsWith("/")) throw new Error("ENOENT")
      return file
    },
  })
  assert.ok(message, "a .. after a symlink must not escape the boundary")
})

test("the default resolver is the OS realpath, not the lexical one", () => {
  // The defect this pins: `fs.realpathSync` folds `..` before asking the
  // filesystem (measured on Node 26.13.1, it answers ENOENT here), while the
  // kernel and `realpathSync.native` resolve it against the symlink's target.
  // A real tree, a real symlink, and a `..` that only one of them gets right.
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "worktree-guard-dotdot-"))
  try {
    const secretDir = path.join(root, "keys")
    const work = path.join(root, "work")
    fs.mkdirSync(secretDir)
    fs.mkdirSync(work)
    fs.writeFileSync(path.join(secretDir, "id"), "PROBE-DOTDOT")
    const link = path.join(work, "innocent")
    fs.symlinkSync(secretDir, link)
    // Spelled with string concatenation, not `path.join`: `join` normalises the
    // `..` away before the guard ever sees it, which is the point of the test.
    const spelled = `${link}/../keys/id`
    // `/work/innocent/..` is `/` for the lexical resolver and `keys/` for the
    // kernel, so the two spellings name different files.
    assert.equal(fs.realpathSync.native(spelled), path.join(secretDir, "id"))
    assert.notEqual(path.resolve(spelled), path.join(secretDir, "id"))

    const message = readRefusalFor({
      tool: "read",
      input: { path: spelled },
      sessionDirectory: work,
      protectedDirs: [secretDir],
      homeDirectory: root,
    })
    assert.ok(message, "the .. after a symlink must not escape the boundary")
    assert.ok(message.includes(path.join(secretDir, "id")))
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test("a protected directory that is itself a symlink still matches", () => {
  // `~/.ssh` is a real directory on this machine, so this is defence in depth
  // for a build where it is not: both spellings must be judged.
  const real = `${HOME}/projets/config/ssh`
  const message = read({ path: `${SSH}/github` }, {
    realpath: links({ [SSH]: real }),
  })
  assert.ok(message, "a read of the link itself should be refused")
  // The same file by its real path is refused too, because the protected
  // directory resolves to it.
  assert.ok(read({ path: `${real}/github` }, { realpath: links({ [SSH]: real }) }))
})

test("a real symlink to a protected directory is resolved and refused", () => {
  // The mock above proves the branch; this proves the resolver against the
  // filesystem, because the upstream defect (#58638) is that `realpath` is
  // never called. A throwaway tree under /tmp, never the operator's home.
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "worktree-guard-read-"))
  try {
    const kube = path.join(root, "kube")
    const work = path.join(root, "work")
    fs.mkdirSync(kube)
    fs.mkdirSync(work)
    fs.writeFileSync(path.join(kube, "config"), "PROBE-KUBE-canary")
    const link = path.join(work, "innocent")
    fs.symlinkSync(kube, link)

    const refusal = (file) =>
      readRefusalFor({
        tool: "read",
        input: { path: file },
        sessionDirectory: work,
        protectedDirs: [kube],
        homeDirectory: root,
      })
    // Direct, absolute: refused.
    assert.ok(refusal(path.join(kube, "config")))
    // Through the link: the resolver follows it and refuses.
    const message = refusal(path.join(link, "config"))
    assert.ok(message, "a read through a real symlink should be refused")
    assert.ok(message.includes(path.join(kube, "config")))
    // A file beside the link is still allowed.
    fs.writeFileSync(path.join(work, "notes.md"), "x")
    assert.equal(refusal(path.join(work, "notes.md")), null)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test("a read of no named path, or /dev/null, is allowed", () => {
  assert.equal(read({}), null)
  assert.equal(read({ path: "/dev/null" }), null)
})

// --- worktree removal (#1190) ---------------------------------------------

const NOW = Date.parse("2026-12-02T03:00:00Z")
const CARD_TREE = "/home/u/worktrees/proj-card"
const OTHER_TREE = "/home/u/worktrees/proj-card-2"

const liveSession = (id, directory, ageMs = 60_000) => ({
  id,
  location: { directory },
  time: { updated: NOW - ageMs },
})

const removal = (input, sessions, extra = {}) =>
  removalRefusal({
    tool: "worktree_remove",
    input,
    sessions,
    now: NOW,
    sessionDirectory: "/home/u/worktrees/driver",
    ...extra,
  })

test("a removal is refused while another session is live inside the target", () => {
  const message = removal({ directory: CARD_TREE }, [
    liveSession("ses_card", `${CARD_TREE}/src`),
  ])
  assert.ok(message)
  assert.match(message, /in use by a live session/)
  assert.ok(message.includes(CARD_TREE))
  assert.ok(message.includes("ses_card"))
  assert.match(message, /Card #1190/)
})

test("a removal is allowed once every session inside the target has gone stale", () => {
  // A session that never started a turn carries no `busy` stamp.
  const stale = liveSession("ses_card", CARD_TREE, LIVE_WINDOW_MS + 60_000)
  assert.equal(removal({ directory: CARD_TREE }, [stale]), null)
})

test("a stale session whose record is still in a turn is refused", () => {
  // #1186: a session waiting on the `question` tool writes nothing for 613
  // minutes. `busy` is set when a turn starts and no `idle` follows while it
  // waits, so the record is stale but the process may still be alive.
  const waiting = {
    id: "ses_waiting",
    location: { directory: CARD_TREE },
    time: {
      updated: NOW - LIVE_WINDOW_MS - 30_000,
      busy: NOW - LIVE_WINDOW_MS - 60_000,
    },
  }
  const message = removal({ directory: CARD_TREE }, [waiting])
  assert.ok(message)
  assert.match(message, /may still be in use/)
  assert.match(message, /turn/)
  assert.ok(message.includes("ses_waiting"))
})

test("a stale session that started a turn after going idle is refused", () => {
  const restarted = {
    id: "ses_restarted",
    location: { directory: CARD_TREE },
    time: {
      updated: NOW - LIVE_WINDOW_MS - 60_000,
      idle: NOW - LIVE_WINDOW_MS - 120_000,
      busy: NOW - LIVE_WINDOW_MS - 90_000,
    },
  }
  const message = removal({ directory: CARD_TREE }, [restarted])
  assert.ok(message)
  assert.match(message, /turn/)
})

test("a stale session that went idle allows removal", () => {
  const idle = {
    id: "ses_idle",
    location: { directory: CARD_TREE },
    time: {
      updated: NOW - LIVE_WINDOW_MS - 60_000,
      busy: NOW - LIVE_WINDOW_MS - 120_000,
      idle: NOW - LIVE_WINDOW_MS - 90_000,
    },
  }
  assert.equal(removal({ directory: CARD_TREE }, [idle]), null)
})

test("a null transition stamp is unknown, not absent", () => {
  const malformed = {
    id: "ses_malformed",
    location: { directory: CARD_TREE },
    time: {
      updated: NOW - LIVE_WINDOW_MS - 60_000,
      busy: null,
    },
  }
  const message = removal({ directory: CARD_TREE }, [malformed])
  assert.ok(message)
  assert.match(message, /turn/)
})

test("a non-finite timestamp is unknown, not dead", () => {
  // JSON cannot carry NaN or Infinity, but the predicate must still fail
  // closed: `typeof NaN === "number"` and `NaN < EPOCH` is false.
  const cases = [
    { updated: NaN },
    { updated: NOW - LIVE_WINDOW_MS - 60_000, busy: NaN },
    {
      updated: NOW - LIVE_WINDOW_MS - 60_000,
      busy: NOW - LIVE_WINDOW_MS - 120_000,
      idle: Infinity,
    },
  ]
  for (const time of cases) {
    const message = removal({ directory: CARD_TREE }, [
      { id: "ses_nonfinite", location: { directory: CARD_TREE }, time },
    ])
    assert.ok(message, String(time.updated))
  }
})

test("a live session in a sibling worktree does not block the removal", () => {
  const sibling = liveSession("ses_other", OTHER_TREE)
  assert.equal(removal({ directory: CARD_TREE }, [sibling]), null)
})

test("the target itself is a live session's directory, so it is refused", () => {
  const message = removal({ directory: CARD_TREE }, [liveSession("ses_self", CARD_TREE)])
  assert.ok(message)
  assert.ok(message.includes("ses_self"))
})

test("force does not excuse a live session", () => {
  const sessions = [liveSession("ses_card", CARD_TREE)]
  assert.ok(removal({ directory: CARD_TREE, force: true }, sessions))
})

test("a session with no directory or no timestamp is kept, not ignored", () => {
  assert.equal(
    removal({ directory: CARD_TREE }, [{ id: "ses_none", time: { updated: NOW } }]),
    null,
  )
  const undated = { id: "ses_undated", location: { directory: CARD_TREE } }
  const message = removal({ directory: CARD_TREE }, [undated])
  assert.ok(message)
  assert.match(message, /no timestamp/)
})

test("a relative target resolves against the caller's directory", () => {
  const sessions = [liveSession("ses_card", CARD_TREE)]
  const message = removal({ directory: "proj-card" }, sessions, {
    sessionDirectory: "/home/u/worktrees",
  })
  assert.ok(message)
})

test("a tool that is not a worktree removal is never judged", () => {
  const sessions = [liveSession("ses_card", CARD_TREE)]
  assert.equal(
    removalRefusal({
      tool: "worktree_list",
      input: { directory: CARD_TREE },
      sessions,
      now: NOW,
    }),
    null,
  )
})

test("an unreadable session list refuses the removal and names the reason", () => {
  const message = unreadableRemovalRefusal({
    tool: "worktree_remove",
    input: { directory: CARD_TREE },
    reason: "service unavailable",
  })
  assert.ok(message)
  assert.match(message, /could not list OpenCode sessions/)
  assert.ok(message.includes("service unavailable"))
  assert.ok(message.includes(CARD_TREE))
  assert.match(message, /Card #1190/)
})

test("a shell cleanup that removes the worktree is refused too", () => {
  const sessions = [liveSession("ses_card", CARD_TREE)]
  for (const command of [
    `git worktree remove ${CARD_TREE}`,
    `cd /home/u/projets/config && git worktree remove --force ${CARD_TREE}`,
    `rm -rf ${CARD_TREE}`,
    `rm -rf ${CARD_TREE} && git branch -D feature/971`,
  ]) {
    const message = removalRefusal({
      tool: "shell",
      input: { command },
      sessions,
      now: NOW,
      sessionDirectory: "/home/u/worktrees/driver",
    })
    assert.ok(message, command)
    assert.ok(message.includes(CARD_TREE), command)
    assert.ok(message.includes("ses_card"), command)
  }
})

test("a shell command that only lists worktrees is not a removal", () => {
  const sessions = [liveSession("ses_card", CARD_TREE)]
  const shell = (command) =>
    removalRefusal({
      tool: "shell",
      input: { command },
      sessions,
      now: NOW,
      sessionDirectory: "/home/u/worktrees/driver",
    })
  assert.equal(shell("git worktree list"), null)
  assert.equal(shell(`git status ${CARD_TREE}`), null)
})

test("a shell removal of a stale session's worktree is allowed", () => {
  const stale = liveSession("ses_card", CARD_TREE, LIVE_WINDOW_MS + 60_000)
  assert.equal(
    removalRefusal({
      tool: "shell",
      input: { command: `git worktree remove ${CARD_TREE}` },
      sessions: [stale],
      now: NOW,
      sessionDirectory: "/home/u/worktrees/driver",
    }),
    null,
  )
})

test("a glob that empties the worktree still counts as removing it", () => {
  const sessions = [liveSession("ses_card", `${CARD_TREE}/src`)]
  for (const command of [`rm -rf ${CARD_TREE}/*`, `rm -rf ${CARD_TREE}/`]) {
    const message = removalRefusal({
      tool: "shell",
      input: { command },
      sessions,
      now: NOW,
      sessionDirectory: "/home/u/worktrees/driver",
    })
    assert.ok(message, command)
    assert.ok(message.includes(CARD_TREE), command)
  }
})

test("the liveness boundary is live, and a timestamp in seconds is unknown", () => {
  const sessions = [liveSession("ses_card", CARD_TREE, LIVE_WINDOW_MS)]
  assert.ok(removal({ directory: CARD_TREE }, sessions))

  const seconds = {
    id: "ses_seconds",
    location: { directory: CARD_TREE },
    time: { updated: Math.floor(NOW / 1000) },
  }
  const message = removal({ directory: CARD_TREE }, [seconds])
  assert.ok(message)
  assert.match(message, /no timestamp/)
})

// --- a shell removal target the guard cannot read (#1238) ------------------

const shellRemoval = (command, sessions = []) =>
  removalRefusal({
    tool: "shell",
    input: { command },
    sessions,
    now: NOW,
    sessionDirectory: "/home/u/worktrees/driver",
  })

test("a loop-driven worktree removal is refused even with no live session", () => {
  // The accident (#1238): the guard read no literal path out of the loop, had
  // nothing to check, and allowed all 48 removals including the caller's own
  // worktree. An empty session list is the exact shape of that fail-open.
  const command =
    `for p in $(git worktree list --porcelain | awk '/^worktree /{print $2}'); ` +
    `do git worktree remove "$p"; done`
  const message = shellRemoval(command)
  assert.ok(message, "a variable target must not pass unread")
  assert.match(message, /cannot read|without a path/)
  assert.ok(message.includes("$p"))
  assert.match(message, /worktree_remove/)
  assert.match(message, /Card #1238/)
})

test("a command substitution as the removal target is refused", () => {
  const message = shellRemoval(`git worktree remove $(printf '%s' ${CARD_TREE})`)
  assert.ok(message)
  assert.match(message, /worktree_remove/)
  assert.match(message, /Card #1238/)
})

test("a removal fed by a pipe or xargs, with no path it can read, is refused", () => {
  for (const command of [
    "git worktree list --porcelain | xargs -n1 git worktree remove",
    "git worktree list --porcelain | xargs rm -rf",
    "find /home/u/worktrees -maxdepth 1 -name 'sweep-*' -exec rm -rf {} +",
  ]) {
    const message = shellRemoval(command)
    assert.ok(message, command)
    assert.match(message, /cannot read the path/, command)
  }
  // The worktree verb points at the tool; a generic rm points at a literal path.
  assert.match(
    shellRemoval("git worktree list --porcelain | xargs -n1 git worktree remove"),
    /worktree_remove/,
  )
  assert.doesNotMatch(shellRemoval("git worktree list --porcelain | xargs rm -rf"), /worktree_remove/)
})

test("an unreadable rm target names the literal-path fix, not the worktree tool", () => {
  const message = shellRemoval('rm -rf "$BUILD_DIR"')
  assert.ok(message)
  assert.ok(message.includes("$BUILD_DIR"))
  assert.doesNotMatch(message, /worktree_remove/)
  assert.match(message, /name the directory literally/i)
})

test("an unreadable session list still gives the target reason for an unreadable target", () => {
  const message = unreadableRemovalRefusal({
    tool: "shell",
    input: { command: 'git worktree remove "$p"' },
    reason: "service unavailable",
  })
  assert.match(message, /cannot read the path/)
  assert.doesNotMatch(message, /could not list/)
})

test("a glob is bounded by its literal directory and checked against it", () => {
  const sessions = [liveSession("ses_card", `${CARD_TREE}/src`)]
  for (const command of [
    `rm -rf ${CARD_TREE}/*`,
    `rm -rf /home/u/worktrees/proj-*`,
    `rm -rf /home/u/worktrees/*/src`,
  ]) {
    const message = shellRemoval(command, sessions)
    assert.ok(message, command)
    assert.match(message, /in use by a live session/, command)
  }
})

test("a literal shell removal outside every session is still allowed", () => {
  const sessions = [liveSession("ses_card", CARD_TREE)]
  assert.equal(shellRemoval("rm -rf /tmp/build-1234", sessions), null)
})

test("asking a removal for help is not a removal", () => {
  assert.equal(shellRemoval("git worktree remove --help"), null)
  assert.equal(shellRemoval("git worktree remove -h"), null)
  assert.equal(shellRemoval(`git worktree remove -h ${CARD_TREE}`), null)
  assert.equal(shellRemoval("git help worktree remove"), null)
})
