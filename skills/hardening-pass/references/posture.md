# The posture list

Read this when you are the security lens, or when the report needs the posture list.

**A posture line is read in this pass, never inherited.** Read the remote settings — branch
protection, review rules, workflow permissions — again with the GitHub access §2 uses. A line copied
from a previous pass, a prior report or yesterday's error is not evidence; every line is answered
fresh before the vulnerability reading.

**The posture list comes first.** Before the vulnerability reading, answer one line for every check
OpenSSF Scorecard publishes — 18 on 2026-12-02, and
[the published page](https://scorecard.dev/#the-checks) wins if it changes. Scorecard is a published
checklist of repository security practices, not a scanner this repository has to run. The table below
says what each line looks at. Each line is one of:

- `present — <evidence>`: the file, setting or command that shows it;
- `gap — <evidence>`: the same, showing what is missing, and it becomes a card;
- `not applicable — <reason>`: why the check cannot apply to this repository.

A pass that leaves a check out has not read it. A posture line is a hardening gap, never a
vulnerability: the security-audit skill's first anti-pattern keeps a missing best practice out of a
finding, so the card says what is missing and the vulnerability reading stays with the boundary work.

| Scorecard check | What the line looks at |
|---|---|
| `Vulnerabilities` | the dependency files and the report of the tool that scans them; `not applicable` when the repository ships no dependencies |
| `Dependency-Update-Tool` | `.github/dependabot.yml`, `renovate.json`, or the updater the repository actually runs |
| `Maintained` | the last commit date (`git log -1 --format=%cs`) and whether the repository is still in use |
| `Security-Policy` | `SECURITY.md` at the root or under `.github/` |
| `License` | the licence file, or the licence field in the package manifest |
| `CII-Best-Practices` | a bestpractices.dev badge and the level it claims — OpenSSF's badge for a project's security process |
| `CI-Tests` | the workflow that runs the suite in CI; `not applicable` when the repository states its tests run by hand |
| `Fuzzing` | a fuzz target or an OSS-Fuzz integration; `not applicable` when nothing parses untrusted input |
| `SAST` | a CodeQL workflow or another static analyser in CI — a tool that reads the source for bad patterns |
| `Binary-Artifacts` | tracked executables, wheels or minified bundles: `git ls-files` filtered by file type |
| `Branch-Protection` | the protected state and rules of `main` and the integration branch, read with the GitHub access §2 already uses |
| `Dangerous-Workflow` | `pull_request_target`, an event field inside `run:`, or a checkout of an untrusted ref — a workflow pattern that gives a pull request the repository's secrets |
| `Code-Review` | whether the branch settings require a review, and whether changes actually arrive by pull request |
| `Contributors` | contributors from at least two organisations; `not applicable` for a single-operator repository |
| `Pinned-Dependencies` | actions by full commit SHA, images by digest, and dependencies fixed to an exact version |
| `Token-Permissions` | the `permissions:` block of every workflow, and the default it inherits — what the job's GitHub token may write |
| `Packaging` | a package published from CI; `not applicable` when the repository publishes none |
| `Signed-Releases` | a signature or attestation on the release assets; `not applicable` when there are no releases |

The evidence is the repository, its settings and its published artefacts. It is never a request to the
live thing: `security-audit`'s universal execution safety says "Do not probe deployed endpoints,
external services, shared infrastructure", and that rule wins over a live probe of the deployed
thing. A header, a cookie flag or an exposure that can only be seen on the running service is a
`needs_validation` line on a card, for the operator to check with their own access.
