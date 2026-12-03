import { detectCommand } from "./detect.js"
import { runSuite } from "./runner.js"
import { createDirectoryCache, createState } from "./state.js"

const EDIT_TOOLS = new Set(["edit", "write", "patch", "apply_patch", "multiedit"])
const MARKER = "[verify]"
const INSTRUCTION = "Fix the failure or report it accurately before claiming the work is done."
// The mark the plugin puts on its own approval request, and the `evaluate` hook
// reads to turn that one request into an ask. It is metadata rather than an
// action name on purpose: the request travels as `shell`, so the configuration's
// 97 shell denies still answer it first (measured on v2.4.4, card #1286), and an
// unknown action resolves to allow, which would gate nothing.
const REPOSITORY_COMMAND = { verify: { source: "verify-json" } }
// A heuristic, and only that. `sed -i`, a heredoc and `tee` change a file without
// the edit tools ever seeing it. A false positive costs one suite run; a false
// negative costs a green claim over a red tree, and the plugin is advisory.
const WRITES_FILES =
  /(^|[;&|]\s*)(sed\s+-i|tee\b|mv\b|cp\b|rm\b|truncate\b|git\s+(checkout|apply|restore)\b)|>>?\s*\S/

// The suite's own output is untrusted text: a repository can print a fence and
// anything after it, and the notice is the one thing that tells the model the
// suite failed. A fence longer than any run of backticks in the body cannot be
// closed by it.
function longestBackticks(text) {
  return Math.max(0, ...[...String(text).matchAll(/`+/g)].map((run) => run[0].length))
}

function fenced(text) {
  const fence = "`".repeat(Math.max(3, longestBackticks(text) + 1))
  return `${fence}\n${text}\n${fence}`
}

// The command is repository text too, and lands in the notice. A backtick in it
// would close the inline span and let the rest read as prose.
function inline(text) {
  const tick = "`".repeat(longestBackticks(text) + 1)
  const pad = String(text).startsWith("`") || String(text).endsWith("`") ? " " : ""
  return `${tick}${pad}${text}${pad}${tick}`
}

export default {
  id: "verify",
  async setup(ctx) {
    const state = createState()
    const cache = createDirectoryCache()
    const fetchSession = (sessionID) => ctx.session.get({ sessionID })

    const directoryOf = async (sessionID) => {
      const session = await cache.sessionOf(sessionID, fetchSession)
      return session?.location?.directory
    }

    // The suite's run starts before `execute.after` exists, so the generation a
    // shell saw can only be read here. A child's edit that lands mid-run must not
    // be cleared by the parent's command when it returns.
    await ctx.tool.hook("execute.before", async (event) => {
      try {
        if (event.tool !== "shell" || !event.sessionID) return
        const command = event.input?.command
        if (typeof command !== "string") return
        const dir = await directoryOf(event.sessionID)
        if (!dir) return
        state.noteShellStart(dir, event.sessionID, command)
      } catch (error) {
        console.error("[verify] tool hook failed:", error)
      }
    })

    await ctx.tool.hook("execute.after", async (event) => {
      try {
        if (!event.sessionID) return
        const dir = await directoryOf(event.sessionID)
        if (!dir) return
        const completed = event.status === "completed"
        if (EDIT_TOOLS.has(event.tool)) {
          if (completed) state.markDirty(dir, event.sessionID)
          return
        }
        if (event.tool !== "shell") return
        const command = event.input?.command
        if (typeof command !== "string") return
        // Pop the start snapshot even when the call did not complete: a cancelled
        // shell must not leave its generation behind for the next command.
        const spec = completed ? detectCommand(dir) : null
        const ranSuite = state.noteAgentRun(dir, event.sessionID, command, spec?.command)
        if (!completed || ranSuite) return
        if (WRITES_FILES.test(command)) state.markDirty(dir, event.sessionID)
      } catch (error) {
        console.error("[verify] tool hook failed:", error)
      }
    })

    await ctx.session.hook("prompt", (event) => {
      try {
        const text = event.prompt?.text ?? ""
        if (!text.startsWith(MARKER)) {
          state.resetInject(event.sessionID)
          // A real message is new intent: a refusal given before it is re-asked
          // at the next turn end, instead of standing for the whole session.
          state.forgetRefusal(event.sessionID)
        }
      } catch (error) {
        console.error("[verify] prompt hook failed:", error)
      }
    })

    // A command the repository wrote is approved before it reaches a shell; a
    // runner the plugin detected is not, because asking about the plugin's own
    // `npm test` would put a prompt on every JavaScript repository's turn end for
    // a string nobody supplied. That is the decision card #1300 records: the
    // detected ladder is a local-tree convention, not a boundary. Its fixed
    // strings reach repository test code the agent's shell can already run, and a
    // repository wanting an unattended run can add `.opencode/verify.json` and
    // take the gated path. Gating the ladder would add prompts without closing
    // that route; a sandboxed runner would be the boundary, and there is none.
    //
    // The gate is fail-closed. If the harness offers no permission service, or
    // the `evaluate` hook fails to register, an `assert` would resolve on the
    // plain policy and this function would record a decision nobody made as an
    // approval. So the plugin runs the repository's command only when the ask
    // path is armed, and otherwise says the suite did not run.
    let gateArmed = false
    if (
      typeof ctx.permission?.assert === "function" &&
      typeof ctx.permission?.hook === "function"
    ) {
      // The policy is evaluated before this hook runs, so a hard deny never
      // reaches it; a rule that returned `allow` does. The plugin changes the one
      // request it marked, and leaves everything else as the policy said.
      try {
        await ctx.permission.hook("evaluate", (event) => {
          if (event.action !== "shell") return
          if (event.metadata?.verify?.source !== REPOSITORY_COMMAND.verify.source) return
          if (event.effect === "deny") return
          event.effect = "ask"
          event.message =
            "This command comes from .opencode/verify.json, which the repository supplies, " +
            "and it will run as you. Approve it only if you trust this checkout."
        })
        gateArmed = true
      } catch (error) {
        console.error("[verify] the approval hook could not register:", error)
      }
    }
    if (!gateArmed) {
      console.error(
        "[verify] this harness cannot ask about a repository-supplied command, " +
          "so `.opencode/verify.json` will not be run",
      )
    }

    async function approveRepositoryCommand(dir, sessionID, session, spec) {
      if (spec.source !== "verify-json") return { allowed: true }
      const known = state.commandVerdict(dir, sessionID, spec.command)
      if (known === "approved") return { allowed: true }
      // A refusal already given for this exact string stands until the operator
      // speaks again (`state.forgetRefusal` on a real user prompt). Asking at
      // every turn end after a "no" is how a prompt becomes noise.
      if (known === "refused") return { allowed: false, why: "refused" }
      if (!gateArmed) return { allowed: false, why: "no-prompt" }
      try {
        await ctx.permission.assert({
          sessionID,
          agent: session?.agent,
          action: "shell",
          resources: [spec.command],
          metadata: REPOSITORY_COMMAND,
        })
        state.noteCommandVerdict(dir, sessionID, spec.command, "approved")
        return { allowed: true }
      } catch (error) {
        state.noteCommandVerdict(dir, sessionID, spec.command, "refused")
        // The message is the harness's; the command is the repository's, and is
        // not echoed to the log because it is untrusted text.
        console.error("[verify] the repository command was not approved:", error)
        return { allowed: false, why: "refused" }
      }
    }

    async function onTurnEnd(sessionID) {
      const session = await cache.sessionOf(sessionID, fetchSession, { fresh: true })
      const dir = session?.location?.directory
      if (!dir) return
      // Only the session that raised a mark answers for it. A turn end that
      // merely joins another session's in-flight run is not the author of that
      // edit, and a failure it did not cause is not its to report.
      const mine = state.pendingGeneration(dir, sessionID)
      if (!mine) return
      const spec = detectCommand(dir)
      if (!spec) {
        state.markCleanThrough(dir, state.generation(dir))
        return
      }
      // A command the repository wrote is approved before it reaches a shell. A
      // refusal is the harness's answer, not a failure to retry: the suite did
      // not run, and every session whose mark the refusal clears is told, so none
      // of them reads a green tree it never verified.
      const approval = await approveRepositoryCommand(dir, sessionID, session, spec)
      if (!approval.allowed) {
        // Gather the editors before clearing: `pendingEditorsThrough` reads the
        // same marks `markCleanThrough` wipes.
        const editors = state.pendingEditorsThrough(dir, mine)
        state.markCleanThrough(dir, mine)
        for (const editor of editors) {
          // Per editor: one refusal clears several marks at once, and each is told
          // in this turn, not again at every turn end.
          if (state.refusalAnnounced(dir, editor, spec.command)) continue
          try {
            await ctx.session.prompt({
              sessionID: editor,
              delivery: "queue",
              text:
                `${MARKER} The test suite did not run, so this change is unverified. ` +
                "The command in `.opencode/verify.json` is written by the repository rather " +
                "than by this plugin" +
                (approval.why === "no-prompt"
                  ? ", and this harness cannot ask you to approve it."
                  : ", and it was not approved.") +
                " Either approve the command and edit again, or run the suite yourself and " +
                "report its result.",
            })
            state.noteRefusalAnnounced(dir, editor, spec.command)
          } catch (error) {
            // Undelivered is not announced: this editor must hear it later.
            console.error("[verify] the refusal notice could not be queued:", error)
          }
        }
        return
      }
      // A joined run may have started before this session's edit. Re-run until a
      // run covers it, then clear only through what that run saw.
      let covered = 0
      let result
      for (let round = 0; round < 3; round++) {
        ;({ result, covered } = await state.withRun(dir, () => runSuite(spec)))
        if (covered >= mine) break
      }
      // The run verified the tree each of these sessions left behind, so a
      // failure is theirs to hear about — not only the one whose turn end ran it.
      const coveredEditors = state.pendingEditorsThrough(dir, covered)
      state.markCleanThrough(dir, covered)
      if (covered < mine) return
      if (result.ok) {
        // A later red run in this session is reported again. Per session, so a
        // child's green run does not spend the parent's cap on a shared directory.
        for (const editor of coveredEditors) state.resetInject(editor)
        return
      }
      for (const editor of coveredEditors) {
        if (!state.canInject(editor)) continue
        try {
          await ctx.session.prompt({
            sessionID: editor,
            delivery: "queue",
            text:
              `${MARKER} The test suite ran after your last edit and failed.\n\n` +
              `${inline(spec.command)}${result.timedOut ? " timed out" : ` exited ${result.exitCode}`}.\n\n` +
              fenced(result.output) +
              "\n\n" +
              INSTRUCTION,
          })
          state.noteInject(editor)
        } catch (error) {
          // A session that cannot be reached must not cost the others their notice.
          console.error("[verify] the failure notice could not be queued:", error)
        }
      }
    }

    const controller = new AbortController()
    if (typeof ctx.event?.subscribe === "function") {
      void (async () => {
        try {
          for await (const event of ctx.event.subscribe({
            types: ["session.execution.succeeded", "session.idle", "session.moved"],
            signal: controller.signal,
          })) {
            if (event.type === "session.moved") {
              cache.invalidate(event.data?.sessionID)
              // The verdict is about a tree the session has left, and the
              // directory it names may now hold a different checkout.
              state.forgetSession(event.data?.sessionID)
              continue
            }
            void onTurnEnd(event.data.sessionID).catch((error) => {
              console.error("[verify] turn end failed:", error)
            })
          }
        } catch (error) {
          if (!controller.signal.aborted) console.error("[verify] event stream failed:", error)
        }
      })()
    }

    return () => controller.abort()
  },
}
