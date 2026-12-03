/**
 * The policy behind `diff-secret-guard`.
 *
 * A diff handed to a review lane is read without the `*.env` ask, because the
 * ask matches a file name and a `.diff` is not one. The control here reads the
 * content instead: a file is scanned only when its own bytes are a unified
 * diff, and its added and removed lines are matched against credential shapes.
 * A dispatch prompt is scanned the same way, and also line by line, because a
 * hunk pasted without its headers and a dotenv line pasted on its own are the
 * same leak.
 *
 * A source file is deliberately not scanned. A hard-coded secret in the tree is
 * a finding the reviewer has to see, and refusing that read would hide it; the
 * card is about the diff the session hands over, which is the line that leaks.
 */

export const MARKER = "[diff-secret-guard]"

// The lanes whose whole job is to read what the session hands them.
export const LANES = new Set(["reviewer", "reviewer-deep", "auditor"])

const PLACEHOLDER =
  /^(?:|null|nil|none|true|false|undefined|changeme|change-me|replace-me|redacted|placeholder|todo|secret|password|token|api[_-]?key|str|int|bool|dict|list|bytes|float|string|number|boolean|object|any|\*{3,}|x{3,}|\.{3,}|…)$/i

/**
 * A value that cannot be the secret itself: empty, a placeholder, an
 * interpolation, a language reference or a type annotation. `Optional[str]`,
 * `os.getenv("X")` and `${DB_PASSWORD}` all pass through, so a schema change
 * never reads as a leak. A value such as `p@ss(w0rd)` is not a type or a call
 * and stays a candidate.
 */
export function looksPlaceholder(value) {
  const text = value.trim()
  if (text.length < 4) return true
  if (PLACEHOLDER.test(text)) return true
  if (/^[$%<{]/.test(text)) return true
  if (/^[A-Za-z_][\w.]*\[[^\]]*\]$/.test(text)) return true
  // The assignment reader stops at a quote, so a call arrives as `os.getenv(`
  // and the opening parenthesis alone has to exclude it.
  if (/^[A-Za-z_][\w.]*\(/.test(text)) return true
  if (/\$\{|\{\{|%\(|#\{/.test(text)) return true
  if (/^(?:process\.env|os\.environ|env\.|getenv)/i.test(text)) return true
  return false
}

const SHAPES = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "a private key block"],
  [/\bAKIA[0-9A-Z]{16}\b/, "an AWS access key"],
  [/\bASIA[0-9A-Z]{16}\b/, "an AWS temporary key"],
  [/\bgh[pousr]_[A-Za-z0-9]{30,}\b/, "a GitHub token"],
  [/\bgithub_pat_[A-Za-z0-9_]{20,}\b/, "a GitHub token"],
  [/\bsk-(?:ant-)?[A-Za-z0-9_-]{20,}\b/, "an API secret key"],
  [/\bxox[abprs]-[A-Za-z0-9-]{10,}/, "a Slack token"],
  [/\bAIza[0-9A-Za-z_-]{30,}/, "a Google API key"],
  [/\b[bB]earer\s+[A-Za-z0-9._~+/-]{16,}=*/, "a bearer token"],
  [
    /(?:^|["'\s])[Aa]uthorization["']?\s*[:=]\s*[Bb]asic\s+[A-Za-z0-9+/]{8,}={0,2}/,
    "a basic auth header",
  ],
  [/\b[a-z][a-z0-9+.-]*:\/\/[^/\s:@]+:[^/\s@]+@/i, "a URL with embedded credentials"],
]

// The key name, not the value, is what marks a line as a credential: a dotenv
// key such as `DB_PASSWORD` or `AWS_SECRET_ACCESS_KEY` has no recognisable
// value shape, so the name is the only signal there is.
const SECRET_SUFFIX =
  "(?:password|passwd|pwd|token|secret(?:[_-]?key)?|api[_-]?key|apikey|access[_-]?key|private[_-]?key|client[_-]?secret|credentials?|authorization)"

const ASSIGN = new RegExp(
  `^\\s*(?:export\\s+)?["']?([A-Za-z0-9_.-]*${SECRET_SUFFIX})["']?\\s*[:=]\\s*["']?([^\\s"',}]+)`,
  "i",
)

/** What a single line of a diff body looks like a credential, or null. */
export function secretKind(line) {
  for (const [pattern, kind] of SHAPES) {
    if (pattern.test(line)) return kind
  }
  const assignment = ASSIGN.exec(line)
  if (assignment && !looksPlaceholder(assignment[2])) return "a credential-shaped value"
  return null
}

/**
 * A unified diff, judged by its content rather than its name: `git diff`,
 * `git show` and `format-patch` output all carry one of these headers.
 */
export function looksLikeDiff(text) {
  if (typeof text !== "string") return false
  if (/^diff --(?:git|cc|combined) /m.test(text)) return true
  if (/^--- /m.test(text) && /^\+\+\+ /m.test(text)) return true
  return /^@@ .*@@/m.test(text) && /^\+\+\+ /m.test(text)
}

/**
 * The first line of diff content that carries a secret, as a line number in the
 * text and the kind of credential it looks like. All three content prefixes are
 * scanned, not only `+`/`-`: a context line is part of the patch that reaches
 * the provider, so an unchanged secret line leaks the same way. File headers
 * are skipped: `--- a/config.env` names a file, it does not carry a value.
 */
export function findSecret(text) {
  if (!looksLikeDiff(text)) return null
  const lines = text.split("\n")
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]
    if (!/^[ +-]/.test(line)) continue
    if (/^(?:--- |\+\+\+ |diff --|@@ )/.test(line)) continue
    const kind = secretKind(line.slice(1))
    if (kind) return { line: i + 1, kind }
  }
  return null
}

/**
 * The first secret in a dispatch prompt: a pasted diff, or a single line that
 * carries one — a dotenv line, or a hunk pasted without its headers. Prose and
 * a code line without a value are not assignments and pass.
 */
export function findSecretInPrompt(text) {
  if (typeof text !== "string") return null
  const hit = findSecret(text)
  if (hit) return hit
  const lines = text.split("\n")
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]
    const body = /^[+-]\s?/.test(line) ? line.slice(1) : line
    const kind = secretKind(body)
    if (kind) return { line: i + 1, kind }
  }
  return null
}

function refuse(label, hit) {
  return (
    `${MARKER} Refused: ${label}:${hit.line} carries ${hit.kind}. ` +
    "A review lane sends everything it reads to the model provider, and the " +
    "`*.env` ask matches a file name, not a file's content. Redact the value " +
    "before handing it over, and say in the prompt that the line was redacted " +
    "(card #1212, `opencode/AGENTS.md` § Subagents)."
  )
}

/**
 * The refusal for one read, or null when it may proceed.
 *
 * The message names the place, the credential kind and the card, and never the
 * value: it is shown to the model that must not receive the secret.
 */
export function refusalFor(content, label) {
  const hit = findSecret(content)
  return hit ? refuse(label, hit) : null
}

/** The refusal for one dispatch prompt, or null when it may proceed. */
export function promptRefusalFor(content, label) {
  const hit = findSecretInPrompt(content)
  return hit ? refuse(label, hit) : null
}
