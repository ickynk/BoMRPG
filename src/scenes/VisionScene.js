// Lehi's vision (1 Nephi 1:8-15), drawn over the world.
// Out of reverence, God, the One descending, the twelve and the angels are shown only as light.
import { Audio } from '../systems/Audio.js';

const ADD = () => Phaser.BlendModes.ADD;

export class VisionScene extends Phaser.Scene {
  constructor() { super('Vision'); }

  create() {
    this.layer = null;
    this.events.once('shutdown', () => { this.layer = null; });
  }

  tween(cfg) { return new Promise((r) => this.tweens.add({ ...cfg, onComplete: r })); }

  glow(x, y, scale, tint, alpha = 1) {
    const g = this.add.image(x, y, 'glow').setScale(scale).setTint(tint).setAlpha(alpha).setBlendMode(ADD());
    this.layer.add(g);
    return g;
  }

  async step(name) {
    const { width: W, height: H } = this.scale;
    const cx = W / 2;

    if (name.startsWith('dream')) return this.dream(name);
    if (name === 'start') {
      this.layer = this.add.container(0, 0);
      this.scene.get('UI').setHudVisible(false);
      const bg = this.add.graphics();
      bg.fillGradientStyle(0x050818, 0x050818, 0x1a2350, 0x1a2350, 1).fillRect(0, 0, W, H);
      this.layer.add(bg);
      for (let i = 0; i < 140; i++) {
        const s = this.glow(Phaser.Math.Between(0, W), Phaser.Math.Between(0, H), Phaser.Math.FloatBetween(0.03, 0.08), 0xffffff, 0.7);
        this.tweens.add({ targets: s, alpha: 0.15, duration: Phaser.Math.Between(700, 2200), yoyo: true, repeat: -1, delay: Phaser.Math.Between(0, 1500) });
      }
      // Lehi, seen from behind, watching.
      this.lehi = this.add.sprite(cx, H - 250, 'walk-lehi', 10).setOrigin(0.5, 1).setScale(3);
      this.layer.add(this.lehi);
      return;
    }
    if (!this.layer) return;

    if (name === 'heavens') {
      Audio.sfx('vision');
      // The heavens open: light pours down from above.
      const rays = this.add.graphics().setBlendMode(ADD()).setAlpha(0);
      rays.fillStyle(0xfff2c0, 0.05);
      for (let i = -6; i <= 6; i++) {
        const a = Math.PI / 2 + i * 0.13;
        rays.fillTriangle(cx, 60, cx + Math.cos(a - 0.04) * 1400, 60 + Math.sin(a - 0.04) * 1400, cx + Math.cos(a + 0.04) * 1400, 60 + Math.sin(a + 0.04) * 1400);
      }
      this.layer.addAt(rays, 1);
      this.rays = rays;
      this.throne = this.glow(cx, 90, 0.5, 0xfff2c0, 0);
      this.throneCore = this.glow(cx, 90, 0.3, 0xffffff, 0);
      // Numberless concourses of angels, singing and praising: rings of small lights.
      this.angels = [];
      for (let ring = 0; ring < 5; ring++) {
        const n = 24 + ring * 10;
        const rx = 200 + ring * 95, ry = 70 + ring * 34;
        for (let i = 0; i < n; i++) {
          const t = (i / n) * Math.PI * 2;
          const a = this.glow(cx + Math.cos(t) * rx, 90 + Math.sin(t) * ry, Phaser.Math.FloatBetween(0.12, 0.2), 0xfff8e0, 0);
          a.baseY = a.y;
          this.angels.push(a);
          this.tweens.add({ targets: a, y: a.baseY - 4, duration: Phaser.Math.Between(800, 1400), yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: Phaser.Math.Between(0, 900) });
        }
      }
      this.tweens.add({ targets: rays, alpha: 1, duration: 1600 });
      this.tweens.add({ targets: this.throne, alpha: 1, scale: 4, duration: 1800, ease: 'Sine.Out' });
      this.tweens.add({ targets: this.throneCore, alpha: 1, scale: 1.6, duration: 1800, ease: 'Sine.Out' });
      this.tweens.add({ targets: this.angels, alpha: 0.85, duration: 1400, delay: this.tweens.stagger(8) });
      this.tweens.add({ targets: this.throne, scale: 4.4, duration: 1500, yoyo: true, repeat: -1, delay: 1800, ease: 'Sine.InOut' });
      return;
    }

    if (name === 'descend') {
      // One descending, his luster above that of the sun at noon-day.
      this.oneHalo = this.glow(cx, 90, 0.5, 0xfff6d8, 0);
      this.one = this.glow(cx, 90, 0.3, 0xffffff, 0);
      this.tweens.add({ targets: [this.oneHalo, this.one], alpha: 1, duration: 600 });
      this.tweens.add({ targets: this.oneHalo, y: 250, scale: 3.6, duration: 2600, ease: 'Sine.InOut' });
      await this.tween({ targets: this.one, y: 250, scale: 1.6, duration: 2600, ease: 'Sine.InOut' });
      this.cameras.main.flash(400, 255, 250, 230);
      this.tweens.add({ targets: this.oneHalo, scale: 4, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      return;
    }

    if (name === 'twelve') {
      // Twelve others following, brighter than the stars.
      this.twelve = [];
      for (let i = 0; i < 12; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const k = Math.floor(i / 2) + 1;
        const g = this.glow(cx, 90, 0.2, 0xe8f0ff, 0);
        this.twelve.push(g);
        this.tweens.add({ targets: g, alpha: 1, x: cx + side * k * 55, y: 250 - 20 - k * 22, scale: 0.7, duration: 2000, delay: i * 120, ease: 'Sine.Out' });
      }
      await new Promise((r) => this.time.delayedCall(2000 + 12 * 120, r));
      return;
    }

    if (name === 'forth') {
      // They go forth upon the face of the earth; the first comes and stands before Lehi.
      this.twelve.forEach((g, i) => {
        const side = i % 2 === 0 ? -1 : 1;
        this.tweens.add({ targets: g, x: cx + side * (700 + i * 20), y: H - 60 - (i % 6) * 40, alpha: 0.2, duration: 2400, ease: 'Sine.In' });
      });
      this.tweens.add({ targets: this.oneHalo, y: 215, duration: 2400, ease: 'Sine.InOut' });
      await this.tween({ targets: this.one, y: 215, duration: 2400, ease: 'Sine.InOut' });
      // ...and gives him a book.
      this.book = this.add.image(cx, 240, 'book').setScale(0).setDepth(5);
      this.bookGlow = this.glow(cx, 250, 0.3, 0xffd870, 0);
      this.layer.add(this.book);
      this.tweens.add({ targets: this.book, scale: 3, duration: 800, ease: 'Back.Out' });
      this.tweens.add({ targets: this.bookGlow, alpha: 0.8, scale: 2.4, duration: 900 });
      await this.tween({ targets: [this.book, this.bookGlow], y: 300, duration: 1400, delay: 700, ease: 'Sine.InOut' });
      return;
    }

    if (name === 'read') {
      // As he read, he was filled with the Spirit of the Lord.
      const warm = this.add.rectangle(0, 0, W, H, 0xffd890, 0).setOrigin(0).setBlendMode(ADD());
      this.layer.add(warm);
      this.tweens.add({ targets: warm, alpha: 0.18, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      this.tweens.add({ targets: this.bookGlow, scale: 3.2, duration: 900, yoyo: true, repeat: -1 });
      this.lehiGlow = this.glow(this.lehi.x, this.lehi.y - 80, 0.5, 0xfff0b0, 0);
      this.tweens.add({ targets: this.lehiGlow, alpha: 0.7, scale: 3, duration: 1500 });
      return;
    }

    if (name === 'praise') {
      this.tweens.add({ targets: this.angels, alpha: 1, scale: '*=1.3', duration: 900, yoyo: true, repeat: 2 });
      return;
    }

    if (name === 'end') {
      this.tweens.killAll();
      this.layer.destroy(true);
      this.layer = null;
      this.scene.get('UI').setHudVisible(true);
    }
  }

  // ---------- Lehi's dream (1 Nephi 8), a cutscene with narration ----------
  // The man in the white robe is shown only as light. The scene is drawn in the top part
  // of the screen so the narration can sit at the bottom.
  person(key, x, y, dir = 'right', scale = 2) {
    const f = { down: 1, left: 4, right: 7, up: 10 }[dir];
    const s = this.add.sprite(x, y, 'walk-' + key, f).setOrigin(0.5, 1).setScale(scale);
    s.charKey = key;
    this.layer.add(s);
    return s;
  }

  walkTo(s, x, y, ms) {
    const dir = Math.abs(x - s.x) > Math.abs(y - s.y) ? (x > s.x ? 'right' : 'left') : (y > s.y ? 'down' : 'up');
    if (this.anims.exists(`${s.charKey}-walk-${dir}`)) s.anims.play(`${s.charKey}-walk-${dir}`, true);
    return this.tween({ targets: s, x, y, duration: ms, onComplete: () => { s.anims.stop(); s.setFrame({ down: 1, left: 4, right: 7, up: 10 }[dir]); } });
  }

  async dream(name) {
    const { width: W, height: H } = this.scale;
    const D = this.dreamState || (this.dreamState = {});
    const RIVER_Y = 236, ROD_Y = 268, TREE = { x: 1070, y: 330 };

    if (name === 'dreamStart') {
      // A dark and dreary wilderness (8:4).
      this.layer = this.add.container(0, 0);
      this.scene.get('UI').setHudVisible(false);
      const bg = this.add.graphics();
      bg.fillGradientStyle(0x14121a, 0x14121a, 0x2a2420, 0x2a2420, 1).fillRect(0, 0, W, H);
      this.layer.add(bg);
      D.dark = bg;
      D.lehi = this.person('lehi', W / 2, 420, 'up', 3);
      return;
    }
    if (!this.layer) return;

    if (name === 'dreamGuide') {
      // A man dressed in a white robe (8:5-6), shown as light.
      D.guide = this.glow(W / 2, 250, 0.3, 0xffffff, 0);
      D.guideHalo = this.glow(W / 2, 250, 0.6, 0xf4f0ff, 0);
      this.tweens.add({ targets: [D.guide, D.guideHalo], alpha: 0.9, duration: 1200 });
      this.tweens.add({ targets: D.guideHalo, scale: 2.4, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      Audio.sfx('vision');
      return;
    }

    if (name === 'dreamWaste') {
      // A dark and dreary waste, many hours in darkness (8:7-8).
      this.tweens.add({ targets: [D.guide, D.guideHalo], alpha: 0, duration: 1600 });
      const night = this.add.rectangle(0, 0, W, H, 0x000000, 0).setOrigin(0);
      this.layer.add(night);
      D.night = night;
      await this.tween({ targets: night, fillAlpha: 0.75, duration: 1800 });
      D.lehi.setFrame(1);
      return;
    }

    if (name === 'dreamField') {
      // After he prayed: a large and spacious field (8:9), and the tree (8:10).
      D.lehi.destroy();
      const g = this.add.graphics();
      g.fillGradientStyle(0x6a9ad8, 0x6a9ad8, 0xbcd8f0, 0xbcd8f0, 1).fillRect(0, 0, W, 170);
      g.fillStyle(0x5f8a3e, 1).fillRect(0, 170, W, H - 170);
      for (let i = 0; i < 120; i++) g.fillStyle(0x6e9a48, 1).fillRect(Phaser.Math.Between(0, W), Phaser.Math.Between(180, H), 6, 2);
      this.layer.addAt(g, 1);
      D.field = g;
      // The tree.
      const t = this.add.graphics();
      t.fillStyle(0x6a4a2a, 1).fillRect(TREE.x - 12, TREE.y - 110, 24, 110);
      t.fillStyle(0x3f7a34, 1).fillCircle(TREE.x, TREE.y - 150, 78).fillCircle(TREE.x - 60, TREE.y - 120, 50).fillCircle(TREE.x + 60, TREE.y - 120, 50);
      t.fillStyle(0x4f8f40, 1).fillCircle(TREE.x - 20, TREE.y - 170, 46);
      this.layer.add(t);
      D.treeGlow = this.glow(TREE.x, TREE.y - 140, 1.2, 0xfffbe8, 0);
      D.fruit = [];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const r = 30 + (i % 3) * 18;
        const f = this.glow(TREE.x + Math.cos(a) * r * 1.3, TREE.y - 150 + Math.sin(a) * r, 0.14, 0xffffff, 0);
        D.fruit.push(f);
      }
      D.lehi = this.person('lehi', TREE.x - 70, TREE.y + 60, 'right');
      this.tweens.add({ targets: D.night, fillAlpha: 0, duration: 1800 });
      this.tweens.add({ targets: D.treeGlow, alpha: 0.5, duration: 2000 });
      this.tweens.add({ targets: D.fruit, alpha: 1, duration: 1400, delay: this.tweens.stagger(80) });
      this.tweens.add({ targets: D.treeGlow, scale: 1.4, duration: 1600, yoyo: true, repeat: -1, delay: 2000, ease: 'Sine.InOut' });
      await new Promise((r) => this.time.delayedCall(1800, r));
      return;
    }

    if (name === 'dreamFruit') {
      // He partook: most sweet, filled with joy (8:11-12).
      await this.walkTo(D.lehi, TREE.x - 30, TREE.y + 40, 900);
      const j = this.glow(D.lehi.x, D.lehi.y - 50, 0.3, 0xfff0b0, 0);
      await this.tween({ targets: j, alpha: 0.9, scale: 1.6, duration: 900, yoyo: true });
      j.destroy();
      return;
    }

    if (name === 'dreamRiver') {
      // A river of water near the tree, with its head a little way off (8:13-14).
      const r = this.add.graphics();
      r.fillStyle(0x3f78c0, 1).fillRect(140, RIVER_Y - 16, W - 140, 32);
      r.fillStyle(0x6aa0e0, 1).fillRect(140, RIVER_Y - 6, W - 140, 4);
      r.fillStyle(0x3f78c0, 1).fillCircle(140, RIVER_Y, 26);
      r.setAlpha(0);
      this.layer.addAt(r, 2);
      D.river = r;
      await this.tween({ targets: r, alpha: 1, duration: 1200 });
      // At the head: Sariah, Sam and Nephi, not knowing whither to go (8:14).
      D.sariah = this.person('sariah', 150, 330, 'right');
      D.sam = this.person('sam', 200, 330, 'right');
      D.nephi = this.person('nephi', 250, 330, 'right');
      return;
    }

    if (name === 'dreamFamily') {
      // He beckoned; they came and partook (8:15-16).
      D.lehi.setFrame(4);
      await Promise.all([
        this.walkTo(D.sariah, TREE.x - 160, TREE.y + 60, 3000),
        this.walkTo(D.sam, TREE.x - 120, TREE.y + 80, 3100),
        this.walkTo(D.nephi, TREE.x - 80, TREE.y + 90, 3200),
      ]);
      for (const p of [D.sariah, D.sam, D.nephi]) {
        const j = this.glow(p.x, p.y - 50, 0.2, 0xfff0b0, 0);
        this.tweens.add({ targets: j, alpha: 0.8, scale: 1.2, duration: 700, yoyo: true, onComplete: () => j.destroy() });
      }
      return;
    }

    if (name === 'dreamBrothers') {
      // Laman and Lemuel at the head of the river would not come (8:17-18).
      D.laman = this.person('laman', 150, 340, 'right');
      D.lemuel = this.person('lemuel', 200, 345, 'right');
      D.laman.setAlpha(0); D.lemuel.setAlpha(0);
      await this.tween({ targets: [D.laman, D.lemuel], alpha: 1, duration: 900 });
      await new Promise((r) => this.time.delayedCall(800, r));
      D.laman.setFrame(4); D.lemuel.setFrame(4);
      return;
    }

    if (name === 'dreamRod') {
      // A rod of iron along the bank, and a strait and narrow path beside it (8:19-20).
      const g = this.add.graphics();
      g.fillStyle(0xb8a888, 1).fillRect(170, ROD_Y + 6, TREE.x - 170, 14);
      g.fillStyle(0x50565e, 1).fillRect(170, ROD_Y - 3, TREE.x - 200, 6);
      g.fillStyle(0x8a929c, 1).fillRect(170, ROD_Y - 3, TREE.x - 200, 2);
      for (let x = 190; x < TREE.x - 40; x += 60) g.fillStyle(0x50565e, 1).fillRect(x, ROD_Y, 4, 14);
      g.setAlpha(0);
      this.layer.addAt(g, 3);
      D.rod = g;
      await this.tween({ targets: g, alpha: 1, duration: 1400 });
      return;
    }

    if (name === 'dreamCrowds') {
      // Numberless concourses pressing forward to the path (8:21-22).
      const folk = ['townsman', 'townswoman', 'merchant', 'elder', 'guard', 'servant'];
      D.crowd = [];
      for (let i = 0; i < 16; i++) {
        const p = this.person(folk[i % folk.length], Phaser.Math.Between(20, 140), Phaser.Math.Between(320, 470), 'right', 1.5);
        p.setAlpha(0);
        D.crowd.push(p);
      }
      await this.tween({ targets: D.crowd, alpha: 1, duration: 900 });
      await Promise.all(D.crowd.map((p, i) => this.walkTo(p, 200 + (i % 8) * 26, ROD_Y + 30 + Math.floor(i / 8) * 18, 1600 + i * 60)));
      return;
    }

    if (name === 'dreamMist') {
      // A mist of darkness: those in the path lose their way (8:23).
      D.mist = [];
      for (let i = 0; i < 14; i++) {
        const m = this.add.image(320 + i * 40, 230 + (i % 3) * 50, 'glow').setScale(4, 2.4).setTint(0x2a2a34).setAlpha(0);
        this.layer.add(m);
        D.mist.push(m);
        this.tweens.add({ targets: m, x: m.x + 30, duration: 2400, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      }
      await this.tween({ targets: D.mist, alpha: 0.85, duration: 1600 });
      const lost = D.crowd.filter((_, i) => i % 2 === 0);
      await Promise.all(lost.map((p, i) => this.walkTo(p, 360 + i * 30, 420 + (i % 3) * 30, 2200).then(() => this.tween({ targets: p, alpha: 0, duration: 700 }))));
      return;
    }

    if (name === 'dreamHold') {
      // Others caught hold of the rod and pressed forward to the tree (8:24).
      const hold = D.crowd.filter((_, i) => i % 2 === 1);
      D.hold = hold;
      await Promise.all(hold.map((p, i) => this.walkTo(p, 220 + i * 6, ROD_Y + 8, 500).then(() => this.walkTo(p, TREE.x - 260 + i * 22, ROD_Y + 30 + (i % 2) * 20, 3600 + i * 100))));
      return;
    }

    if (name === 'dreamBuilding') {
      // A great and spacious building, as it were in the air, across the river (8:26-27).
      const b = this.add.graphics();
      const bx = 330, by = 30, bw = 380, bh = 150;
      b.fillStyle(0xd8cdb8, 1).fillRect(bx, by, bw, bh);
      b.fillStyle(0xb8ab92, 1).fillRect(bx - 12, by - 10, bw + 24, 14);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) b.fillStyle(0xffe6a0, 1).fillRect(bx + 18 + c * 45, by + 22 + r * 42, 22, 26);
      b.setAlpha(0);
      this.layer.add(b);
      D.building = b;
      D.buildingGlow = this.glow(bx + bw / 2, by + bh / 2, 2.4, 0xffe6a0, 0);
      await this.tween({ targets: [b, D.buildingGlow], alpha: (t) => (t === b ? 1 : 0.25), duration: 1400 });
      this.tweens.add({ targets: b, y: 6, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      return;
    }

    if (name === 'dreamAshamed') {
      // Some who tasted were ashamed of the scoffing and fell away (8:28).
      const away = D.hold.slice(0, 3);
      await Promise.all(away.map((p, i) => this.walkTo(p, 420 + i * 60, 200, 2200).then(() => this.tween({ targets: p, alpha: 0, duration: 700 }))));
      return;
    }

    if (name === 'dreamEnd') {
      this.dreamState = null;
      return this.step('end');
    }
  }
}
