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
- The page reflows at 320px with no sideways scroll.
- Every link shows a focus ring when tabbed to.
- The current page in the nav carries weight or an underline, not colour alone.
- `color-scheme: dark` is on `:root`, and the meta tag is in the head.

## When it does not apply

Copy changes, backend code, build tooling and infra do not call this skill. A page that already has
its own stylesheet keeps it: the tokens are the starting point for new CSS, not a mandate to repaint
an existing site.
