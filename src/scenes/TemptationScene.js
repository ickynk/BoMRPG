// Temptation battles: Nephi alone against a faceless darkness, at the key faith decisions.
// These are SYMBOLIC (Satan is not named in 1 Nephi 1-5). Each whisper echoes a doubt from the text,
// and Nephi answers with a truth he knows. Strong answers drive the darkness back; doubts let the
// "fiery darts" through. Only the final choice (praying, or "I will go and do") drives it away.
// There is no losing: if Nephi's heart gives out, the final choice is offered at once.
// All words live in data/temptation.json.
import { Controls } from '../systems/Controls.js';
import { State } from '../systems/State.js';
import { FONT } from './TitleScene.js';
import { Audio } from '../systems/Audio.js';

const ADD = () => Phaser.BlendModes.ADD;
const NEPHI = { x: 930, y: 470 };
const SHADOW = { x: 360, y: 300 };

export class TemptationScene extends Phaser.Scene {
  constructor() { super('Temptation'); }

  init(data) {
    this.battleId = data.id;
    this.onDone = data.onDone || (() => {});
  }

  create() {
    const T = this.cache.json.get('temptation');
    this.S = T.settings;
    this.D = T.battles[this.battleId];
    this.controls = new Controls(this);
    this.mode = 'intro';
    this.finished = false;
    this.menu = null;
    this.heart = this.S.heart;
    this.dark = 100;
    this.queue = this.D.rounds.map((r) => ({ ...r }));
    this.parts = [];

    this.drawBackground();
    this.drawShadow();
    this.nephi = this.add.sprite(NEPHI.x, NEPHI.y, 'battle-nephi', 0).setScale(3).setOrigin(0.5, 1).setDepth(500);
    this.buildUi();
    Audio.playMusic('temptation', 600);
    this.cameras.main.fadeIn(700, 0, 0, 0);
    this.run();
  }

  // ---------- drawing ----------
  drawBackground() {
    const { width: W, height: H } = this.scale;
    const g = this.add.graphics().setDepth(-10);
    g.fillGradientStyle(0x0b0a1e, 0x0b0a1e, 0x3a2440, 0x3a2440, 1).fillRect(0, 0, W, 420);
    g.fillStyle(0x1a1424, 1);
    g.fillEllipse(220, 430, 700, 140);
    g.fillEllipse(980, 420, 820, 120);
    g.fillStyle(0x2a2030, 1).fillRect(0, 420, W, H - 420);
    for (let i = 0; i < 90; i++) {
      const s = this.add.image(Phaser.Math.Between(0, W), Phaser.Math.Between(0, 360), 'glow')
        .setScale(Phaser.Math.FloatBetween(0.02, 0.05)).setAlpha(0.6).setBlendMode(ADD()).setDepth(-9);
      this.tweens.add({ targets: s, alpha: 0.1, duration: Phaser.Math.Between(800, 2400), yoyo: true, repeat: -1 });
    }
    // A cold veil that lifts as the darkness is driven back.
    this.veil = this.add.rectangle(0, 0, W, H, 0x0a0614, 0.35).setOrigin(0).setDepth(400);
  }

  // The adversary is shown only as a faceless, drifting shadow.
  drawShadow() {
    this.shadow = this.add.container(SHADOW.x, SHADOW.y).setDepth(300);
    this.blobs = [];
    // A dim, cold rim of light behind it so the shadow stands out against the night.
    const rim = this.add.image(0, 0, 'glow').setTint(0x6a2a70).setScale(3.4).setAlpha(0.55).setBlendMode(ADD());
    this.shadow.add(rim);
    this.tweens.add({ targets: rim, alpha: 0.3, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    for (let i = 0; i < 9; i++) {
      const b = this.add.image(Phaser.Math.Between(-60, 60), Phaser.Math.Between(-90, 90), 'glow')
        .setTint(i % 3 === 0 ? 0x3a1030 : 0x120818).setScale(Phaser.Math.FloatBetween(1.4, 2.2)).setAlpha(0.85);
      this.shadow.add(b);
      this.blobs.push(b);
      this.tweens.add({
        targets: b, x: b.x + Phaser.Math.Between(-30, 30), y: b.y + Phaser.Math.Between(-24, 24),
        duration: Phaser.Math.Between(1400, 2600), yoyo: true, repeat: -1, ease: 'Sine.inOut',
      });
    }
    this.wisps = this.add.particles(SHADOW.x, SHADOW.y + 60, 'glow', {
      lifespan: 1600, speedY: { min: -40, max: -15 }, speedX: { min: -20, max: 20 },
      scale: { start: 0.7, end: 0 }, alpha: { start: 0.6, end: 0 }, tint: 0x150a1c,
      frequency: 90, x: { min: -80, max: 80 },
    }).setDepth(299);
  }

  buildUi() {
    const { width: W } = this.scale;
    this.titleText = this.add.text(W / 2, 22, this.D.title, { fontFamily: FONT, fontSize: '22px', color: '#d9c08a', fontStyle: 'italic' })
      .setOrigin(0.5, 0).setDepth(1000);
    // Darkness bar over the shadow, heart pips under Nephi.
    this.add.text(SHADOW.x, SHADOW.y + 170, 'Darkness', { fontFamily: FONT, fontSize: '16px', color: '#c8bfa8' }).setOrigin(0.5).setDepth(1000);
    this.add.rectangle(SHADOW.x - 120, SHADOW.y + 184, 240, 14, 0x000000, 0.7).setOrigin(0).setStrokeStyle(1, 0x6a5a3a).setDepth(1000);
    this.darkBar = this.add.rectangle(SHADOW.x - 119, SHADOW.y + 185, 238, 12, 0x6a2a6a).setOrigin(0).setDepth(1001);
    this.add.text(NEPHI.x, NEPHI.y + 16, "Nephi's heart", { fontFamily: FONT, fontSize: '16px', color: '#c8bfa8' }).setOrigin(0.5, 0).setDepth(1000);
    this.pips = [];
    for (let i = 0; i < this.S.heart; i++) {
      this.pips.push(this.add.text(NEPHI.x - (this.S.heart - 1) * 17 + i * 34, NEPHI.y + 50, '♥', {
        fontFamily: FONT, fontSize: '28px', color: '#e8786a',
      }).setOrigin(0.5).setDepth(1000));
    }
    this.refresh();
  }

  refresh() {
    this.darkBar.width = 238 * Math.max(0, this.dark) / 100;
    this.pips.forEach((p, i) => p.setColor(i < this.heart ? '#e8786a' : '#4a3a40'));
    this.shadow.setAlpha(0.35 + 0.65 * (this.dark / 100));
    this.shadow.setScale(0.7 + 0.3 * (this.dark / 100));
    this.veil.fillAlpha = 0.05 + 0.3 * (this.dark / 100);
  }

  panel(x, y, w, h, depth) {
    const g = this.add.graphics().setDepth(depth);
    g.fillGradientStyle(0x1d2a66, 0x1d2a66, 0x0a0f2e, 0x0a0f2e, 1).fillRect(x, y, w, h);
    g.lineStyle(3, 0xe8dcc0, 1).strokeRect(x, y, w, h);
    return g;
  }

  wait(ms) { return new Promise((r) => this.time.delayedCall(ms, r)); }
  tween(cfg) { return new Promise((r) => this.tweens.add({ ...cfg, onComplete: r })); }
  waitKey() { return new Promise((r) => { this.keyWait = r; }); }

  // A text box that waits for Enter. kind: 'narrate' (parchment), 'whisper' (dark), 'nephi' (blue).
  async box(text, ref, kind = 'narrate') {
    const { width: W } = this.scale;
    const styles = {
      narrate: { bg: '#f3e6c4', color: '#3a2a16', y: 92 },
      whisper: { bg: '#1a0c22', color: '#d8c4e8', y: 92 },
      nephi: { bg: '#16224e', color: '#ffffff', y: 560 },
    };
    const st = styles[kind];
    const t = this.add.text(W / 2, st.y, (kind === 'nephi' ? 'Nephi: ' : '') + text + (ref ? `\n${ref}` : ''), {
      fontFamily: FONT, fontSize: '23px', color: st.color, backgroundColor: st.bg, align: 'center', lineSpacing: 8,
      padding: { x: 18, y: 12 }, wordWrap: { width: 980 }, fontStyle: kind === 'whisper' ? 'italic' : 'normal',
    }).setOrigin(0.5, 0).setDepth(1500);
    const hint = this.add.text(W / 2 + t.width / 2, st.y + t.height + 4, 'Enter', { fontFamily: FONT, fontSize: '14px', color: '#c8bfa8' })
      .setOrigin(1, 0).setDepth(1500);
    await this.wait(250);
    await this.waitKey();
    Audio.sfx('text_next');
    t.destroy();
    hint.destroy();
  }

  // ---------- the battle ----------
  async run() {
    await this.wait(800);
    await this.box(this.D.intro, null, 'narrate');
    await this.box(this.D.note, null, 'narrate');
    while (this.queue.length && this.heart > 0) {
      const r = this.queue.shift();
      await this.round(r);
    }
    if (this.heart <= 0) await this.box('Nephi is weak. But even now, he can turn to the Lord.', null, 'narrate');
    await this.finalRound();
  }

  async round(r) {
    await this.pulse();
    await this.box(r.whisper, r.ref, 'whisper');
    const answers = Phaser.Utils.Array.Shuffle([...r.answers]);
    const a = await this.choose(answers.map((x) => ({ label: x.text, value: x })), 'How does Nephi answer?');
    await this.box(a.text, a.ref, 'nephi');
    if (a.kind === 'strong') {
      await this.light(1);
      this.dark = Math.max(this.S.floor, this.dark - this.S.strong);
      this.refresh();
      await this.box('The darts break against the light. The darkness falls back.', null, 'narrate');
    } else if (a.kind === 'truth') {
      await this.darts(1);
      this.dark = Math.max(this.S.floor, this.dark - this.S.truth);
      this.refresh();
      await this.box('A true answer. The darkness wavers, but one dart gets through.', null, 'narrate');
    } else {
      await this.darts(3);
      this.dark = Math.min(100, this.dark - this.S.doubt);
      this.refresh();
      this.queue.push(r); // the same doubt will come again
      await this.box('Nephi wavers, and the darts strike his heart. The whisper will return.', null, 'narrate');
    }
  }

  async finalRound() {
    const F = this.D.final;
    for (;;) {
      await this.pulse();
      await this.box(F.whisper, F.ref, 'whisper');
      const pick = await this.choose([
        { label: F.answer.label, value: 'answer', glow: true },
        { label: F.alone.label, value: 'alone' },
      ], 'What will Nephi do?');
      if (pick === 'answer') break;
      await this.box(F.alone.text, null, 'narrate');
    }
    await this.box(F.answer.text, F.answer.ref, 'nephi');
    await this.victory();
  }

  // ---------- choosing ----------
  choose(items, title) {
    return new Promise((resolve) => {
      const { width: W } = this.scale;
      const x = 140, w = W - 280;
      const texts = [];
      let y = 0;
      const lineGap = 14;
      // Measure first so the panel fits the choices.
      for (const it of items) {
        const t = this.add.text(x + 56, 0, it.label, {
          fontFamily: FONT, fontSize: '22px', color: '#ffffff', wordWrap: { width: w - 90 }, lineSpacing: 4,
        }).setDepth(1602);
        texts.push(t);
        y += t.height + lineGap;
      }
      const h = y + 46;
      const top = 700 - h;
      const parts = [this.panel(x, top, w, h, 1600), this.add.text(x + 18, top + 8, title, { fontFamily: FONT, fontSize: '15px', color: '#c8bfa8' }).setDepth(1602)];
      let cy = top + 36;
      texts.forEach((t) => { t.setY(cy); cy += t.height + lineGap; });
      const cur = this.add.text(x + 22, 0, '▶', { fontFamily: FONT, fontSize: '20px', color: '#ffe680' }).setDepth(1602);
      parts.push(...texts, cur);
      items.forEach((it, i) => {
        if (it.glow) {
          const g = this.add.rectangle(x + 8, texts[i].y - 6, w - 16, texts[i].height + 12, 0xfff0b0, 0.12).setOrigin(0).setDepth(1601);
          this.tweens.add({ targets: g, fillAlpha: 0.3, duration: 700, yoyo: true, repeat: -1 });
          parts.push(g);
        }
      });
      const m = {
        index: 0, items, texts,
        show: () => {
          texts.forEach((t, i) => t.setColor(i === m.index ? '#ffe680' : '#ffffff'));
          cur.setY(texts[m.index].y + 2);
        },
        done: (v) => { parts.forEach((p) => p.destroy()); this.menu = null; resolve(v); },
      };
      m.show();
      this.time.delayedCall(200, () => { this.menu = m; });
    });
  }

  // ---------- effects ----------
  async pulse() {
    Audio.sfx('whisper');
    this.cameras.main.shake(400, 0.002);
    await this.tween({ targets: this.shadow, scale: this.shadow.scale * 1.12, duration: 350, yoyo: true });
  }

  async darts(n) {
    for (let i = 0; i < n; i++) {
      const d = this.add.image(SHADOW.x + 60, SHADOW.y + Phaser.Math.Between(-40, 40), 'glow')
        .setTint(0xff7a30).setScale(0.35, 0.12).setBlendMode(ADD()).setDepth(600);
      const tx = NEPHI.x, ty = NEPHI.y - 90 + Phaser.Math.Between(-20, 20);
      d.setRotation(Math.atan2(ty - d.y, tx - d.x));
      Audio.sfx('dart');
      await this.tween({ targets: d, x: tx, y: ty, duration: 380, ease: 'Quad.in' });
      d.destroy();
      this.heart = Math.max(0, this.heart - 1);
      Audio.sfx('hit');
      this.nephi.setFrame(3).setTint(0xff9090);
      this.cameras.main.shake(140, 0.004);
      this.refresh();
      await this.wait(240);
      this.nephi.clearTint().setFrame(0);
    }
  }

  async light(strength) {
    Audio.sfx('skill');
    const g = this.add.image(NEPHI.x, NEPHI.y - 90, 'glow').setTint(0xfff0b0).setBlendMode(ADD()).setScale(0.6).setAlpha(0.9).setDepth(700);
    this.nephi.setFrame(1);
    // Darts fly, but break against the light.
    for (let i = 0; i < 2; i++) {
      const d = this.add.image(SHADOW.x + 60, SHADOW.y + Phaser.Math.Between(-40, 40), 'glow')
        .setTint(0xff7a30).setScale(0.35, 0.12).setBlendMode(ADD()).setDepth(600);
      d.setRotation(Math.atan2(NEPHI.y - 90 - d.y, NEPHI.x - 140 - d.x));
      Audio.sfx('dart');
      await this.tween({ targets: d, x: NEPHI.x - 140, y: NEPHI.y - 90, duration: 380, ease: 'Quad.in' });
      d.destroy();
      this.burst(NEPHI.x - 140, NEPHI.y - 90, 0xffe6a0);
    }
    await this.tween({ targets: g, scale: 2.4 * strength, alpha: 0, duration: 800 });
    g.destroy();
    this.nephi.setFrame(0);
  }

  burst(x, y, tint) {
    const b = this.add.image(x, y, 'glow').setTint(tint).setBlendMode(ADD()).setScale(0.2).setDepth(650);
    this.tweens.add({ targets: b, scale: 0.9, alpha: 0, duration: 400, onComplete: () => b.destroy() });
  }

  async victory() {
    const { width: W, height: H } = this.scale;
    // Light from above, shown only as light.
    Audio.sfx('vision');
    this.nephi.setFrame(1);
    const beam = this.add.image(NEPHI.x, 0, 'glow').setOrigin(0.5, 0).setTint(0xfff2c0).setBlendMode(ADD()).setScale(1.4, 0).setAlpha(0.9).setDepth(800);
    await this.tween({ targets: beam, scaleY: 6, duration: 900, ease: 'Quad.out' });
    this.cameras.main.flash(700, 255, 240, 200);
    this.wisps.stop();
    this.tweens.add({ targets: this.veil, fillAlpha: 0, duration: 1200 });
    await this.tween({ targets: this.shadow, alpha: 0, scale: 0.2, duration: 1400, ease: 'Quad.in' });
    this.dark = 0;
    this.darkBar.width = 0;
    this.heart = this.S.heart;
    this.refresh();
    this.shadow.setAlpha(0);
    const warm = this.add.rectangle(0, 0, W, H, 0xffe8b0, 0).setOrigin(0).setDepth(390);
    this.tweens.add({ targets: warm, fillAlpha: 0.18, duration: 1200 });
    if (this.D.learn) State.set(this.D.learn);
    Audio.sfx('level_up');
    await this.box(this.D.victory, null, 'narrate');
    this.finish();
  }

  finish() {
    if (this.finished) return;
    this.finished = true;
    this.cameras.main.fadeOut(600, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      const done = this.onDone;
      this.scene.stop();
      done({ won: true });
    });
  }

  // ---------- each frame ----------
  update() {
    const s = this.controls.update();
    if (this.menu) {
      const m = this.menu;
      if (s.upPressed) { m.index = (m.index + m.items.length - 1) % m.items.length; m.show(); Audio.sfx('cursor'); }
      if (s.downPressed) { m.index = (m.index + 1) % m.items.length; m.show(); Audio.sfx('cursor'); }
      if (s.confirm) { Audio.sfx('confirm'); m.done(m.items[m.index].value); }
      return;
    }
    if (this.keyWait && (s.confirm || s.cancel)) {
      const r = this.keyWait;
      this.keyWait = null;
      r();
    }
  }
}
