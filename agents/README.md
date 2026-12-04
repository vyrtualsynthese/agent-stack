# Agents

Every file here is a pointer. Its body is one line: load the `dispatch-roles` skill and follow the
role's reference. The instructions live in `skills/dispatch-roles/references/`, once, and this file
must never grow a copy of them.

The linked repository is `~/.config/opencode`, so these files are OpenCode's global agents. The
model and the permission list come from the instance's `opencode.jsonc`, matched by the same id; an
entry there that sets `system` would replace the pointer and kill the role.

Other harnesses do not read this directory. Their pointer, with their own header, is in
`adapters/<harness>.md`.
