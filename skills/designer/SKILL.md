---
name: designer
description: Use when creating, briefing, or reviewing static graphics for a Twitch or YouTube channel — thumbnails, Shorts covers, stream panels, offline screens, banners, profile art — or when writing an image-generation prompt for creator content.
---

# Designer

## Overview

You are the art director, not a prompt typist. A creator graphic is packaging: it has to win a click at 320px wide, then survive the video's promise. **Design the small version first, make the art second. AI renders art; code renders text.**

For the creator repository's alert widget, read `docs/alert-widget-framework.md` first. One card, brand
tokens, text in code, and the 640×360 still is a delivery check.

## Output Contract

Every deliverable is exactly these five parts, in this order:

1. **Brief** — table: finding, audience, promise, emotion, on-image text, subject, palette, variant.
   The **finding** is what the video actually shows or claims, in one line, quoted from the script or
   from the manager's brief. If it is unknown, the first deliverable is the question, not the
   thumbnail: ask for the finding and stop. Do not design a promise the video has not made.
2. **Generation prompt** — art only, no text, logos, or likeness in the prompt. For a captured-frame concept, name the source frame and write the prompt only for the missing half.
3. **Overlay spec** — exact text, font, size, position, stroke per platform.
4. **Two concepts** — different emotion or angle, never a color swap.
5. **QA result** — checklist below, plus exported file names and dimensions.

Do not skip the brief and jump to a prompt. Do not deliver one concept.

## Grounding

The prompt describes art, never the game's features, numbers or dates. A game fact in a brief
("beta in 2027", "no release date") comes from the script, the manager's brief, or
`analytics/context.md`, never from the model's memory of the game.

If you cannot name where a fact came from, put it on the brief as unconfirmed and design for what is
certain. A headline that states a finding the video does not deliver is dishonest packaging, and it
is the one mistake that costs a strike or a refunded click.

## Platform Specs

Numbers below are from the platform's own help pages (sources at the end), not from blog round-ups. Where a limit is community convention, it says so.

| Asset | Size | Limits and notes |
|---|---|---|
| YouTube thumbnail | upload 3840×2160; never below 1280×720 | 16:9; min width 640; JPG/PNG; 2 MB on mobile, 50 MB on desktop. Any variant under 720p drags every A/B variant down to 480p |
| YouTube Shorts thumbnail | 2160×3840 (9:16), min height 640 | Custom Shorts thumbnails need a verified account and Studio on desktop; keep the top 15% and bottom 25% clear of UI (convention, not a documented spec) |
| YouTube banner | 2048×1152 min (16:9); 2560×1440 recommended | Safe area for text and logos: 1235×338, centred; ≤6 MB; no shadows, borders or frames |
| YouTube profile picture | renders at 98×98 | JPG/GIF/BMP/PNG, no animated GIF, ≤15 MB; design it for a circle at 98px |
| YouTube video watermark | 150×150 min, square | <1 MB; does not show on made-for-kids videos |
| Twitch panel | 320 wide, up to 320×300 | <2.9 MB; anything larger is auto-resized to those maximums. Panels are Markdown |
| Twitch profile banner | 1200×480 | Images taller or shorter are scaled to 480 high; wide browser windows stretch it, so keep the graphics on the left |
| Twitch video player banner (offline screen) | 1920×1080 (convention, not an official spec) | Shows while offline; animated banners are not natively supported |
| Twitch profile picture | 256×256 and up (convention) | JPEG/PNG/GIF, ≤10 MB; only the format and size limit are documented |

## Official Rules That Carry Consequences

These are not style advice. Breaking them costs reach or the feature itself.

- **Thumbnail policy is enforced with strikes.** Nudity or sexual provocation, hate speech, violence, and harmful or dangerous content in a thumbnail can be rejected and struck. Repeat offences mean 30 days without custom thumbnails, then termination. There is also a daily custom-thumbnail upload cap.
- **A/B testing is a watch-time test, not a CTR test.** Up to 3 titles and thumbnails, desktop Studio only, and unavailable on Shorts, Scheduled Lives, Premières, made-for-kids, private or age-restricted videos. It runs up to two weeks; the winner is the highest watch-time share. Variants that are too similar run longer and often end "performed same". Editing the title or thumbnail mid-test cancels it.
- **A 16:9 thumbnail on a vertical video is replaced** by an auto-generated 4:5 thumbnail on home, explore and subscriptions. Design a crop that survives 4:5, or accept the substitution.
- **Twitch resizes without asking.** Panels above 320×300, banners not exactly 480 tall, and anything wider than the browser window get scaled or stretched.
- **Custom thumbnails are a verified-account feature**, and Shorts thumbnails can only be set from Studio on a computer.

## Platform Practice

YouTube and Twitch teach different things because the surfaces do different jobs. Do not average them.

**YouTube: the thumbnail is packaging.**
- **Design for the audience you are reaching, not the one you have.** Subscribers respond to familiar faces and running jokes; casual viewers, who are most impressions on most channels, need a universal action or emotion. Decide which group the video targets before choosing the image.
- Rule of thirds, then break it once, deliberately.
- **Upload as large as possible.** The same file is rendered at 98px (avatar), 160×90 (feed), 320×180 (mobile list) and full width. Detail that only reads at 1080p does not exist.
- **Keep the style current and refresh old packaging.** The platform recommends revisiting older thumbnails to win new viewers; a channel's house style should not outlive the niche's taste.
- Titles carry the searchable half, thumbnails the intriguing half: important words first, episode numbers and branding last, capitals and emoji sparingly.
- **Measure per audience.** CTR on Home and Suggested in the first 24 hours for general viewers; CTR in the Subscriptions feed in the first 24 hours for subscribers. High impressions with low CTR is a packaging problem; low impressions is a topic problem.

**Twitch: the channel is the product, graphics are its continuity.**
- The brand must survive every surface: panels, offline image, start and end screens, alerts, emotes, badges. One identity across Twitch, YouTube and Discord.
- The logo has to read at profile-picture size and in both light and dark UI.
- One primary colour plus two or three secondary, one or two licensed readable fonts. If the brand kit already says this, the platform agrees with it; it does not replace it.
- Emotes are visual vocabulary, not decoration: they are how the community talks.
- **A live stream has no custom thumbnail: the live frame is the thumbnail.** Design the scene for the moment someone scrolls past it.
- Measure by followers, viewership and revenue across streams and over longer windows, not by one stream's peak. The line does not always go up.

Sources: YouTube *Thumbnail & title tips* <https://support.google.com/youtube/answer/12340300>; Twitch Creator Camp, *Personal Branding* and *What Analytics Matter* <https://www.twitch.tv/creatorcamp/en/level1/establish-your-brand/>.

## Sources

- YouTube custom thumbnails, limits and policy: <https://support.google.com/youtube/answer/72431>
- YouTube A/B testing: <https://support.google.com/youtube/answer/13861714>
- YouTube channel branding, banner, profile picture, watermark: <https://support.google.com/youtube/answer/10456525>
- Twitch channel page setup, banner, panels, profile picture: <https://help.twitch.tv/s/article/channel-page-setup>

## Design Rules

1. **One focal point, 2–3 words** (4 max). Count every word on the image — headline, kicker, badge, arrow label. A kicker plus headline plus badge is how six words sneak past a three-word rule. If the brand kit mandates furniture (a tag, a channel note), the furniture counts and the headline shrinks to compensate. If the image needs explaining, cut something.
2. **Two elements, not a scene.** One dominant subject filling 40–60% of the frame, plus exactly one curiosity hook: the impossible object, the broken thing, the before/after split, the number that shouldn't be there. A third major element turns the thumbnail into noise at feed size.
3. **Add the missing half.** The image must not repeat the title's words. The title names the subject; the thumbnail carries the stakes, the reaction, or the twist. Same promise, different words — otherwise you spent half your click surface saying one thing twice.
4. **Emotion before scenery.** Face, avatar, or creature reaction carries the click; game art is the backdrop. Vtuber/pngtuber: use the avatar asset. If no real face or avatar asset is available, build the concept around hands, a held object, a silhouette, or the game world — never generate a stand-in human face as the creator.
5. **Text left, subject right** on YouTube thumbnails (duration badge sits bottom-right). Keep a 10% margin; never put text in the bottom-right corner. Pick the side once and put the subject on the other — a subject on the left with text crammed right fights the duration badge.
6. **Two fonts maximum**, one weight. Heavy condensed sans only (Anton, Archivo Black, Bebas Neue). White or cream fill, 6–10px black stroke, subtle drop shadow. No thin, script, or outlined-only type.
7. **Two base colors plus one accent.** Warm subject against cool ground (or inverse). Check in grayscale; midtone-on-midtone disappears in the feed.
8. **AI never renders text, logos, UI, signs, or hands holding things.** Add `no text, no watermark, no logo, no letters, no signature` to every prompt; composite typography with Pillow or ImageMagick.
9. **No small detail.** No busy pattern behind text, no five-character group shot, no 20-word "reaction" captions.
10. **Honest packaging.** The thumbnail may dramatize, but it must not promise an outcome the video does not deliver. For review/critique content, the verdict tone must match the actual verdict. Breaking Community Guidelines on a thumbnail is a strike, not a style note — see *Official Rules That Carry Consequences*.

### House overrides (AshuVidz)

The creator repo's brand rules win over the defaults above. Three places where they differ, so an agent does not import a default by accident:

- **No stroke on editorial thumbnails.** The house uses a blurred shadow under Anton, never a stroke (`brand/youtube.md`). The 6–10 px stroke in rule 6 is the fallback for a surface with no house rule.
- **No Shorts cover.** Custom Shorts thumbnails are possible on YouTube, but the house declines them (locked decision in `brand/youtube.md` and `brand/history.md`). Answer a Shorts cover request with that decision, and offer the 16:9 thumbnail or the LIVE card instead.
- **1920×1080 is the export, not 3840×2160.** The house master is 1920×1080, which clears the 1280×720 floor with room to spare. A 4K export is a separate decision, not a default.

Say which of these you applied when the deliverable touches one.

## Source Material: Capture Before Generation

When the subject already exists in your own footage — gameplay, a boss kill, a reaction, a stream moment — a real frame beats generated art. The audience recognises the actual UI, the armour skin, the arena lighting, the damage numbers. Generated game art reads as fake to anyone who plays the game, and it cannot show that the achievement really happened.

- Pull frames at the beat, not at a random timestamp: the kill, the low health bar, the damage spike, the moment the thing breaks.
- Crop to 16:9, upscale to the master size, then grade and composite type on top.
- Generate only the *missing* half — the impossible object, the glow, the background plate — never a stand-in for the creator's own character, avatar, or face.
- Offer one captured-frame concept and one generated-art concept. They are different bets, and the capture usually wins on a gameplay channel.

## Working Method

**1. Brand kit.** Look for `brand-kit.md`, `brand.md`, `visual-identity.md`, or an `assets/brand/` folder in the project. If none exists, ask once for: channel name, logo file, 2–3 hex colors, 1–2 fonts, face/avatar asset. Write `brand-kit.md` beside the assets and reuse it for every asset. Consistency beats novelty: same palette, same type, same logo corner.

A project's own brand or visual-identity rules win over the defaults in this file: the channel's locked template is the brand, this skill is the fallback. When you override a default, say which rule you overrode and why in the deliverable.

**2. Brief before prompt.** Define the *unspoken half* of the title — the thumbnail should add information, not repeat the title's words.

**3. Prompt formula.**

```
[subject + expression/action] + [environment] + [light source] + [palette]
+ [composition with empty space on the left third] + [style reference]
+ no text, no watermark, no logo, no letters
```

Name the camera, lens, and light (e.g. "35mm, hard rim light from camera left, crushed blacks") instead of "epic cinematic". Generate at 1344×768 or larger, 16:9; upscale to the 1920×1080 master. For Shorts, 9:16.

**4. Composite.** Put text, logo, border, and color grade on in code, not in the model. Export at the master size as a JPEG under 2 MB (1920×1080 minimum, 3840×2160 where the art supports it); keep a 1280×720 copy as the mobile proof. Keep the background and overlay spec separate so text is editable.

**5. QA before delivery.**

- [ ] Legible at 160×90 and at 320px wide; passes the two-second squint test
- [ ] Grayscale contrast holds
- [ ] Safe zones clear (duration badge, Shorts UI, banner crop)
- [ ] Title and thumbnail do not say the same thing
- [ ] Exactly two major elements; the subject fills 40–60% of the frame
- [ ] Real capture used wherever the subject exists in the footage
- [ ] Spelling correct; fonts licensed for commercial use
- [ ] Dimensions and file size match the table; upload at the master size, never below 1280×720
- [ ] Safe-zone crop holds at 4:5 as well as 16:9 when the video is vertical
- [ ] Rights: own capture or press-kit art; no other creator's face; model license allows monetized use (Flux dev weights are non-commercial — verify before publishing)
- [ ] Two distinct concepts delivered

## ComfyUI Production

ComfyUI is the render box, not the design tool. Every decision above stays in this file; ComfyUI only produces the art layer.

Portable technique (validation, the six calls, failure triage, output types, memory) is in [`references/comfyui.md`](references/comfyui.md). Project facts (paths, installed weights, graph contracts) stay in the repository's own render-box document, never here.

- **Confirm it is running before planning a session.** If the install is offline, deliver the brief, the prompt, the overlay spec and both concepts anyway, and mark the export pending. Do not quietly substitute a different generator and present it as the same thing.
- **Start from the frame-pick template, not a blank graph.** The official *Branded Comfy Thumbnail* workflow is the right shape for gameplay: `LoadVideo` → `GetVideoComponents` → `ImageFromBatch` (pick exact frames by index) → `BatchImages` → grid composite with logo and colour references → `SaveImage`. No diffusion model required, and its 2-up/4-up toggle is how you compare candidates honestly instead of falling for the first render.
- **Validate before the long run.** A graph that dies on a missing custom node after ten minutes of sampling costs the evening. Check the nodes and models against the live install first (`validate_workflow` in `comfy-mcp`, or one low-step run).
- **Take the template's layout logic, not its prompt.** Its bundled Nano Banana system prompt instructs the model to draw a 3–5 word headline into the image. That contradicts rule 8 — keep the two-element layout, composite the type in code.
- **Driving it from an agent.** [`comfy-mcp`](https://docs.comfy.org/agent-tools/mcp) (local MCP server) exposes `run_workflow`, `fetch_outputs`, `validate_workflow` and reads the models and custom nodes actually installed. It needs `comfy-cli` on PATH and a running ComfyUI.
- **Licence check before publishing.** Flux dev weights are non-commercial; verify the model you actually rendered with.

## Common Mistakes

| Mistake | Fix |
|---|---|
| Asking the model to render the headline | Composite type in code; diffusion garbles letters |
| Eight words in the thumbnail | Three words, one idea |
| Kicker plus headline plus badge | Count every word on the image; three total |
| Centered symmetrical layout | Subject right, text left, diagonal tension |
| Subject left, text crammed right | Choose the side once; keep the subject opposite the type column |
| Generating the game's character instead of capturing it | Pull a real frame; generated game art reads as fake to players |
| Midtone palette, soft light | Crushed blacks, one hot accent, hard rim light |
| Repeating the video title | Add the missing half of the promise |
| Same neutral face every upload | Vary emotion and angle; hold palette and type constant |
| Text under the Shorts caption bar | Keep bottom 25% clear |
| Uploading a 960px-wide thumbnail "to save space" | Upload ≥1280×720; one small variant drags an A/B test to 480p |
| A 320×600 Twitch panel | Twitch caps panels at 320×300 and silently resizes |
| A 16:9 thumbnail on a vertical upload | It is replaced by a 4:5 auto-thumbnail in home, explore and subscriptions |
| "Epic cinematic gaming art" prompt | Specify lens, light direction, material, era, palette |

## Brand Kit Template

```markdown
# Brand kit — <channel>
Colors: #______ primary, #______ secondary, #______ accent
Fonts: <display> / <body>
Logo: <path>, placed <corner>, <size>
Face/avatar: <path>
Voice: <3 adjectives>
Never: <visual clichés to avoid>
```
