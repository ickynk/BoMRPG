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
}
