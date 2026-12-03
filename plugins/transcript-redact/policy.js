/**
 * The policy behind `transcript-redact`.
 *
 * The server writes a shell's output to `~/.local/share/opencode/shell/` as it
 * streams, and that writer is the vendor binary, not this repository. The
 * plugin remembers the file each `shell.created` event names and rewrites it
 * when the matching `shell.exited` arrives, because that is the moment the
 * transcript is complete: measured on 2.4.3, a command that printed three
 * lines over a second had a partial file at `shell.created` (6 bytes) and the
 * whole output at `shell.exited` (18 bytes, unchanged a second later).
 *
 * `execute.after` is deliberately not a trigger. It fires when the tool call
 * returns, and a background command returns at once while its shell keeps
 * appending, so redacting there would swap a file a writer still holds.
 * A `shell.exited` this map never saw the start of — a plugin loaded mid-life
 * — is skipped; the scheduled `./setup prune --apply` scrubs the stores.
 */

export const MARKER = "[transcript-redact]"
// A session that starts many background commands would otherwise keep every
// row for the life of the server.
const MAX_ROWS = 50

export function createIndex() {
  // One row per running shell: its transcript file. `byID` is the event's own
  // shell id, so the match is exact and no command text is compared.
  const byID = new Map()

  return {
    /** Remember one `shell.created` event's file. Returns it or null. */
    remember(info) {
      if (!info || typeof info !== "object") return null
      const id = info.id
      const file = info.file
      if (typeof id !== "string" || !id) return null
      if (typeof file !== "string" || !file) return null
      byID.delete(id)
      byID.set(id, file)
      while (byID.size > MAX_ROWS) {
        const oldest = byID.keys().next().value
        byID.delete(oldest)
      }
      return file
    },

    /** The transcript of a shell that just exited, or null when it is not ours. */
    take(id) {
      if (typeof id !== "string" || !id) return null
      const file = byID.get(id)
      if (file === undefined) return null
      byID.delete(id)
      return file
    },

    /** Forget a shell that was removed rather than exited. */
    forget(id) {
      if (typeof id !== "string" || !id) return
      byID.delete(id)
    },

    get size() {
      return byID.size
    },
  }
}
