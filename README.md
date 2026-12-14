# The Record of Nephi: Chapter 1 (playable slice)

A faith-based, top-down story RPG that retells 1 Nephi 1–5, made for family play.
This first slice covers 1 Nephi 1:1–15: Nephi's record, Lehi's prayer and the pillar of fire,
and Lehi's vision, plus Lehi's house and one Jerusalem street to explore.

**Play it:** https://ickynk.github.io/BoMRPG/ (works once GitHub Pages is turned on, see
[docs/PUBLISH.md](docs/PUBLISH.md)).

## Controls
| Action | Keyboard | Gamepad |
| --- | --- | --- |
| Walk | Arrow keys or WASD | Left stick or d-pad |
| Talk / look / continue | Enter, Space or Z | A |
| Scripture journal | J | Y |
| Menu | Esc | Start |
| Back / close | Esc, X or Backspace | B |

The game saves automatically (in the browser) after each conversation and each door.
Choose **Continue** on the title screen to pick up where you left off.

## What's in the slice
1. Title, then Nephi's opening words (1 Nephi 1:1–4) on a scroll.
2. Cutscene: Lehi prays outside the city and a pillar of fire dwells on a rock (1:5–7).
3. Lehi comes home and lies on his bed. You control Nephi.
4. Sariah sends Nephi to the well (a small *flavor* errand). Talk to the townspeople.
5. Bring the water home, then go to your father: the vision of God's throne, the One
   descending, the twelve, and the book (1:8–15).
6. Lehi goes out to the people (1:18). End of the slice; you can keep exploring.

Each story scene adds an entry to the **Scripture journal**, which quotes the verses in full,
with a short family discussion question.

## Folders
| Folder | What's in it |
| --- | --- |
| `index.html` | The page the browser opens |
| `src/` | Game code (JavaScript, Phaser 4) |
| `data/` | Story text, maps, characters and journal, as plain JSON files you can edit |
| `assets/characters/` | Character sprites. Draw over these to add your own art |
| `assets/tiles/` | Map tiles (`tileset_guide.png` shows each tile's number) |
| `lib/` | Phaser 4.3.0 (MIT license), included so no install is needed |
| `tools/make_art.py` | Makes the placeholder tiles and townspeople |
| `docs/` | Step-by-step guides |

## Guides
- [docs/PUBLISH.md](docs/PUBLISH.md): turn on the GitHub Pages link, and play on your own PC.
- [docs/EDITING.md](docs/EDITING.md): change dialogue, swap in your own art, edit maps.

Scripture text: The Book of Mormon, 1 Nephi 1. Everything else (names aside) is original.
