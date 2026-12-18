---
name: annex-posts
description: 'Use when writing the copy that goes around a video or stream on Discord, TikTok, Instagram or X: clip captions, stream announcements, guide posts, "what do I post tonight", "write the TikTok caption", reposting a clip, or promoting a video outside YouTube and Twitch.'
---

# Annex posts

## Overview

The video is the product. The annex post is the hand-off: it exists to earn a click, a chat message,
or a name remembered. It is a door, not a second video, and it costs minutes rather than an evening.

**One clip, one post per platform, each native.** The failure this skill exists to prevent is the
same paragraph pasted three times with the opening sentence reworded: three platforms, one text,
no reach.

## Read first

Read these from the project root. The project's own `AGENTS.md` names where the project lives; this
skill carries no personal path, so it runs wherever that project is checked out.

1. `analytics/context.md`: the numbers, the hard no list, what the data cannot answer. Check the
   snapshot date; if it is over a month old, run `python3 scripts/analytics/fetch.py` before writing.
2. `brand/voice.md` and `brand/voice-examples.md`: the registers.
3. `texts/`: the shipped copy, for the tone already in use.

## Scope

In scope: copy for an asset that already exists (a clip, a stream, a guide, a video), in French,
paste-ready.

Out of scope: producing anything new, planning a calendar, publishing, or promising what a post
will do for the channel. The clip recut is 15 to 30 minutes in DaVinci and is not automated.

## The output contract

Every post is exactly these five parts, in this order:

1. **Platform, asset, goal**: which clip or video, which platform, and whether it aims at chat or at
   reach. One line.
2. **First line**: the hook, written for that platform's cut. It must work alone.
3. **Copy block**: paste-ready French, the length below, one link in the platform's native place.
4. **Cost**: minutes for the copy, plus the recut if it is a clip, against the 3 to 5 hour budget.
5. **What is not claimed**: the one sentence you would be tempted to promise and cannot support.

## Per-platform shape

| | Discord | TikTok | Instagram | X |
|---|---|---|---|---|
| Register (voice.md) | complicit, the room | reacting | explaining, short | precise |
| First line | the fact: what happened | the hook, 8 words max | the hook, before the "more" cut | the fact, one clause |
| Body | 2 to 4 short lines, no hook, no hashtags | 1 to 3 lines, then 3 to 5 hashtags, lowercase, no accents | 1 to 2 lines, then 3 to 5 hashtags, lowercase, no accents | 1 to 2 lines |
| Link | in the message, or the channel it lives in | none in the caption, bio only | bio only | inline |
| Image | the clip or one still | 9:16 | 4:5 in feed, 9:16 in Reels | 16:9 |
| Character limit | 2,000, documented | 2,200, API limit, the help center states none | 2,200, Meta API, the help center prints no number | 280, documented |

- **Discord is a room, not a feed.** No hook, no hashtags, no call to action. Say what happened,
  where the clip is, who was in it. The message is read by people who were already there.
- **TikTok and Instagram are feeds.** The first line has to survive alone: Instagram shows roughly
  125 characters before the "more" cut, TikTok shows about one line under the video.
- **Same clip, different opening.** If two platforms share a first sentence, rewrite one of them.
  That is the whole job.

## Voice

- Pick one register from `voice.md` per platform and stay in it. Averaging them produces a polite
  narrator, which is the failure mode the voice card names.
- **Use the French client's wording for game terms**: mode défi, fractale, donjon, not the English
  term the wiki uses. When the gender or the idiom is uncertain, copy the form already shipped in
  `texts/` (le vocal, la voix, une run).
- French typography applies: no em dash, non-breaking space before `:` `;` and inside « », thin
  non-breaking space before `!` `?`, typographic apostrophe `’`.
- No invented fact, number, date or link. Do not write "the VOD is on YouTube" unless it is.
- Swearing is recorded in the corpus, never reproduced in copy.
- One community mention, never a slogan.

## Cadence: a cap, not a calendar

- One post per platform per clip or stream, the day after, when the clip exists.
- A week with no moment worth keeping produces no post. Posting to hold a rhythm is out.
- Never propose a fixed slot, a weekly grid, or a posting calendar. The schedule was deleted on
  2 November 2026 and stays deleted.
- When asked "how often", answer with the cap and its cost in minutes, then name what would make it
  slip (a long stream, a recut that does not fit, a week away).

## Check before handing over

- [ ] The first line works alone on its platform
- [ ] No two platforms share an opening sentence
- [ ] French typography, no em dash
- [ ] No invented fact, number, link or conversion claim
- [ ] One link, in the platform's native place
- [ ] Inside the character limit for that platform
- [ ] Cost stated in minutes and inside the 3 to 5 hour week
- [ ] No schedule, no cadence promise

## Common mistakes

| Temptation | Reality |
|---|---|
| "Here is the same caption for all four" | One platform, one opening; that is the work |
| "Add a hook to Discord too" | Discord is a room, not a feed |
| "Post daily to grow" | 3 to 5 hours a week; cadence follows streams |
| "This will bring people to Twitch" | Conversion is unmeasured; call it reach |
| "The VOD is on YouTube" | Only if it is, and only with the real link |
| "Announce with a countdown" | There is no schedule to count down to |
| "One long caption, the platforms truncate it" | Write for the cut, not for the full text |

## Red flags

- The same first sentence appears twice in the answer.
- You promised growth, subscribers or traffic.
- You proposed a weekly grid or a "posting strategy".
- You wrote a link, a VOD, a date or a number you were not given.
- The post is longer than the platform shows before the cut.
