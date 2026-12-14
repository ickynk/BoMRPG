// The Settings box (Music and Sound volume). Used by the title screen and the pause menu.
import { Audio } from './Audio.js';

const FONT = 'Georgia, "Times New Roman", serif';

export function openSettings(scene, depth = 60) {
  const { width: W, height: H } = scene.scale;
  const parts = [scene.add.rectangle(0, 0, W, H, 0x000000, 0.55).setOrigin(0).setDepth(depth)];
  const w = 620, h = 270, x = (W - w) / 2, y = (H - h) / 2;
  const g = scene.add.graphics().setDepth(depth + 1);
  g.fillGradientStyle(0x1d2a66, 0x1d2a66, 0x0a0f2e, 0x0a0f2e, 1).fillRect(x, y, w, h);
  g.lineStyle(4, 0xe8dcc0, 1).strokeRect(x, y, w, h);
  parts.push(g);
  parts.push(scene.add.text(x + 30, y + 22, 'Settings', { fontFamily: FONT, fontSize: '30px', color: '#f1dca0' }).setDepth(depth + 2));
  parts.push(scene.add.text(x + w - 30, y + h - 22, 'Up/Down: choose   Left/Right: change   Esc: close',
    { fontFamily: FONT, fontSize: '16px', color: '#c8bfa8' }).setOrigin(1, 1).setDepth(depth + 2));

  const rows = [{ kind: 'music', label: 'Music' }, { kind: 'sfx', label: 'Sound effects' }];
  rows.forEach((r, i) => {
    const ry = y + 95 + i * 60;
    r.text = scene.add.text(x + 70, ry, r.label, { fontFamily: FONT, fontSize: '24px', color: '#ffffff' }).setDepth(depth + 2);
    r.bars = [];
    for (let b = 0; b < 10; b++) {
      r.bars.push(scene.add.rectangle(x + 290 + b * 24, ry + 16, 18, 22, 0xd8b25a).setDepth(depth + 2));
    }
    r.value = scene.add.text(x + 545, ry, '', { fontFamily: FONT, fontSize: '22px', color: '#ffffff' }).setDepth(depth + 2);
    parts.push(r.text, ...r.bars, r.value);
  });
  const cur = scene.add.text(x + 40, 0, '▶', { fontFamily: FONT, fontSize: '20px', color: '#ffe680' }).setDepth(depth + 2);
  parts.push(cur);

  const panel = { index: 0 };
  const show = () => {
    rows.forEach((r, i) => {
      const v = Math.round(Audio.settings[r.kind] * 10);
      r.bars.forEach((bar, b) => bar.setFillStyle(b < v ? 0xd8b25a : 0x2a2f50));
      r.value.setText(String(v));
      r.text.setColor(i === panel.index ? '#ffe680' : '#ffffff');
    });
    cur.setY(rows[panel.index].text.y + 3);
  };
  show();

  // Returns true when the panel has closed.
  panel.update = (s) => {
    if (s.cancel || s.menu || s.confirm) {
      parts.forEach((p) => p.destroy());
      Audio.sfx('cancel');
      return true;
    }
    if (s.upPressed || s.downPressed) { panel.index = 1 - panel.index; Audio.sfx('cursor'); show(); }
    const r = rows[panel.index];
    const d = s.rightPressed ? 0.1 : s.leftPressed ? -0.1 : 0;
    if (d) {
      Audio.setVolume(r.kind, Audio.settings[r.kind] + d);
      if (r.kind === 'sfx') Audio.sfx('cursor');
      show();
    }
    return false;
  };
  return panel;
}
