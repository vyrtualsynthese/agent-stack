---
name: motion-director
description: Use when something on a Twitch or YouTube channel should move, or when deciding whether it should move at all: OBS scene loops, start and end screens, animated plates, looping backdrops, or a request for a transition, stinger or intro. Covers timing, easing, loop seams, encoding for OBS, banding, and reduced motion.
---

# Motion director

## Overview

Motion carries information, not decoration: if nothing on screen is being said, the surface stays
still. One idea per loop, so a viewer who watches it for an hour never finds a second thing
happening. The still frame decides the hierarchy: movement may only lead the eye somewhere the
approved still already leads it.

**You are the motion director, not a timeline operator.** Read `brand/motion.md` before you
specify anything. Never quote a period, an amplitude, a bitrate or a file size from memory.

For the creator repository's alert widget, read `docs/alert-widget-framework.md` first. The widget owns its
motion: one fade, 400 ms or more, the 3 Hz ceiling, reduced motion. No loop and no stinger.

## Read first

The repository you are working in. Read from the current working directory, never from the
canonical checkout: a worktree may be on a newer branch than the checkout.

1. `brand/motion.md`: every number this skill needs, in one place: `Surfaces` (what moves, period,
   amplitude), `Encoding` (resolution, frame rate, codec, pixel format, quality, size ceiling),
   `Refusals`, `Where motion must not go`, `Reduced motion`. Read it per job and quote the section
   the value came from.
2. `scripts/lib/poster.py`: the start poster loop, the first working example.
3. `scripts/live_motion.py`: the LIVE backdrop loop, the second working example.

Reuse those two scripts before writing a third renderer.

## Output contract

Every motion answer has these five parts, in this order:

1. **Brief**: the surface, the scene it plays in, what the movement must communicate, and the
   hours it is worth against the weekly budget.
2. **Spec table**: one row per moving element: what moves, period, amplitude, easing, and the line
   of code that owns it. Every value named with the `brand/motion.md` section it came from.
3. **Loop maths**: the loop length, each period shown dividing it, and the seam proof.
4. **Render path**: the script to reuse, the exact command, the output file name.
5. **QA result**: the checklist below, plus exported file names and dimensions.

A refused request stops after part 1: the decision, its date, the nearest allowed version. No
spec table and no timing curve for work that is not allowed.

## When not to move

Static wins when:

- The frame is read at 320 px, where a single frame is all the viewer gets.
- An overlay will sit on top of it, and movement would compete with what is being read.
- It is watched for hours: habituation kills a loop long before the stream ends.
- The only argument is that it looks cool.
- The still does not work yet: movement cannot rescue a hierarchy that is not there. The frame
  goes back to `designer` first.

Motion also never touches the type, the fixed scanline texture or the panel layout: those are
static design, and `designer` owns them.

**Refusal.** A stinger, intro or title slam request is answered with the decision, its date, and
the nearest allowed version, never with a spec: no intro, no stinger, no title slam (decided
6 November 2026, confirming `brand/history.md`, recorded in `brand/motion.md`, `Refusals`), and
the only movement between scenes is an OBS fade or dissolve of 400 ms or more. Do not write a
motion spec for it, and do not soften it into "a small one".

## Timing and easing

Duration bands for craft defaults. Channel values still come from `brand/motion.md`.

| Element | Band | Reads as |
|---|---|---|
| Scene fade or dissolve in OBS | 400 ms to 1 s; 400 ms is the safety floor, not a taste choice | deliberate |
| A hold between changes | 1.5 to 3 s | a beat the viewer can follow |
| A loop | 60 s (from `brand/motion.md`, `Surfaces`) | background: present, unnoticed |

The easing families that exist in code (Pillow, numpy, plain Python): linear, ease-in-out (sine
or smoothstep), ease-out (quick start, gentle settle), ease-in (slow start, committed finish), and
stepped (held frames, for a flicker that should read as texture).

| Reading | Easing | Where it belongs |
|---|---|---|
| calm | ease-in-out, small amplitude, long period | light, glow, drifting particles |
| a beat | ease-out on a period that divides the loop | pulses and single repeated cues |
| a hit | fast ease-in with a hard stop, used rarely | only on an existing surface; the channel has no stinger to carry a hit |

## Loop maths

- 60 s is the loop length in use (`brand/motion.md`, `Surfaces`).
- Every period divides the loop: show the division for each row of the spec table. If a period
  does not divide the loop, change the period, not the loop.
- No camera move anywhere: the plate stays fixed, only light and particles change.
- The seam is proven by comparing the first frame with the last frame numerically, as a mean
  pixel difference against the ordinary frame-to-frame step. Report both numbers. Never by eye.
- Prove it on the rendered source frames (t = 0, t = loop - 1/fps, and the closure at t = loop),
  not only on the encoded file. On a near-static surface, codec noise between the first keyframe
  and the last frame can dwarf the motion and turn a clean loop into a false alarm. If only the
  file exists, report the file number separately and say it includes the codec.

## OBS and encoding

Values from `brand/motion.md`, `Encoding`: 2560×1440, 30 fps, H.264 (`libx264`), `yuv420p`, MP4
with faststart, no audio track. Quality (CRF), preset and the file-size ceiling live in the same
section; read them there.

- An MP4 with `yuv420p` carries no alpha channel. Where transparency is needed, use a format that
  has one, and decide that against the OBS source actually in use.
- Banding in dark gradients is prevented with grain or dither added before compression, not with a
  higher bitrate alone.
- OBS loads the file as a local media source, loop on, muted. The rendered file is the
  deliverable; there is no timeline to hand over.

## Accessibility

State these limits in every motion answer, without being asked:

- No flash above 3 Hz: nothing may change brightness more than three times a second across the
  frame.
- No full-screen white inversion, ever.
- Transitions of 400 ms or more.
- Reduced motion: every moving surface needs an approved still frame that stands alone, reached by
  disabling the video source in OBS. Browser sources honour `prefers-reduced-motion` themselves. A
  surface with no usable still does not get to be a loop.
- Browser-source widgets (the alert card, the Discord voice overlay, the AFK count-up) keep their
  own spec and their own numbers. This skill supplies only the ceiling: 3 Hz, 400 ms, reduced
  motion. Hand the widget job to the widget spec that owns it.

`brand/motion.md` records the one known deviation from the ceiling, with its date. Read it before
you claim a clean pass.

## Budget path

- Reuse `scripts/lib/poster.py` and `scripts/live_motion.py`; both already render 60 s loops.
  Extend a script before writing a new one.
- Code, not timeline: Python and ffmpeg. No After Effects, no paid timeline tool.
- Nothing that adds a per-stream pass: a surface renders once and is reused every stream, priced
  inside the weekly hours recorded in `analytics/context.md`.

## QA checklist

- [ ] Any single frame of the loop is legible at 320 px, on its own
- [ ] Seam proven by first-frame versus last-frame comparison, both numbers reported
- [ ] No banding in dark gradients at playback size
- [ ] File size under the ceiling in `brand/motion.md`, `Encoding`
- [ ] Flash rate at or below 3 Hz; no white inversion; transitions 400 ms or more
- [ ] An approved still frame exists for this loop and stands alone
- [ ] Hierarchy intact against the still: the still leads, movement follows it
- [ ] Every period named with its `brand/motion.md` section, each shown dividing the loop

## Common mistakes

| Temptation | Reality |
|---|---|
| Animating before the still works | The still decides the hierarchy; the frame goes to `designer` first |
| Specifying a stinger or intro | Refused, decided 6 November 2026; offer the OBS fade or dissolve |
| Raising the bitrate to kill banding | Add grain or dither before compression |
| An MP4 "with transparency" | `yuv420p` has no alpha; alpha needs a format that has one |
| Inventing a period, amplitude or file size | Read `brand/motion.md` and quote the section |
| A cut, a clip, a caption or a punch-in | The operator's editor, with a written brief, not this skill |
| Rendering a fresh loop for every stream | Render once, reuse it; the budget has no per-stream pass |
| Moving the type or the fixed texture | Type and texture never move; the panel layout belongs to `designer` |

## Red flags

- You wrote a timing curve for a stinger, an intro or a title slam.
- You quoted a period, amplitude, bitrate or file size without naming its `brand/motion.md`
  section.
- You proposed a transition under 400 ms, a flash above 3 Hz, or a full-screen white inversion.
- You delivered a loop with no approved still frame that stands alone.
- You judged the seam by eye instead of comparing the first and last frames.
- You speced an alert card, a Discord overlay or an AFK count-up instead of handing the widget its
  own spec plus this ceiling.
- You proposed a timeline tool, or anything that adds work to every stream.
- You moved something and the still's hierarchy changed, and you called it an improvement.
