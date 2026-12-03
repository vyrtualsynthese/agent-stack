import { execFile } from "node:child_process"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { MARKER, createIndex } from "./policy.js"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const REPO = path.resolve(HERE, "../../..")
const TIMEOUT_MS = 15000

/**
 * Run the one redactor. The file path is not a secret; the values it holds are
 * read by the Python module from the home's own stores, never passed here.
 * `python3 -m` needs the repository on the path, because `setup` refuses `-m`
 * for exactly that shadowing risk and this call has no `setup` around it.
 */
export function defaultRedact(file) {
  return new Promise((resolve, reject) => {
    execFile(
      "python3",
      ["-m", "setup_lib.redact_store", file],
      {
        cwd: REPO,
        timeout: TIMEOUT_MS,
        env: { ...process.env, PYTHONPATH: REPO },
      },
      (error) => (error ? reject(error) : resolve()),
    )
  })
}

/**
 * The plugin adapter. The index decides which file a shell wrote; the
 * redactor rewrites it once the process exits. A failure is logged and
 * swallowed: a plugin that stops every shell because its own helper failed is
 * worse than a transcript that still needs the scheduled prune.
 */
export function createPlugin(redact = defaultRedact) {
  return {
    id: "transcript-redact",
    async setup(ctx) {
      const index = createIndex()
      const running = new Map()

      const scrub = (file) => {
        if (!file) return Promise.resolve()
        const current = running.get(file)
        if (current) return current
        const job = Promise.resolve()
          .then(() => redact(file))
          .catch((error) => {
            console.error(
              `${MARKER} could not redact ${file}:`,
              error?.message ?? error,
            )
          })
          .finally(() => running.delete(file))
        running.set(file, job)
        return job
      }

      if (typeof ctx.event?.subscribe !== "function") {
        console.error(`${MARKER} no event stream; transcripts wait for prune`)
        return
      }

      const controller = new AbortController()
      const stream = (async () => {
        try {
          for await (const event of ctx.event.subscribe({
            types: ["shell.created", "shell.exited", "shell.deleted"],
            signal: controller.signal,
          })) {
            const id = event.data?.info?.id ?? event.data?.id
            if (event.type === "shell.created") {
              index.remember(event.data?.info)
            } else if (event.type === "shell.exited") {
              // Not awaited: one slow redaction must not hold up the next
              // command's events. The per-file guard keeps a file single-job.
              void scrub(index.take(id))
            } else if (event.type === "shell.deleted") {
              index.forget(id)
            }
          }
        } catch (error) {
          if (!controller.signal.aborted) {
            console.error(`${MARKER} event stream failed:`, error)
          }
        }
      })()

      return () => {
        controller.abort()
        void stream
      }
    },
  }
}

export default createPlugin()
