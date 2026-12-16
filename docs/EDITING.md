# Editing the game

All story text, maps and characters live in plain text files in `data/`. You can edit them
right on GitHub (open the file, click the pencil icon, make the change, click
**Commit changes**) or in any text editor. After a change is on `main`, the Pages link
updates in a minute or two.

**JSON rules (the file format):** keep the quotes `"..."` around text, put a comma between
items, and don't leave a comma after the last item in a list. If the game shows only a
black screen after an edit, a comma or quote is usually missing. Paste the file into
https://jsonlint.com to find the line.

## 1. Swap in your own character art

1. Open `assets/characters/<name>/`, for example `assets/characters/nephi/`.
2. Draw over the plain PNG (not the `_guide` one). The steps and sizes are in
   [assets/characters/README.md](../assets/characters/README.md).
3. Save it with the **same file name and size**, replacing the old file.
4. On GitHub: open the folder, click **Add file > Upload files**, drag your PNG in, and click
   **Commit changes**. It replaces the file with the same name.

Townspeople (`assets/characters/townsfolk/`) are recolored copies of Nephi's template, so you
can draw over them the same way. Map tiles are in `assets/tiles/tileset.png` (32 x 32 each);
`tileset_guide.png` shows each tile's number. Don't run `tools/make_art.py` after drawing your
own tiles or townspeople, because it overwrites them.

## 2. Change what someone says

Open `data/scripts.json` and find the line, for example:

```json
"sam": [
  { "say": "sam", "face": "worried", "text": "Father went out to pray for the people of the city. He came back trembling." }
],
```

Change the words inside `"text"`. `face` is `calm`, `happy` or `worried` (which portrait is shown).

**Scripture rule:** steps with a `"ref"` quote scripture word for word. Lines without a `ref`
are invented flavor. Flavor must never add doctrine or change events.

## 3. Script steps you can use

A script is a list of steps that run in order:

| Step | What it does |
| --- | --- |
| `{ "say": "lehi", "face": "happy", "text": "...", "ref": "1 Nephi 1:14" }` | Dialogue box with name and portrait. `ref` optional |
| `{ "narrate": "...", "ref": "1 Nephi 1:5", "pos": "bottom" }` | Parchment narration box. `pos` optional (`bottom`) |
| `{ "flag": "gotWater" }` | Remembers that something happened |
| `{ "objective": "Bring water..." }` | Changes the Goal box (use `""` to hide it) |
| `{ "journal": "lehi-vision" }` | Adds a Scripture journal entry (see `data/journal.json`) |
| `{ "fade": "out", "ms": 800, "color": "white" }` | Fades the screen out or `in` |
| `{ "wait": 1000 }` | Pauses (milliseconds; 1000 = 1 second) |
| `{ "goto": "jerusalem_city", "x": 29, "y": 39, "dir": "up" }` | Moves Nephi to another map |
| `{ "show": "lehi", "x": 9, "y": 13, "dir": "up" }` / `{ "hide": "lehi" }` | Shows or hides a character |
| `{ "walk": "lehi", "path": [[9, 6], [12, 6]] }` | Walks a character through tile positions |
| `{ "place": "player", "x": 13, "y": 3, "dir": "left" }` | Jumps a character to a tile |
| `{ "face": "lehi", "dir": "down" }` | Turns a character |
| `{ "pose": "lying", "who": "lehi", "x": 11, "y": 2 }` | `stand`, `kneel`, or `lying` (on a bed) |
| `{ "effect": "pillar", "x": 10, "y": 2 }` / `{ "effect": "pillarEnd" }` | Pillar of fire |
| `{ "effect": "tremble", "who": "lehi", "ms": 1500 }` / `{ "effect": "shake" }` | Shakes a character / the screen |
| `{ "effect": "shock", "who": ["laman", "lemuel"] }` | A flash of light and shaking on those people (1 Nephi 17:54) |
| `{ "effect": "storm" }` / `{ "effect": "stormEnd" }` | Starts / stops the storm: rain, lightning, rolling camera, dark tint (1 Nephi 18:13) |
| `{ "effect": "hop", "who": ["laman", "lemuel"], "ms": 2000 }` | Those people bob up and down (merry-making, 1 Nephi 18:9) |
| `{ "vision": "start" }` ... `"end"` | Lehi's vision steps (see `src/scenes/VisionScene.js`) |
| `{ "save": true }` | Saves the game |
| `{ "if": "flagA", "unless": "flagB", "then": [...], "else": [...] }` | Does different steps depending on flags |
| `{ "temptation": "softened" }` | Starts a Temptation battle from `data/temptation.json` (always ends in Nephi's favor) |
| `{ "effect": "light" }` / `{ "effect": "lightEnd" }` | A soft light from above on Nephi (add `"who": "lehi"` for someone else, or `"x"`/`"y"` for a tile) |
| `{ "battle": "wolfpack" }` | Starts a battle with a group from `data/battle.json` (add `"tutorial": true` for tips) |
| `{ "run": "pack_check" }` | Runs another script, then carries on |
| `{ "tile": "A", "x": 16, "y": 5 }` | Changes one map tile (here: an altar appears) |
| `{ "tint": "night" }` | Tints the screen: `night`, `evening` or `none` |
| `{ "heal": true }` | Restores everyone's Health and Faith |
| `{ "item": "bread", "count": 2 }` | Gives items |
| `{ "endSlice": true, "title": "...", "text": "..." }` | Shows an end-of-part card |
| `{ "music": "sacred" }` / `{ "music": "map" }` / `{ "music": "none" }` | Changes the music (see docs/AUDIO.md) |
| `{ "sfx": "item" }` | Plays a sound effect |

Choices: `{ "choose": [ { "label": "Frankly forgive them", "then": [] },
{ "label": "Remember what they did", "again": true, "then": [ ...steps... ] } ], "prompt": "..." }`
shows a list to pick from. An option with `"again": true` runs its steps and then shows the
choice once more (used where only one answer moves the story on).

## 4. Who says what, and when

In each map file (`data/maps/*.json`), every character has a `talk` list. The game uses the
**first** entry whose conditions match:

```json
"talk": [
  { "if": "visionDone", "script": "sam_after" },
  { "script": "sam" }
]
```

A character or object with `"if"` / `"unless"` only appears when those flags are (or are not) set.

## 5. Edit a map

Each map's `rows` is a picture made of letters; each letter is one 32 x 32 tile. The letters
are listed in `data/tiles.json` (for example `.` floor, `#` wall seen from above, `U` well).
Keep every row the same length. Positions (`x`, `y`) count tiles from 0 at the top-left
corner: `x` goes right, `y` goes down.

- `npcs`: characters on the map.
- `encounters` (optional): random battles while walking. `distance` is how far you walk
  between fights (in pixels, a random number between the two), `groups` are picked at random.
- `onEnter` (optional): a script that runs when you arrive, if its `if`/`unless` match.
- `changes` (optional): tiles that change once a flag is set (the altar in the valley).
- `respawn`: where the family wakes up after losing a battle.
- `chase` (optional): characters who run after Nephi, like Laban's servants. `char` is who
  they look like, `spawn` is where they come in (tile x, y), `speed` (Nephi walks at 110),
  `delay` in milliseconds, and `battle` is the group fought if one catches him. They find
  their way around walls and stalls, and only come in once Nephi is 5 tiles away. Add
  `if`/`unless` flags to say when the chase is on. `posts` (optional) are characters already
  standing in the streets; they join in when Nephi comes within `postRadius` tiles. A map can
  list several chases; the first whose flags match is used.
- While the flag `playingLaman` is set, you control Laman instead of Nephi. While `disguised`
  is set, Nephi wears Laban's garments (`nephi_laban`). After changing either flag in a script,
  add the step `{ "refreshPlayer": true }`.
- `tints` (optional): a tint chosen by flags, e.g. `[{ "if": "nightCity", "tint": "night" }]`.
  The first match wins; otherwise the map's `tint` is used.
- `watch` (optional): watchmen with lanterns (1 Nephi 4:5-6). `watchers` is a list of
  `{ x, y, dirs: ["left","right"], every: 2600, range: 5 }`: they turn to the next direction in
  `dirs` every `every` milliseconds, and their lantern lights `range` tiles ahead. If Nephi
  stands in the light, `script` runs. `path: { to: [x, y] }` draws the soft light that leads
  Nephi there. A list works like `chase`: the first whose flags match is used.
- `liahona` (optional): `{ "to": [x, y], "murmurEvery": 480 }` shows the Liahona once the flag
  `haveLiahona` is set. It points along the way to `to`, and grows faint when Laman and Lemuel's
  Murmur is high. Walking raises Murmur by 2 every `murmurEvery` pixels. The script step
  `{ "calm": 40 }` lowers it (used at the spring).
- Pose `fallen` lays a character on the ground (Laban, 1 Nephi 4:7). Pose `bound` kneels with cords
  (1 Nephi 7:16); it works on the player too (`"who": "player"`).
- The effect `labanDeath` is the cutscene for 1 Nephi 4:18:
  `{ "effect": "labanDeath", "who": "laban", "step": [14, 10], "bloodTile": "%" }`.
- `objects`: things you can look at (well, shelves, doors that stay shut).
- `exits`: tiles that take you to another map (`to`, `tx`, `ty`, `dir` = where you arrive).

## 6. Tune battles

Open `data/battle.json`:
- `party`: each person's starting Health (`hp`), Faith (`fp`), Strength, Spirit and Speed.
- `enemies`: each enemy's numbers and the experience (`xp`) it gives.
- `groups`: which enemies appear together. Add a new group, then add its name to a map's
  `encounters.groups` list.
- `murmur`: how fast Laman and Lemuel's Murmur rises and falls, and the lines they say.
- `levels`: experience needed per level and how much stats grow (`0.08` = 8% per level).
- `learn` (under a party member): story skills and the flag that unlocks each, for example
  `"pray": "learnedPray"`. The Temptation battle sets that flag when Nephi wins.

**Endure battles** (`endure` in `data/battle.json`): fights where the family will not strike
back, like Laman and Lemuel's rod in the cave (1 Nephi 3:28). Attack is greyed out, Nephi and
Sam never drop below 1 health, and the battle ends after `turns` enemy turns. `telegraph` is
the chance a brother raises the rod high first, so the player can Defend or Shield.
With `flee`, Attack becomes **Flee** and the battle ends when it works (it can't work before
`minTurns`, always works by `maxTurns`), like Laman escaping Laban.

**Temptation battles** live in `data/temptation.json`. Each one has an `intro`, a `note`
(shown to say it is symbolic), a list of `rounds`, and a `final` choice. In each round the
darkness says a `whisper` and you get three `answers`:
- `"strong"`: a truth that answers the whisper best. Drives the darkness back the most.
- `"truth"`: true, but weaker. Drives it back a little, and one dart gets through.
- `"doubt"`: Nephi wavers. Three darts get through, and the whisper comes back later.

`settings` holds the numbers (hearts, how far each answer pushes the darkness back, and
`floor`, how low the darkness can go before the final choice). Keep whispers marked
`"Echoes ..."` so it's clear they are not scripture, and quote any `ref` without
"See" or "Echoes" word for word.

Enemy pictures are in `assets/enemies/` (128 x 64: idle frame, then hurt frame, facing right).

## 7. Add a journal entry

Add an entry to `data/journal.json` with an `id`, `title`, `ref`, `verses` (number and text,
word for word) and optional `note` and `discuss`. Then add `{ "journal": "<id>" }` to a script.

## Decor (big pictures over the map)
A map can show big pictures, like the ship on the Bountiful shore, while flags match:

```json
"decor": [
  { "slot": "ship", "img": "ship3", "x": 22, "y": 10, "if": "shipStage3", "solid": [22, 12, 6, 2] },
  { "slot": "ship", "img": "ship1", "x": 22, "y": 10, "if": "shipStage1", "solid": [22, 12, 6, 2] }
]
```
- `img` is an image key loaded in `src/scenes/BootScene.js` (the ship pictures are `assets/fx/ship1.png` to `ship3.png`).
- `x`, `y` is the top-left tile. `solid` is `[x, y, width, height]` in tiles that can't be walked through while it shows.
- Entries with the same `slot` are checked top to bottom and only the first match shows, so put the latest stage first.
- Decor updates right away when a script sets a flag.

## Sailing and the compass
- The flag `sailing` turns the player into the small ship (`ship_small` in data/characters.json). Use `{ "refreshPlayer": true }` after setting or clearing it.
- The flag `compassStopped` makes the Liahona spin and fade (1 Nephi 18:12) until it is cleared.
- Tiles `u` (open sea you can sail on) and `x` (reef rocks) are for sea maps; `|`, `!`, `+` are the ship deck, rail and mast.

## Step triggers (walk onto a tile to start a script)
An entry in a map's `exits` with `script` instead of `to` runs that script when the player walks
onto the tile. It fires once, and again only after the player steps off and back on.
Use `if` / `unless` so it only fires when it should, for example the path to the hunting grounds:

```json
{ "x": 29, "y": 9, "script": "hunt", "if": "atShazer", "unless": "huntedTwice" }
```

