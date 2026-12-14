# Music and sound effects

The game plays music and sound effects listed in `data/audio.json`. Every file already has a
simple **placeholder** (made by `tools/make_audio.py`), so you can hear where each one plays.
Replace the placeholders with your own files whenever you like.

## What file type to use

| | Best format | Why |
| --- | --- | --- |
| **Music** | **OGG** (Ogg Vorbis), quality about 5 (≈160 kbps), 44.1 kHz, stereo | Loops with no gap. MP3 adds a tiny silence at the start, so loops "hiccup". |
| **Sound effects** | **OGG** | Small and quick to load. Short **WAV** files also work (see below). |
| Fallback (optional) | **MP3** with the same name | Only used if a browser can't play OGG (very old Safari). Chrome, Edge and Firefox on Windows all play OGG. |

Tips:
- Music: make the end flow back into the start so it loops smoothly. 1–3 minutes is plenty.
  The `victory` tune is short (2–5 seconds) and does not loop.
- Sound effects: keep them short (under 1 second for menu sounds) and trim the silence at the start.
- Keep files small: under about 3 MB per music track helps the game start quickly.

### How to make an OGG
- **Audacity** (free, https://www.audacityteam.org): open your file, then **File > Export Audio**,
  choose **Ogg Vorbis Files**, set Quality to 5, and save it with the name from the table below.
- Many music sites (and tools like BeepBox, https://www.beepbox.co) can export WAV; open the WAV
  in Audacity and export as OGG.
- Only use music and sounds you made yourself or have permission to use (for example free
  sounds marked CC0 on https://freesound.org or https://opengameart.org).

## Step by step: replace a sound

1. Find the sound in the tables below, for example `assets/audio/music/home.ogg`.
2. Name your file exactly the same: `home.ogg` (all lowercase).
3. On GitHub, open the folder `assets/audio/music/` in the BoMRPG repo.
4. Click **Add file > Upload files**, drag your `home.ogg` in, and click **Commit changes**.
   It replaces the placeholder.
5. Wait about 2 minutes, open the game link, and press **Ctrl+F5** to load it fresh.

(Optional MP3 fallback: upload `home.mp3` to the same folder too. Nothing else to change.)

### Using a WAV (or MP3 only) instead
Open `data/audio.json`, find the sound, and put the full file name with its extension in `file`:

```json
"hit": { "file": "assets/audio/sfx/hit.wav", "volume": 0.7, "use": "An attack lands" },
```

Then upload `hit.wav` to `assets/audio/sfx/`.

### Making one sound louder or quieter
Change its `volume` in `data/audio.json` (0 = silent, 1 = full). Players can also change overall
Music and Sound volume in **Settings** (title screen, or Esc > Settings in the game).

## Music tracks (`assets/audio/music/`)

| File | Plays during |
| --- | --- |
| `title.ogg` | Title screen |
| `home.ogg` | Lehi's house |
| `city.ogg` | Jerusalem streets |
| `sacred.ogg` | Opening narration, Lehi's prayer, Lehi's vision |
| `wilderness.ogg` | Traveling in the wilderness |
| `camp.ogg` | Valley of Lemuel camp |
| `battle.ogg` | Battles |
| `victory.ogg` | Short tune after winning (does not loop) |
| `temptation.ogg` | Temptation battles (Nephi alone against the darkness) |

## Sound effects (`assets/audio/sfx/`)

| File | Plays when |
| --- | --- |
| `cursor.ogg` | Moving the menu cursor |
| `confirm.ogg` | Choosing a menu item |
| `cancel.ogg` | Backing out of a menu |
| `text_next.ogg` | Turning a page of dialogue |
| `door.ogg` | Going through a door |
| `journal.ogg` | New Scripture journal entry |
| `item.ogg` | Picking something up (water, packing) |
| `save.ogg` | Resting at the tent |
| `heal.ogg` | Healing (Mend, items, the spring) |
| `encounter.ogg` | A battle starts |
| `attack.ogg` | Someone swings or lunges |
| `hit.ogg` | An attack lands |
| `enemy_down.ogg` | An enemy is defeated |
| `party_down.ogg` | A family member can't go on |
| `skill.ogg` | Using a skill |
| `defend.ogg` | Defending |
| `murmur.ogg` | Laman or Lemuel refuses to act |
| `level_up.ogg` | Someone reaches a new level |
| `pillar.ogg` | The pillar of fire |
| `vision.ogg` | The heavens open in Lehi's vision |
| `whisper.ogg` | The darkness whispers a temptation |
| `dart.ogg` | A fiery dart flies at Nephi |

## Adding a brand-new sound or track

1. Add a line to `data/audio.json` under `music` or `sfx`, with a new name and file path.
2. Upload the file.
3. Use it:
   - **Music for a whole map:** set `"music": "yourname"` near the top of that map's file in
     `data/maps/`.
   - **Music in a story scene:** add the step `{ "music": "yourname" }` to the script. Use
     `{ "music": "map" }` to go back to the map's music, or `{ "music": "none" }` for silence.
   - **A sound effect in a story scene:** add the step `{ "sfx": "yourname" }`.

If a file is missing or can't be played, the game just skips that sound and keeps going.
