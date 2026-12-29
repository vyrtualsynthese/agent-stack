# Visual Inspection Checklist

This document is a comprehensive checklist of items to verify during web design visual inspection.

## Contents

- [1. Layout Verification](#1-layout-verification)
- [2. Typography Verification](#2-typography-verification)
- [3. Color & Contrast Verification](#3-color--contrast-verification)
- [4. Responsive Verification](#4-responsive-verification)
- [5. Interactive Element Verification](#5-interactive-element-verification)
- [6. Images & Media Verification](#6-images--media-verification)
- [7. Accessibility Verification](#7-accessibility-verification)
- [8. Performance-related Visual Issues](#8-performance-related-visual-issues)
- [9. Hierarchy & Content Verification](#9-hierarchy--content-verification)
- [10. Interaction & Usability Verification](#10-interaction--usability-verification)
- [Priority Matrix](#priority-matrix)
- [Verification Tools](#verification-tools)

---

## 1. Layout Verification

### Structural Integrity

- [ ] Header is correctly fixed/positioned at the top of the screen
- [ ] Footer is positioned at the bottom of the screen or end of content
- [ ] Main content area is center-aligned with appropriate width
- [ ] Sidebar (if present) is positioned correctly
- [ ] Navigation is displayed in the intended position

### Overflow

- [ ] Horizontal scrollbar is not unintentionally displayed
- [ ] Content does not overflow from parent elements
- [ ] Images fit within parent containers
- [ ] Tables do not exceed container width
- [ ] Code blocks wrap or scroll appropriately

### Alignment

- [ ] Grid items are evenly distributed
- [ ] Flex item alignment is correct
- [ ] Text alignment (left/center/right) is consistent
- [ ] Icons and text are vertically aligned
- [ ] Form labels and input fields are correctly positioned

### Reading order

- [ ] Priority-ordered two-column lists read left column top-down, then right
- [ ] CSS multi-column and grid flows match the intended priority order
- [ ] Multi-column lists collapse to one column on narrow screens

---

## 2. Typography Verification

### Readability

- [ ] Body text font size is sufficient (minimum 16px recommended)
- [ ] Line height is appropriate (1.5-1.8 recommended)
- [ ] Measure is 45–75 characters per line
- [ ] Spacing between paragraphs is sufficient
- [ ] Heading size hierarchy is clear
- [ ] Headings use `text-wrap: balance` or `pretty` and do not wrap awkwardly
- [ ] Numeric columns use `tabular-nums`

### Text Handling

- [ ] Long words wrap appropriately
- [ ] Long user or content strings are handled (`overflow-wrap: anywhere`, clamped or scrolled)
- [ ] URLs and code are handled properly
- [ ] No text clipping occurs
- [ ] The ellipsis character (`…`) is used, not three periods
- [ ] Curly quotes are used where the intended style calls for quotes
- [ ] Non-breaking spaces prevent bad breaks where needed
- [ ] Language-specific line breaking rules work correctly

### Fonts

- [ ] Web fonts load correctly
- [ ] Fallback fonts are appropriate
- [ ] Font weights are as intended
- [ ] Special characters and emoji display correctly

---

## 3. Color & Contrast Verification

### Accessibility (WCAG Standards)

- [ ] Body text: Contrast ratio 4.5:1 or higher (AA)
- [ ] Large text (18px+ bold or 24px+): 3:1 or higher
- [ ] Interactive element borders: 3:1 or higher
- [ ] Focus indicators: Sufficient contrast with background

### Color Consistency

- [ ] Brand colors are unified
- [ ] Link colors are consistent
- [ ] Error state red is unified
- [ ] Success state green is unified
- [ ] Hover/active state colors are appropriate

### Color Vision Diversity

- [ ] Information conveyed by shape and text, not just color
- [ ] Charts and diagrams consider color vision diversity
- [ ] Error messages don't rely solely on color

---

## 4. Responsive Verification

### Mobile (~320–640px)

- [ ] Rendered page checked at 320–390px as well as desktop width
- [ ] Content fits within screen width
- [ ] Touch targets are 44x44px or larger
- [ ] Text is readable size
- [ ] No horizontal scrolling occurs
- [ ] Multi-column lists collapse to one column
- [ ] Navigation is mobile-friendly (hamburger menu, etc.)
- [ ] Form inputs are easy to use

### Tablet (641px~1024px)

- [ ] Layout is optimized for tablet
- [ ] Two-column layouts display appropriately
- [ ] Image sizes are appropriate
- [ ] Sidebar show/hide is appropriate

### Desktop (1025px~)

- [ ] Maximum width is set and doesn't break on extra-large screens
- [ ] Spacing is sufficient
- [ ] Multi-column layouts function correctly
- [ ] Hover states are implemented

### Breakpoint Transitions

- [ ] Layout transitions smoothly when screen size changes
- [ ] Layout doesn't break at intermediate sizes
- [ ] No content disappears or duplicates

---

## 5. Interactive Element Verification

### Buttons

- [ ] Default state is clear
- [ ] Hover state exists (desktop)
- [ ] Focus state is visually clear
- [ ] Active (pressed) state exists
- [ ] Disabled state is distinguishable
- [ ] Loading state (if applicable)

### Links

- [ ] Links are visually identifiable
- [ ] Visited links are distinguishable (if needed)
- [ ] Hover state exists
- [ ] Focus state is clear

### Form Elements

- [ ] Input field boundaries are clear
- [ ] Placeholder text contrast is appropriate
- [ ] Visual feedback on focus
- [ ] Error state display
- [ ] Required field indication
- [ ] Dropdowns function correctly

---

## 6. Images & Media Verification

### Images

- [ ] Images display at appropriate size
- [ ] Images carry explicit `width`/`height` or `aspect-ratio`
- [ ] Aspect ratio is maintained
- [ ] High resolution display support (@2x)
- [ ] Display when image fails to load
- [ ] Lazy loading behavior works

### Video & Embeds

- [ ] Videos fit within containers
- [ ] Aspect ratio is maintained
- [ ] Embedded content is responsive
- [ ] iframes don't overflow

---

## 7. Accessibility Verification

### Keyboard Navigation

- [ ] All interactive elements accessible via Tab key
- [ ] Focus order is logical
- [ ] Focus traps are appropriate (modals, etc.)
- [ ] Skip to content link exists

### Screen Reader Support

- [ ] Images have alt text
- [ ] Forms have labels
- [ ] ARIA labels are appropriately set
- [ ] Heading hierarchy is correct (h1→h2→h3...)

### Motion

- [ ] Animations are not excessive
- [ ] prefers-reduced-motion is supported (if possible)

---

## 8. Performance-related Visual Issues

### Loading

- [ ] Font FOUT/FOIT is minimal
- [ ] No layout shift (CLS) occurs
- [ ] No jumping when images load
- [ ] Skeleton screens are appropriate (if applicable)

### Animation

- [ ] Animations are smooth (60fps)
- [ ] No performance issues when scrolling
- [ ] Transitions are natural

---

## 9. Hierarchy & Content Verification

- [ ] One clear subject per heading; no long concatenated heading line
- [ ] No heading repeats a visible control near the top and none wraps awkwardly
- [ ] Primary subject is prominent; secondary metadata is visibly quieter
- [ ] Long advice or rules sentence is a short labelled list or callout with 2–4 items
- [ ] Plain-language source text matches the rendered list when shared with a CLI or report
- [ ] No empty or irrelevant data block is rendered instead of being omitted
- [ ] Cards show only identifying facts; breakdowns sit in detail sections
- [ ] Distinct text styles stay few and purposeful; no one-off sizes, colours or all-caps labels
- [ ] One primary emphasis per view; no badge, card or callout on every field
- [ ] No wall of text: summaries first, details on demand, repeated blocks removed

---

## 10. Interaction & Usability Verification

### System Status & Feedback

- [ ] Actions give visible feedback; no click appears to do nothing
- [ ] 0.1–1s delays show a busy/pending state; over 1s shows progress
- [ ] Success and failure both state what happened
- [ ] Submit controls show pending/disabled state and prevent double submission

### Loading, Empty & Error States

- [ ] Every data view has loading, empty and error states
- [ ] Empty state explains why it is empty and what to do next
- [ ] Error state says what failed and offers retry or recovery
- [ ] Loading keeps layout stable; no blank screen or lone spinner

### Forms & Validation

- [ ] Every field has an always-visible label and correct input type/autocomplete
- [ ] Placeholders are not used as labels
- [ ] Errors are prevented where possible; input formats are flexible
- [ ] Invalid submit shows an error summary linked to fields
- [ ] Each error message says what is wrong and how to fix it
- [ ] Focus moves to the summary or first error and the message is announced
- [ ] Typed values are preserved after an error

### Navigation & Control

- [ ] Current location is visible
- [ ] Options and required information are visible, not memorised
- [ ] The same action uses the same word throughout
- [ ] Back, cancel or undo is available where expected
- [ ] Destructive or irreversible actions require confirmation
- [ ] One clear primary action per screen; no dead ends

### Mobile & Input

- [ ] Touch targets are at least 44×44 CSS px, with spacing against accidental taps
- [ ] Required content and actions are not hover-only
- [ ] Narrow-viewport keyboard and submit flow works
- [ ] Inline help appears before the user fails
- [ ] Messages use plain language and name the fix, not a code

---

## Priority Matrix

| Priority | Category | Examples |
|----------|----------|----------|
| P0 (Critical) | Functionality breaking | Complete element overlap, content disappearance |
| P1 (High) | Serious UX issues | Unreadable text, inoperable buttons |
| P2 (Medium) | Moderate issues | Alignment issues, spacing inconsistencies |
| P3 (Low) | Minor issues | Slight positioning differences, minor color variations |

---

## Verification Tools

### Browser DevTools

- Elements panel: DOM and style inspection
- Lighthouse: Performance and accessibility audits
- Device toolbar: Responsive testing

### Accessibility Tools

- axe DevTools
- WAVE
- Color Contrast Analyzer

### Automation Tools

- Playwright (screenshot comparison)
- Percy / Chromatic (Visual Regression Testing)
