---
name: site-design
description: |
  Fires before creating a page, or writing new CSS for one. The look is already decided: five colours,
  one type scale (the set of font sizes), one page shape, carried in `tokens.css` beside this skill.
  Start from it instead of inventing, and stop rather than add a colour or a shadow the tokens do not
  have.
  Do NOT fire for copy edits, backend code, build tooling or infra changes, and do not restyle a page
  that already has a stylesheet of its own.
---

# Site design

The operator does not art-direct. Every visual decision was made once, on 2026-11-22, and lives in
`tokens.css` beside this file. A page that follows it looks deliberate; a page that invents next to
it looks like two people built it.

## Start from the tokens

1. Copy `tokens.css` to `assets/tokens.css` in the project and link it before any page CSS. Projects
   are separate repositories, so a link across them would break; copying is the point.
2. Put `<meta name="color-scheme" content="dark" />` in the page head, so the browser paints a dark
   canvas before the stylesheet arrives instead of flashing white.
3. Write semantic HTML. Between `tokens.css` and the markup there is usually nothing left to style.

## The page shape

- A one-column page is `.page`, and its blocks sit in a `.stack`: spacing comes from `--space`, so no
  page invents its own margins.
- Header and footer are separated from the text by `.hairline` rules.
- A `.split` page is not wrapped in `.page`: it runs full width, puts the text in `.split__copy` and
  the artwork in `.artwork`, and under 52rem the artwork moves above the text.
- One artwork per page, marked `alt=""`: it is decoration, and the page must read without it.

## Hierarchy and reading order

- One clear subject per heading. Never repeat a control already visible near the top (a selected
  mode, a trainee name) as a page heading, and never join mode, name, scenario, bracket and style
  into one long heading line.
- Keep the primary subject prominent (the chosen scenario). Demote secondary targeting metadata
  (such as "Team Trials target: Dirt Front") to quiet muted text beside the goal.
- CSS multi-column (`columns: 2`) flows top-down the left column, then top-down the right. CSS grid
  (`grid-template-columns: 1fr 1fr`) flows row-first, left to right. When priority order matters,
  use multi-column or explicitly order the items, verify the rendered visual order in the browser
  rather than DOM order, and collapse to one column on narrow screens.
- Do not render a block just because a data field exists. If the context has no data for it (guest
  parents have no succession data), omit the block instead of showing "Not in export". Show only
  identifying facts per card; push breakdowns to detail sections.
- Turn a long single-line advice or rules sentence into a short labelled list or callout with a
  title and 2–4 concise items. Keep a plain-language source shared with a CLI or report consistent
  with the rendered list.

## Typography pass

The tokens own fonts, colours and the type scale. A scoped typography pass may tune measure,
wrapping, line height and hierarchy only: keep a 45–75ch measure, use `text-wrap: balance` or
`pretty` on headings, handle long strings with `overflow-wrap: anywhere`, and use `tabular-nums`
for numeric columns. The full terminology and typography checks live in the `web-design-reviewer`
skill.

## Restraint and text density

- Keep text styles to the token set: heading sizes, one body style, one muted style, links and
  accent. No one-off font sizes, weights, colours or all-caps labels, and no per-card type styles.
- One primary emphasis per view. Do not turn every field into a card, badge, callout or bordered
  block; grouping and spacing carry hierarchy before decoration does. Remove a block that repeats
  nearby text or does not help the next action.
- Show the summary first and put breakdowns behind a detail section or disclosure. Prefer short
  sentences and labelled 2–4 item lists over a wall of text; never render every available field
  just because it exists.

## Interaction states

- Every data view renders loading, empty and error states. An empty state says why it is empty and
  what to do next; an error says what failed and offers retry. Never leave a spinner as the only
  content or a blank screen after a failed load.
- Every control has visible hover, focus, active, disabled and pending states. A submit that takes
  time disables the control and shows progress instead of appearing dead.
- Give each field a visible label, keep one clear primary action per screen, and confirm destructive
  or irreversible actions. State what happened after an action succeeds or fails.

## The anti-rules

Each one is a check, not a preference. Anything the tokens do not carry — a colour, a shadow, a
font, a spacing — is a question, not an invention:

- No colour outside `--void`, `--paper`, `--muted`, `--accent`, `--hairline`.
- No font outside the stack, and no second typeface for a heading.
- No `border-radius` and no `box-shadow`.
- No gradient except `.artwork::after`'s fade.
- The accent appears on hover and focus only — never as a section colour or a heading colour.
- No icon font and no icon images; a link is words.
- No background colour on a section, a card or a callout.
- No fixed `width` or `height` on anything that holds text.

## Check before handing over

- Text contrast measured at 4.5:1 or better against what sits behind it.
- Checked at desktop width and at 320–390px, with no sideways scroll.
- Priority-ordered two-column lists read left column top-down, then right; they collapse to one
  column on narrow screens.
- No heading repeats a visible control or wraps awkwardly, and secondary information is visibly
  quieter than the primary subject.
- No empty or irrelevant data block is rendered.
- Text styles stay within the token set; there is no wall of text, no competing emphasis, and no
  decorative badge or callout on every field.
- Loading, empty and error states exist, and every control has visible hover, focus, disabled and
  pending feedback.
- Every link shows a focus ring when tabbed to.
- The current page in the nav carries weight or an underline, not colour alone.
- `color-scheme: dark` is on `:root`, and the meta tag is in the head.

## When it does not apply

Copy changes, backend code, build tooling and infra do not call this skill. A page that already has
its own stylesheet keeps it: the tokens are the starting point for new CSS, not a mandate to repaint
an existing site.
