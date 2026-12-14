# Character art templates

Each character folder has placeholder art the game can use right away. Draw your final art over it.

## Files per character
| File | Size (px) | Frames |
| --- | --- | --- |
| `<name>_walk.png` | 96 x 192 | 3 columns (step left, stand, step right) x 4 rows (down, left, right, up), each 32 x 48 |
| `<name>_battle.png` (party only: Nephi, Sam, Laman, Lemuel) | 256 x 64 | 4 frames, each 64 x 64: idle, ready, act, hurt. Facing LEFT. |
| `<name>_portrait.png` | 288 x 96 | 3 faces, each 96 x 96: calm, happy, worried |

The `_guide.png` files are enlarged copies with grid lines and labels. Use them as a reference only. Do not edit them; the game never loads them.

## How to draw over a template (step by step)
1. Open `<name>_walk.png` (the plain one, not `_guide`) in a pixel-art editor: Piskel (free, in your browser at piskelapp.com), LibreSprite (free), or Aseprite.
2. In the editor, set the grid to the frame size (32 x 48 for walk, 64 x 64 for battle, 96 x 96 for portraits) so you can see each frame.
3. Add a new layer above the placeholder and draw your character on it, frame by frame.
4. Keep the feet on the same line in every walk frame (bottom center), so the character doesn't bounce.
5. Hide or delete the placeholder layer, keep the background transparent, and export as PNG.
6. Save it with the exact same file name and size, replacing the placeholder.
7. Do not change the canvas size. If the sizes or names change, the game won't line up the frames.

Tip: the game shows these at 2x size with crisp pixels, so small details matter less than clear shapes and colors.
