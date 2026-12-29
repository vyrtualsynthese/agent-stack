---
name: web-design-reviewer
description: 'This skill enables visual and interaction inspection of websites or web apps running locally or remotely to identify and fix design issues. Triggers on requests like "review website design", "check the UI", "fix the layout", "find design problems", "check usability", before calling front-end work complete, or after a readability or UI/UX complaint. Detects issues with responsive design, accessibility, visual consistency, layout breakage, form feedback, loading/empty/error states and navigation flow, then performs fixes at the source code level.'
---

# Web Design Reviewer

This skill enables visual inspection and validation of website design quality, identifying and fixing issues at the source code level.

## Scope of Application

- Static sites (HTML/CSS/JS)
- SPA frameworks such as React / Vue / Angular / Svelte
- Full-stack frameworks such as Next.js / Nuxt / SvelteKit
- CMS platforms such as WordPress / Drupal
- Any other web application

## Prerequisites

### Required

1. **Target website must be running**
   - Local development server (e.g., `http://localhost:3000`)
   - Staging environment
   - Production environment (for read-only reviews)

2. **Browser automation must be available**
   - Screenshot capture
   - Page navigation
   - DOM information retrieval

3. **Access to source code (when making fixes)**
   - Project must exist within the workspace

### Automated harness

Before the manual pass, run the script beside this `SKILL.md` with a Playwright-capable shell command — `pw-node scripts/check_page.cjs --out /tmp/design-review URL...` where that wrapper exists, or `node` with `playwright-core` resolvable:

```sh
pw-node scripts/check_page.cjs --out /tmp/design-review http://localhost:3000/
```

It loads each URL at 1280, 390 and 320 px, writes a full-page screenshot per width and `report.json`, and exits 1 on contrast, horizontal overflow, heading order, missing alt text, control names, focus-ring and console or request errors. It also warns on line measure, small body text and touch targets, and runs an `axe-core` scan when that package is resolvable. Fix every error and re-run; read every screenshot yourself, because assertions pass on a blank page. The `modern-web-guidance` skill owns the correct platform patterns for the fix, and the `site-design` skill owns the tokens for new CSS.

## Workflow Overview

```mermaid
flowchart TD
    A[Step 1: Information Gathering] --> B[Step 2: Visual Inspection]
    B --> C[Step 3: Issue Fixing]
    C --> D[Step 4: Re-verification]
    D --> E{Issues Remaining?}
    E -->|Yes| B
    E -->|No| F[Completion Report]
```

---

## Step 1: Information Gathering Phase

### 1.1 URL Confirmation

If the URL is not provided, ask the user:

> Please provide the URL of the website to review (e.g., `http://localhost:3000`)

### 1.2 Understanding Project Structure

When making fixes, gather the following information:

| Item | Example Question |
|------|------------------|
| Framework | Are you using React / Vue / Next.js, etc.? |
| Styling Method | CSS / SCSS / Tailwind / CSS-in-JS, etc. |
| Source Location | Where are style files and components located? |
| Review Scope | Specific pages only or entire site? |

### 1.3 Automatic Project Detection

Attempt automatic detection from files in the workspace:

```
Detection targets:
├── package.json     → Framework and dependencies
├── tsconfig.json    → TypeScript usage
├── tailwind.config  → Tailwind CSS
├── next.config      → Next.js
├── vite.config      → Vite
├── nuxt.config      → Nuxt
└── src/ or app/     → Source directory
```

### 1.4 Identifying Styling Method

| Method | Detection | Edit Target |
|--------|-----------|-------------|
| Pure CSS | `*.css` files | Global CSS or component CSS |
| SCSS/Sass | `*.scss`, `*.sass` | SCSS files |
| CSS Modules | `*.module.css` | Module CSS files |
| Tailwind CSS | `tailwind.config.*` | className in components |
| styled-components | `styled.` in code | JS/TS files |
| Emotion | `@emotion/` imports | JS/TS files |
| CSS-in-JS (other) | Inline styles | JS/TS files |

---

## Step 2: Visual Inspection Phase

### 2.1 Page Traversal

1. Navigate to the specified URL
2. Capture screenshots
3. Retrieve DOM structure/snapshot (if possible)
4. If additional pages exist, traverse through navigation
5. Exercise the main flow: submit forms with invalid and valid input, trigger loading, empty and
   error states where reachable, and use back, cancel and retry

### 2.2 Inspection Items

Work through [references/visual-checklist.md](references/visual-checklist.md) during inspection and again during post-fix verification.

#### Layout Issues

| Issue | Description | Severity |
|-------|-------------|----------|
| Element Overflow | Content overflows from parent element or viewport | High |
| Element Overlap | Unintended overlapping of elements | High |
| Alignment Issues | Grid or flex alignment problems | Medium |
| Inconsistent Spacing | Padding/margin inconsistencies | Medium |
| Text Clipping | Long text not handled properly | Medium |

#### Responsive Issues

| Issue | Description | Severity |
|-------|-------------|----------|
| Non-mobile Friendly | Layout breaks on small screens | High |
| Breakpoint Issues | Unnatural transitions when screen size changes | Medium |
| Touch Targets | Buttons too small on mobile | Medium |

#### Accessibility Issues

| Issue | Description | Severity |
|-------|-------------|----------|
| Insufficient Contrast | Low contrast ratio between text and background | High |
| No Focus State | Cannot determine state during keyboard navigation | High |
| Missing alt Text | No alternative text for images | Medium |

#### Visual Consistency

| Issue | Description | Severity |
|-------|-------------|----------|
| Font Inconsistency | Mixed font families | Medium |
| Color Inconsistency | Non-unified brand colors | Medium |
| Spacing Inconsistency | Non-uniform spacing between similar elements | Low |

### 2.3 Readability, Hierarchy and Typography Pass

These checks sit on top of the layout tables and the visual checklist. The `site-design` skill owns
fonts, colours and the type scale; this pass tunes measure (45–75ch), wrapping, line height and
hierarchy only. Do not split it into a separate overlapping guideline skill.

- **Headings:** one clear subject per heading. Never repeat a control already visible near the top
  (selected mode, trainee name) as the page heading, and never join mode, name, scenario, bracket
  and style into one long concatenated line. Confirm no heading wraps awkwardly.
- **Primary versus secondary:** keep the primary subject (the chosen scenario) prominent and demote
  secondary targeting metadata (such as "Team Trials target: Dirt Front") to quiet muted text beside
  the goal. Confirm the secondary information is visibly quieter.
- **Multi-column reading order:** CSS multi-column (`columns: 2`) flows top-down the left column,
  then top-down the right. CSS grid (`grid-template-columns: 1fr 1fr`) flows row-first, left to
  right. When priority order matters, use multi-column or explicitly order the items, verify the
  rendered visual order in the browser (not only DOM order), and collapse to one column on narrow
  screens.
- **Long explanatory text:** turn a long single-line advice or rules sentence into a short labelled
  list or callout with a title and 2–4 concise items. Keep plain-language source text shared with a
  CLI or report consistent with the rendered list.
- **Irrelevant content:** do not render a block just because a data field exists. If the source has
  no data for that context (guest parents have no succession data), omit the block instead of
  showing "Not in export". Show only identifying facts per card; push breakdowns to detail
  sections.
- **Typography details:** use the ellipsis character (`…`), curly quotes, non-breaking spaces where
  they prevent a bad break, `tabular-nums` for numeric columns, `text-wrap: balance` or `pretty`
  for headings, overflow handling (`overflow-wrap: anywhere`, clamp or scroll) for long
  user/content strings, and explicit `width`/`height` or `aspect-ratio` on images.
- **Visual noise and text density:** keep distinct text styles few and purposeful (heading levels,
  body, muted, link/accent) and drop one-off sizes, weights, colours and all-caps labels. Allow one
  primary emphasis per view; do not wrap every field in a badge, card or callout. Prefer a summary
  first with breakdowns disclosed on demand, and cut repeated or purely decorative blocks. A
  convoluted screen with competing emphasis is a finding, not a detail.

Do not install a separate overlapping guideline skill such as `vercel-labs` `web-design-guidelines`:
it assumes React/Tailwind and asks for Title Case, which conflicts with sentence-case UI.

### 2.4 Interaction and Usability Checks

The automated harness cannot judge most of these; exercise the flows yourself while reading
screenshots and DOM state. Check the matching section of the visual checklist too.

- **Feedback and timing:** respond visibly within 0.1s; give a busy or pending indication for
  0.1–1s; show progress for anything over 1s. Every action tells the user what happened or what
  failed. Never leave a click with no visible result.
- **Loading, empty and error states:** every data view has all three. An empty state explains why it
  is empty and offers a next step; an error names what failed and offers retry; a loading state keeps
  the layout stable rather than showing a lone spinner on an otherwise blank screen.
- **Forms and validation:** always-visible labels, one primary action per screen, correct input
  types and autocomplete hints. Prevent errors where possible, accept realistic input formats, and
  preserve typed values on error. On submit, show an error summary linked to the fields, put a
  specific message beside each bad field saying what is wrong and how to fix it, move focus to the
  summary or first error, and announce the summary or message to assistive tech.
- **Navigation and control:** show where the user is, keep options visible instead of forcing recall,
  use consistent words for the same action, provide back/cancel/undo, and confirm destructive or
  irreversible actions. One primary action per screen; no dead ends.
- **Mobile and input:** touch targets are at least 44×44 CSS px with spacing that prevents
  accidental taps (WCAG 2.2 AA minimum is 24×24px, Android recommends 48dp, Apple 44pt); never hide
  required information or actions behind hover only. Check keyboard/submit flow and native input
  types on a narrow viewport.
- **Content and help:** plain language, concrete messages, inline help before the user fails, and
  errors that name the fix rather than a code. Avoid technical jargon and blame.

### 2.5 Viewport Testing (Responsive)

Test at the following viewports:

| Name | Width | Representative Device |
|------|-------|----------------------|
| Mobile | 320–390px | Smallest supported phone |
| Tablet | 768px | iPad |
| Desktop | 1280px | Standard PC |
| Wide | 1920px | Large display |

---

## Step 3: Issue Fixing Phase

### 3.1 Issue Prioritization

```mermaid
block-beta
    columns 1
    block:priority["Priority Matrix"]
        P1["P1: Fix Immediately\n(Layout issues affecting functionality)"]
        P2["P2: Fix Next\n(Visual issues degrading UX)"]
        P3["P3: Fix If Possible\n(Minor visual inconsistencies)"]
    end
```

### 3.2 Identifying Source Files

Identify source files from problematic elements:

1. **Selector-based Search**
   - Search the source tree for the class name or ID
   - Read the stylesheet or component that defines it

2. **Component-based Search**
   - Identify components from element text or structure
   - Search for the component that renders them

3. **File Pattern Filtering**
   ```
   Style files: src/**/*.css, styles/**/*
   Components: src/components/**/*
   Pages: src/pages/**, app/**
   ```

### 3.3 Applying Fixes

#### Framework-specific Fix Guidelines

Read [references/framework-fixes.md](references/framework-fixes.md) when you need framework-specific fix techniques.

#### Fix Principles

1. **Minimal Changes**: Only make the minimum changes necessary to resolve the issue
2. **Respect Existing Patterns**: Follow existing code style in the project
3. **Avoid Breaking Changes**: Be careful not to affect other areas
4. **Add Comments**: Add comments to explain the reason for fixes where appropriate

---

## Step 4: Re-verification Phase

### 4.1 Post-fix Confirmation

1. Reload browser (or wait for development server HMR)
2. Capture screenshots of fixed areas
3. Compare before and after

### 4.2 Regression Testing

- Verify that fixes haven't affected other areas
- Confirm responsive display is not broken

### 4.3 Iteration Decision

```mermaid
flowchart TD
    A{Issues Remaining?}
    A -->|Yes| B[Return to Step 2]
    A -->|No| C[Proceed to Completion Report]
```

**Iteration Limit**: If more than 3 fix attempts are needed for a specific issue, consult the user

---

## Output Format

### Review Results Report

```markdown
# Web Design Review Results

## Summary

| Item | Value |
|------|-------|
| Target URL | {URL} |
| Framework | {Detected framework} |
| Styling | {CSS / Tailwind / etc.} |
| Tested Viewports | Desktop, Mobile |
| Issues Detected | {N} |
| Issues Fixed | {M} |

## Detected Issues

### [P1] {Issue Title}

- **Page**: {Page path}
- **Element**: {Selector or description}
- **Issue**: {Detailed description of the issue}
- **Fixed File**: `{File path}`
- **Fix Details**: {Description of changes}
- **Screenshot**: Before/After

### [P2] {Issue Title}
...

## Unfixed Issues (if any)

### {Issue Title}
- **Reason**: {Why it was not fixed/could not be fixed}
- **Recommended Action**: {Recommendations for user}

## Recommendations

- {Suggestions for future improvements}
```

---

## Required Capabilities

| Capability | Description | Required |
|------------|-------------|----------|
| Web Page Navigation | Access URLs, page transitions | ✅ |
| Screenshot Capture | Page image capture | ✅ |
| Image Analysis | Visual issue detection | ✅ |
| DOM Retrieval | Page structure retrieval | Recommended |
| File Read/Write | Source code reading and editing | Required for fixes |
| Code Search | Code search within project | Required for fixes |

---

## Browser automation

Use whatever the harness offers for navigation, screenshots, DOM reading, clicks, resizing and
console capture — the bundled `scripts/check_page.cjs` when Playwright is available, or browser
automation tools or MCP servers the harness exposes. The choice is free as long as it covers those
capabilities.

The bundled harness needs `playwright-core` resolvable by `node`; the `pw-node` wrapper in the
consuming instance sets that path. When neither is available, fall back to the harness's own
browser tools and say which checks could not run.

## Gotchas that have bitten here

- **Buttons followed by prose.** A hero action row carries only a top margin; inside a section the
  next paragraph sits right against the button. Check the gap under every button with a paragraph
  below it.
- **A long value in a figure slot.** An address or URL set at display size overflows a grid track on
  a phone. Give it reading-size type and `overflow-wrap: anywhere`, then check 320 px again.
- **Reading screenshots is not optional.** Every defect that gets past the checker is found by
  looking at the picture: a button touching text, a card taller than its neighbour, an image that
  never loaded. Open the files.
- **The prior site wins over the generic tokens.** A site with its own stylesheet keeps that
  stylesheet; check the new page against its neighbours, not against a fresh template.

---

## Best Practices

### DO (Recommended)

- ✅ Always save screenshots before making fixes
- ✅ Fix one issue at a time and verify each
- ✅ Follow the project's existing code style
- ✅ Confirm with user before major changes
- ✅ Document fix details thoroughly

### DON'T (Not Recommended)

- ❌ Large-scale refactoring without confirmation
- ❌ Ignoring design systems or brand guidelines
- ❌ Fixes that ignore performance
- ❌ Fixing multiple issues at once (difficult to verify)

---

## Troubleshooting

### Problem: Style files not found

1. Check dependencies in `package.json`
2. Consider the possibility of CSS-in-JS
3. Consider CSS generated at build time
4. Ask user about styling method

### Problem: Fixes not reflected

1. Check if development server HMR is working
2. Clear browser cache
3. Rebuild if project requires build
4. Check CSS specificity issues

### Problem: Fixes affecting other areas

1. Rollback changes
2. Use more specific selectors
3. Consider using CSS Modules or scoped styles
4. Consult user to confirm impact scope

---

Adapted from `github/awesome-copilot` `skills/web-design-reviewer` (MIT, `LICENSE` beside this file), with the stack action vocabulary, the bundled Playwright harness and the readability gotchas added.
