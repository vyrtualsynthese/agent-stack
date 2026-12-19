# Mixing, routing and recording

Checked once against a live OBS collection and a multistream profile, not copied from a guide.
Re-read the live configuration before changing a number, and treat every device name below as the rig
this was written against rather than the rig you have.

## Contents

- [Signal flow](#signal-flow)
- [What the rig is now](#what-the-rig-is-now)
- [Microphone chain](#microphone-chain)
- [Levels](#levels)
- [Game audio and ducking](#game-audio-and-ducking)
- [Recording](#recording)
- [Monitoring](#monitoring)
- [Common fixes](#common-fixes)
- [Platform encoding](#platform-encoding)
- [Sources](#sources)

## Signal flow

```
SM7B -> Audient iD14 -> OBS Mic/Aux -> filters -> fader -> track(s) -> stream / recording
game -> Game Capture ------> filters -> fader -> track(s)
music -> media source -----> fader -----------> track(s)
alerts -> browser source --> filters -> fader -> track(s)
all tracks -> master -> AAC encoder -> Twitch / YouTube / file
```

The fader is the last and cheapest fix. Filters shape the sound; they do not replace gain staging.

## What the rig is now

| Item | Current state |
|---|---|
| Mic | Shure SM7B, low-output dynamic (sensitivity -59 dB) |
| Interface | Audient iD14, 58 dB of preamp gain, monitoring on analogue 1/2 |
| OBS audio | 48 kHz, stereo, AAC |
| Encoder bitrate | **320 kb/s** stream, 160 kb/s per recording track |
| Recording | 3 tracks, VOD track = 2, stream track = 1 |
| Mic chain | NVIDIA Noise Suppression (dereverb), Renegate expander, ReaComp compressor, ReaXcomp de-esser, Gain +1.2 dB, limiter **off**; HPF/EQ filter **bypassed** |
| Game capture | ReaEQ, ReaComp leveling, ReaComp peak tamer (off), limiter -12 dB |
| Discord audio | fader -6 dB, limiter -12 dB |
| Alert Box | ReaEQ, ReaComp, Gain -5 dB, limiter -1 dB, monitored |
| Beds | -20 / -23 / -25 LUFS, -3 dBTP |

### Findings to check before editing

1. **320 kb/s is outside both platforms' published settings.** Twitch documents 96 kb/s
   recommended and 160 kb/s maximum; YouTube Live recommends 128 kb/s stereo. A simultaneous
   Twitch/YouTube encode should sit at **160 kb/s**; a YouTube-only encode at 128 kb/s.
2. **Every source is on every track (`mixers = 255`).** That means the three-track recording and the
   Twitch VOD track contain the same mix. If the point of multitrack is to remove music later,
   assign sources to tracks deliberately: music only on tracks 1 and 3, never track 2.
3. **The mic limiter is off and the high-pass is bypassed.** Neither is automatically wrong, but
   know they are off. The limiter is the safety net for laughter and shouts; the high-pass is the
   cheapest fix for rumble and handling noise.
4. **Alert Box is monitored.** With Desktop Audio muted there is no second path, so no echo. If
   Desktop Audio comes back, alerts may be heard twice.

Do not "fix" all four at once. Change one, record a minute, listen, measure.

## Microphone chain

### Diagnose before prescribing

1. **Distance and angle.** 5 to 10 cm from the grille, speak slightly across it, not straight into
   it. Past about 20 cm the proximity bass drops and the mic sounds thin and distant.
2. **Switches.** SM7B rear left switch is the bass rolloff: up is flat, down cuts bass. Rear right
   is the presence boost: leave it off until the voice needs bite. A "thin" voice is often the
   rolloff switch down, or the mic too far away.
3. **Cable and input.** Try another XLR cable, confirm the iD14 input, confirm no phantom needed
   (the SM7B is dynamic), confirm Windows is not applying AGC or "microphone boost".
4. **Interface gain.** Turn it up before adding digital gain. Target normal speech at peaks of
   -10 to -6 dBFS on the OBS meter, average around -18 dBFS. If the preamp is maxed and speech still
   peaks below -18 dBFS, an inline preamp (Cloudlifter, FetHead, about +25 dB) adds clean gain. If
   the preamp is maxed and hiss rises with the voice, the inline preamp is the fix, not more digital
   gain.
5. **Only then the filters.** If the source is right, the chain is short.

### Chain, top to bottom

| Order | Filter | Starting point | Job |
|---|---|---|---|
| 1 | High-pass | 80 to 100 Hz, 12 or 24 dB/oct | cuts rumble, footsteps, desk thumps |
| 2 | Noise reduction | NVIDIA denoiser, light; or expander with threshold just above room noise | removes steady hiss and fan |
| 3 | EQ | cut 200 to 400 Hz if boomy; +2 to +4 dB at 3 to 5 kHz if dull; shelf down if harsh | shapes the voice |
| 4 | De-esser | 5 to 8 kHz, 3 to 6 dB reduction on "s" | stops sibilance triggering the compressor |
| 5 | Compressor | 3:1 to 4:1, threshold for 3 to 6 dB reduction, attack 10 ms, release 100 ms | evens out quiet and loud parts |
| 6 | Makeup gain | to the target, +3 to +8 dB typical | restores the level the compressor took |
| 7 | Limiter | -2 or -3 dB, release 60 to 100 ms | safety only; should rarely engage |

- One compressor and one limiter. Stacking two compressors and a limiter is how a voice starts
  pumping.
- The expander is not a mute. Set it so room noise drops between phrases, not so the first syllable
  disappears.
- The de-esser before the compressor avoids the compressor reacting to "s" more than vowels.
- If the chain has more than seven filters, remove one before adding another.

## Levels

| Element | Target | Notes |
|---|---|---|
| Voice | average about -18 dBFS, peaks -10 to -6 dBFS | OBS meters show peaks, not loudness |
| Game | 6 to 10 dB under the voice | ducking can handle the loud moments |
| Music bed (static screen) | -20 to -25 LUFS, true peak -3 dBTP | already set for the three beds |
| Alert sting | peak -6 dBFS | short tail |
| Whole stream | -20 to -16 LUFS integrated, true peak at or below -1 dBTP | EBU R128 streaming range |

**dBFS** is a peak level: how close the loudest sample is to the ceiling. **LUFS** is average
perceived loudness over time. They are not interchangeable; a mix can peak at -3 dBFS and still be
too quiet on average, or too loud on average and clip on a laugh.

The EBU's streaming supplement recommends a distribution level of -20 to -16 LUFS when the platform
does not normalise, and -23 LUFS when it does. YouTube does not publish a target. The widely repeated
"-14 LUFS" is a third-party measurement, useful as a sanity check, not a platform rule.

### Measure, do not guess

Record three minutes of normal speech over the game, then:

```bash
ffmpeg -i test-recording.mkv -af ebur128=peak=true -f null -
```

Read the summary at the end: integrated loudness, loudness range, true peak. For a music file:

```bash
ffmpeg -i bed.wav -af loudnorm=print_format=json -f null -
```

Read `input_i` (integrated LUFS) and `input_tp` (true peak). If the project has a cue script, it
already does this and prints the before and after numbers.

## Game audio and ducking

- Capture game audio from the game source, not Desktop Audio, so Discord, browser tabs and
  notifications do not leak into the stream.
- Put the game 6 to 10 dB under the voice at the fader. This is the first fix; ducking is the
  second.
- **Ducking** (also called sidechain compression: the game drops when the mic is active) is a
  compressor on the game source whose control input is the microphone. In OBS, add a Compressor
  filter to the game source and set **Sidechain/Ducking Source** to the mic. OBS's documented
  starting values are ratio 32:1, threshold -36 dB, attack 100 ms, release 600 ms. Adjust by ear:
  too much pumping means raise the threshold toward -24 dB; not enough room means lower it toward
  -40 dB.
- Do not duck music with the same heavy settings as game audio. A music bed should already sit low
  enough that it does not need 15 dB of ducking.
- Discord is a separate source in the current collection. If it is mixed into Desktop Audio on
  another machine, it gets ducked with the game; that is usually acceptable, but a loud friend will
  pump the game.

## Recording

- **48 kHz everywhere**: OBS, Windows device properties and the iD14. Mismatched rates make Windows
  resample for no benefit.
- Record **MKV**, remux to MP4 after. An interrupted recording stays playable.
- **Track plan** for a stream that may become a VOD or an edit:
  - track 1: full stream mix (what the audience hears);
  - track 2: VOD track, with music sources excluded, for Twitch's VOD track feature;
  - track 3: full recording for the edit, including music.
- The track plan only works if sources are assigned to the right tracks. Check each source's
  **Audio Mixer > Tracks** checkboxes after any scene rebuild.
- Twitch's VOD track removes music from the **Twitch VOD**. It does not remove it from the live
  broadcast, from clips, or from a YouTube archive. Multitrack recording lets you remove it in the
  edit, not from the live mix.
- Set the recording encoder to AAC at 160 to 320 kb/s. 160 is enough for voice and game; 320 is
  useful only if the recording is the master for a music edit.
- Sync offset is a last resort. If audio and picture drift, measure a clap on camera and adjust once;
  do not keep nudging it per scene.

## Monitoring

- Monitor the voice through the **iD14's direct monitoring**, not through OBS. OBS monitoring adds
  latency and can create a feedback loop.
- Monitor alerts through OBS if you need to hear them; the Alert Box is already set to monitor and
  output.
- Use closed-back headphones. Open-back headphones leak into the SM7B, which is a cardioid dynamic
  but not a wall.

## Common fixes

| Symptom | First check | Then |
|---|---|---|
| Thin voice | distance, bass rolloff switch, interface gain | presence boost, +2 to +4 dB at 3 to 5 kHz |
| Boomy voice | distance, high-pass at 100 Hz | cut 200 to 400 Hz by 2 to 4 dB |
| Hiss | gain staging, denoiser | inline preamp if the preamp is maxed |
| Clipping on laughter | limiter threshold, makeup gain | lower the fader, keep true peak below -1 dBTP |
| Game drowns the voice | game fader 6 to 10 dB down | sidechain ducking on the game source |
| Echo | two audio paths (desktop plus game capture) | mute one, or capture game audio only from the game |
| Audio drifts from picture | sync offset | measure once with a clap, set it, stop |
| VOD muted | music on the VOD track | move music off track 2, or use owned music |
| Alert too loud | peak -6 dBFS, gain -5 dB | shorten the tail before lowering the level |
| Stream sounds quiet on a phone | integrated LUFS and phone speaker | check 1 to 4 kHz, not just overall level |

## Platform encoding

| Target | Codec | Bitrate | Sample rate |
|---|---|---|---|
| Twitch live | AAC-LC | 96 kb/s recommended, 160 kb/s max | any; 48 kHz fine |
| YouTube live | AAC or MP3 | 128 kb/s stereo | 44.1 kHz recommended, 48 kHz accepted |
| YouTube upload | AAC-LC | 384 kb/s stereo recommended | 48 kHz |
| Simultaneous Twitch + YouTube | AAC-LC | 160 kb/s | 48 kHz |

## Sources

- OBS Compressor filter, including sidechain: <https://obsproject.com/kb/compressor-filter>
- EBU R128 supplement 2, Loudness in Streaming: <https://tech.ebu.ch/docs/r/r128s2.pdf>
- Twitch Broadcasting Guidelines: <https://help.twitch.tv/s/article/broadcasting-guidelines>
- YouTube live encoder settings: <https://support.google.com/youtube/answer/2853702>
- YouTube upload encoding settings: <https://support.google.com/youtube/answer/1722171>
- Audient iD14 specifications: <https://audient.com/products/audio-interfaces/id14/tech-specs/>
- Shure SM7B user guide: <https://www.shure.com/en-US/docs/guide/SM7B>
