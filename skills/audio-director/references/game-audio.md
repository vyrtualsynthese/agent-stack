# Game music and sound effects

## Contents

- [Why game music is not film music](#why-game-music-is-not-film-music)
- [What to listen for before selecting](#what-to-listen-for-before-selecting)
- [The channel's games](#the-channels-games)
- [Sound effects](#sound-effects)
- [Capturing game audio](#capturing-game-audio)
- [Sources](#sources)

## Why game music is not film music

A film score runs once, to picture. A game score is built to be entered, left, repeated and layered.
That changes what makes a track usable under a voice.

| Term | Plain meaning | Why it matters on stream |
|---|---|---|
| **Loop** | The file starts again from the top | A short loop becomes audible after three or four repeats |
| **Loop point** | Where the end meets the start | A hard cut there is a click; a crossfade hides it |
| **Vertical layering** | The game adds instruments as the action rises | The same track can be calm or loud; you cannot judge it from the first minute |
| **Horizontal resequencing** | The game jumps between sections | The track may have an intro, a body and a tail that never play in order |
| **Stinger** | A short cue triggered by an event | Good for alerts, bad as a bed |
| **Diegetic** | Music the character can hear (a radio, a bard) | It belongs to the world; cutting it changes the scene |
| **Non-diegetic** | Music only the player hears | The normal score; it can be ducked without breaking the fiction |
| **Leitmotif** | A recurring theme tied to a character or place | Strong identity, strong earworm; use sparingly under speech |
| **Ostinato** | A short figure repeated under the melody | Good for tension, tiring after ten minutes |

**Silence is part of the design.** Games drop the music to let dialogue, ambience or a hit land.
A stream that fills every second with a bed removes that tool.

## What to listen for before selecting

1. **Function.** Is this a bed, a transition, an alert or a trailer cue? A track that is wrong for
   the function cannot be fixed with the fader.
2. **Energy curve.** Does it build to a drop or a big hit? A bed must not.
3. **Melody and voice.** A strong tune or any vocal will fight speech. Instrumental and neutral
   wins for long beds.
4. **Frequency space.** Bass and 1 to 4 kHz are the voice's room. A bass-heavy or bright track
   masks it even at low volume.
5. **Length before repetition.** Five minutes minimum for a static screen, ten for an AFK screen.
   A two-minute loop is audible by the third repeat.
6. **The loop point.** Does the end join the start cleanly, or is there a fade, a silence or a
   cymbal?
7. **Rights.** No amount of taste fixes an uncleared track.

## The channel's games

### Guild Wars 2

- **Score:** core soundtrack by Jeremy Soule; Maclaine Diemer is the long-time lead composer;
  End of Dragons credits include Maclaine Diemer, Lena Raine, Michael Choi, Sojin Ryn, Andi
  Roselund, Bryan Atkinson, Joyce Kwon and others. "Fear Not This Night" is Jeremy Soule with Asja
  Kadrić.
- **Palette:** orchestra, French horn, strings, choir, piano, modal folk colours. Pastoral and
  heroic rather than aggressive. The identity is melody and landscape, not percussion.
- **Use:** while playing Guild Wars 2, under the publisher policy. For a Guild Wars 3 explainer,
  use an owned bed in the same palette (felt piano, low strings, no war drums), not the OST.
- **Avoid:** combat cues with big drums under narration; the channel's voice is laid back.

### Umamusume: Pretty Derby

- **Score:** the anime score is by Masaru Yokoyama; the game carries a large vocal and idol
  catalogue plus race themes. The sound is J-pop and rock, brass, string ostinatos, major-key
  anthems, 150 to 180 BPM race cues and electronic club mixes.
- **Use:** while playing Umamusume only, and check the Cygames guidelines: the BGM exception is
  Japan-specific and Twitch monetisation is limited for videos that contain game BGM.
- **Avoid:** vocal tracks under speech; race fanfares as alerts (too long, too recognisable); any
  Umamusume track as a bed over Guild Wars 2.

### Star Citizen

- **Score:** Pedro Macedo Camacho is the lead composer for the live game; Squadron 42 is scored by
  Geoff Zanelli; George Oldziey wrote the menu music.
- **Palette:** orchestral science fiction, synth textures, ethereal vocals, low drones, brass.
  Wide and slow, which suits a quiet stream.
- **Use:** while playing Star Citizen. The game mix already carries it; adding a bed on top doubles
  the same job.
- **Avoid:** trailer cues with big hits under speech.

## Sound effects

### Families, not one-offs

| Family | Members | Use |
|---|---|---|
| UI | hover, click, confirm, cancel, error | menus, browser scenes, coding layout |
| Alert | follow, sub, resub, bits, raid, host | Streamlabs alert box |
| Transition | whoosh, riser, impact, sub drop | scene change, clip edit |
| Ambience | room tone, wind, machinery, crowd | static screens, scene beds |
| Game | impact, magic, gunshot, footstep | **do not borrow**; these are the publisher's |

### Build a sting in three layers

1. **Transient:** a short click or noise burst, 2 to 10 ms. It tells the ear something happened.
2. **Body:** the pitched part, 100 to 800 ms. This carries the motif.
3. **Tail:** a short decay or reverb, under 400 ms. It places the sound in a room.

A worked model: one four-note motif in a minor pentatonic (A4, C5, E5, A5), a 25 percent pulse wave,
a short pitch drop, a noise click, a 7 kHz low-pass, peak -6 dBFS. The motif stays the same; length,
pitch and texture change per event.

### Rules

- **Never borrow a game sound.** A 200 ms sample is still a recording owned by someone.
- Keep alert tails short. A 3-second ring collides with the next alert and with speech.
- High-pass everything except impacts. The voice lives at 1 to 4 kHz; keep it clear.
- Peak at -6 dBFS, not 0. The limiter is a safety net, not a mixing tool.
- One motif across the family. Nine unrelated sounds are nine channels, not one.

## Capturing game audio

- Capture from the game source, not Desktop Audio, so Discord, browser and notifications stay out.
- Game music is part of the game mix. If you duck the game, you duck its music too; that is
  usually what you want under speech, but it means you cannot "keep the music and drop the
  gunfire" without a stem, which the game does not give you.
- If the game has a music volume slider, use it before reaching for OBS filters.
- Do not add a music bed on top of gameplay. The channel decision is that the game carries the
  scene.

## Sources

- ArenaNet soundtrack credits and store: <https://www.guildwars2.com/en/shop/guild-wars-2-original-soundtracks/>
- Guild Wars 2 wiki, Maclaine Diemer: <https://wiki.guildwars2.com/wiki/Maclaine_Diemer>
- Pedro Macedo Camacho, Star Citizen: <https://musicbypedro.com/projects/star-citizen>
- Star Citizen music credits: <https://starcitizen.tools/Music>
- Umamusume soundtrack, Masaru Yokoyama: <https://music.apple.com/ca/song/beginning-of-a-new-era/1813854938>
