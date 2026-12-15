// Title screen: New game / Continue.
import { Controls } from '../systems/Controls.js';
import { State } from '../systems/State.js';
import { Audio } from '../systems/Audio.js';
import { openSettings } from '../systems/SettingsPanel.js';
import { Touch } from '../systems/Touch.js';

export const FONT = 'Georgia, "Times New Roman", serif';

export class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    const { width: W, height: H } = this.scale;
    this.controls = new Controls(this);
    this.starting = false;

    // Night sky with gently twinkling stars over a city-wall silhouette.
    this.add.rectangle(0, 0, W, H, 0x0b1030).setOrigin(0);
    for (let i = 0; i < 90; i++) {
      const s = this.add.image(Phaser.Math.Between(0, W), Phaser.Math.Between(0, H * 0.7), 'glow')
        .setScale(Phaser.Math.FloatBetween(0.04, 0.1)).setAlpha(0.8).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: s, alpha: 0.2, duration: Phaser.Math.Between(900, 2400), yoyo: true, repeat: -1, delay: Phaser.Math.Between(0, 2000) });
    }
    const g = this.add.graphics();
    g.fillStyle(0x151a2c, 1);
    g.fillRect(0, H - 120, W, 120);
    for (let x = 0; x < W; x += 40) g.fillRect(x, H - 140, 24, 20); // battlements
    g.fillRect(560, H - 230, 160, 110); // a tower
    for (let x = 560; x < 720; x += 32) g.fillRect(x, H - 250, 20, 20);

    this.add.text(W / 2, 170, 'The Record of Nephi', { fontFamily: FONT, fontSize: '68px', color: '#f1dca0' })
      .setOrigin(0.5).setShadow(3, 3, '#000', 4);
    this.add.text(W / 2, 245, 'Chapter 1: Jerusalem', { fontFamily: FONT, fontSize: '30px', color: '#d9cdb0', fontStyle: 'italic' }).setOrigin(0.5);
    this.add.text(W / 2, 285, 'Playable slice', { fontFamily: FONT, fontSize: '20px', color: '#9aa3c0' }).setOrigin(0.5);

    this.options = [];
    if (State.hasSave()) this.options.push({ label: 'Continue', act: () => this.start(true) });
    this.options.push({ label: 'New game', act: () => this.start(false) });
    this.options.push({ label: 'Battle test', act: () => this.battleTest() });
    this.options.push({ label: 'Settings', act: () => { this.settings = openSettings(this, 100); } });
    this.optionTexts = this.options.map((o, i) =>
      this.add.text(W / 2, 380 + i * 50, o.label, { fontFamily: FONT, fontSize: '32px', color: '#ffffff' }).setOrigin(0.5));
    this.cursor = this.add.text(0, 0, '▶', { fontFamily: FONT, fontSize: '24px', color: '#f1dca0' }).setOrigin(0.5);
    this.index = 0;
    this.refresh();

    const help = Touch.enabled
      ? 'D-pad: move     A: talk / choose     B: back     Book: Scripture journal     Menu: menu'
      : 'Arrows / WASD: move     Enter / Space: talk     J: Scripture journal     Esc: menu     Gamepad works too';
    this.add.text(W / 2, H - 40, help,
      { fontFamily: FONT, fontSize: '16px', color: '#aab0c8' }).setOrigin(0.5);

    this.input.on('pointerdown', () => { if (!this.settings) this.options[this.index].act(); });
    this.settings = null;
    Audio.playMusic('title');
    this.cameras.main.fadeIn(600, 0, 0, 0);
  }

  refresh() {
    this.optionTexts.forEach((t, i) => t.setColor(i === this.index ? '#f1dca0' : '#ffffff'));
    const t = this.optionTexts[this.index];
    this.cursor.setPosition(t.x - t.width / 2 - 30, t.y);
  }

  start(cont) {
    if (this.starting) return;
    this.starting = true;
    if (!cont) { State.reset(); State.deleteSave(); } else { State.load(); }
    this.cameras.main.fadeOut(500, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('World', { continue: cont });
      this.scene.launch('Vision');
      this.scene.launch('UI');
    });
  }

  // Jumps straight into a random fight to try out combat. Uses the saved party if there is one.
  battleTest() {
    if (this.starting) return;
    this.starting = true;
    if (!State.load()) State.reset();
    const B = this.cache.json.get('battle');
    State.ensureParty(B);
    const groups = Object.keys(B.groups);
    const group = groups[Phaser.Math.Between(0, groups.length - 1)];
    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('Battle', {
        group, tutorial: group === 'tutorial',
        onDone: () => { State.healParty(B); this.scene.start('Title'); },
      });
    });
  }

  update() {
    const s = this.controls.update();
    if (this.settings) { if (this.settings.update(s)) this.settings = null; return; }
    if (s.upPressed) { this.index = (this.index + this.options.length - 1) % this.options.length; this.refresh(); Audio.sfx('cursor'); }
    if (s.downPressed) { this.index = (this.index + 1) % this.options.length; this.refresh(); Audio.sfx('cursor'); }
    if (s.confirm && !this.starting) { Audio.sfx('confirm'); this.options[this.index].act(); }
  }
}
