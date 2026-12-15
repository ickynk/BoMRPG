// Everything drawn on top of the world: dialogue boxes, narration, goal, journal, menu, fades.
import { Controls } from '../systems/Controls.js';
import { State } from '../systems/State.js';
import { FONT } from './TitleScene.js';
import { Audio } from '../systems/Audio.js';
import { openSettings } from '../systems/SettingsPanel.js';

const MOODS = { calm: 0, happy: 1, worried: 2 };
const TYPE_SPEED = 45; // letters per second

export class UIScene extends Phaser.Scene {
  constructor() { super('UI'); }

  create() {
    const { width: W, height: H } = this.scale;
    this.W = W; this.H = H;
    this.controls = new Controls(this);
    this.journalData = this.cache.json.get('journal').entries;
    this.box = null;      // active dialogue / narration
    this.overlay = null;  // 'journal' | 'menu' | 'banner'

    // Full-screen fade (starts black; the world fades it in).
    this.fadeRect = this.add.rectangle(0, 0, W, H, 0x000000).setOrigin(0).setDepth(9).setAlpha(1);

    // Night / evening tint over the world (below boxes, above the map)
    this.tintRect = this.add.rectangle(0, 0, W, H, 0x101840, 0).setOrigin(0).setDepth(1);

    // Goal (top-left)
    this.objBg = this.add.rectangle(20, 20, 10, 10, 0x0a0f24, 0.8).setOrigin(0).setStrokeStyle(2, 0xb89a5a).setDepth(8);
    this.objText = this.add.text(36, 30, '', { fontFamily: FONT, fontSize: '20px', color: '#f3ead2', wordWrap: { width: 520 } }).setDepth(8.5);
    this.setObjective(State.objective);

    // Small hint in the corner
    this.hint = this.add.text(W - 20, H - 14, 'J: Journal   Esc: Menu', { fontFamily: FONT, fontSize: '16px', color: '#ffffff' })
      .setOrigin(1, 1).setAlpha(0.55).setDepth(8).setShadow(1, 1, '#000', 2);

    this.events.once('shutdown', () => {
      this.ready = false;
      this.box = null; this.overlay = null; this.menu = null; this.journal = null; this.banner = null; this.settingsPanel = null;
    });
    this.ready = true;
    this.game.events.emit('ui-ready');
  }

  world() { return this.scene.get('World'); }

  isBlocking() { return !!(this.box || this.overlay); }

  // ---------- fades ----------
  fade(dir, ms = 600, color) {
    if (color) this.fadeRect.setFillStyle(color === 'white' ? 0xffffff : 0x000000);
    else if (dir === 'out') this.fadeRect.setFillStyle(0x000000);
    const to = dir === 'out' ? 1 : 0;
    this.tweens.killTweensOf(this.fadeRect);
    if (!ms) { this.fadeRect.setAlpha(to); return Promise.resolve(); }
    return new Promise((r) => this.tweens.add({ targets: this.fadeRect, alpha: to, duration: ms, onComplete: r }));
  }

  // ---------- goal ----------
  setObjective(text) {
    this.objText.setText(text ? 'Goal: ' + text : '');
    this.objBg.setVisible(!!text && !this.hudHidden);
    if (text) this.objBg.setSize(this.objText.width + 32, this.objText.height + 20);
  }

  setTint(kind) {
    const tints = { none: [0x000000, 0], night: [0x0a1040, 0.55], evening: [0x402010, 0.25], storm: [0x0a1428, 0.5] };
    const [color, alpha] = tints[kind] || tints.none;
    this.tintRect.setFillStyle(color, alpha);
  }

  setHudVisible(v) {
    this.hudHidden = !v;
    this.objText.setVisible(v);
    this.objBg.setVisible(v && !!State.objective);
    this.hint.setVisible(v);
  }

  // ---------- the Liahona (1 Nephi 16:10, 28-29) ----------
  // A brass ball in the top-right corner. Its spindle points the way, as clearly as the
  // family's faith allows: when Laman and Lemuel murmur, it grows faint and wavers.
  showLiahona(on) {
    if (!on) { if (this.lia) { this.lia.c.destroy(); this.lia = null; } return; }
    if (this.lia) return;
    const x = this.W - 80, y = 90;
    const c = this.add.container(x, y).setDepth(8);
    const g = this.add.graphics();
    g.fillStyle(0x3a2a10, 0.85).fillCircle(0, 0, 44);
    g.fillStyle(0xc8a040, 1).fillCircle(0, 0, 38);
    g.fillStyle(0xe8c870, 1).fillCircle(-10, -12, 10);
    g.fillStyle(0x2a2418, 1).fillCircle(0, 0, 30);
    g.lineStyle(2, 0x8a6a2a, 1).strokeCircle(0, 0, 30);
    const spindle = this.add.graphics();
    spindle.fillStyle(0xf8e8a0, 1).fillTriangle(0, -26, -5, 4, 5, 4);
    spindle.fillStyle(0x8a6a2a, 1).fillTriangle(0, 18, -4, 4, 4, 4);
    spindle.fillStyle(0xffffff, 1).fillCircle(0, 0, 3);
    const label = this.add.text(0, 56, 'Liahona', { fontFamily: FONT, fontSize: '16px', color: '#f1dca0' }).setOrigin(0.5).setShadow(1, 1, '#000', 2);
    c.add([g, spindle, label]);
    this.lia = { c, spindle, angle: 0 };
  }

  // angle in radians (0 = right), clarity 0..1
  updateLiahona(angle, clarity) {
    const L = this.lia;
    if (!L) return;
    L.c.setVisible(!this.hudHidden);
    let target = angle + Math.PI / 2; // spindle art points up
    if (clarity < 0.45) target += Math.sin(this.time.now / 140) * (0.45 - clarity) * 6;
    let d = target - L.angle;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    L.angle += d * 0.15;
    L.spindle.setRotation(L.angle).setAlpha(0.15 + 0.85 * clarity);
  }

  showMapName(name) {
    if (!name) return;
    if (this.mapName) this.mapName.destroy();
    const t = this.add.text(this.W / 2, 90, name, { fontFamily: FONT, fontSize: '30px', color: '#f1dca0', fontStyle: 'italic' })
      .setOrigin(0.5).setDepth(4).setAlpha(0).setShadow(2, 2, '#000', 4);
    this.mapName = t;
    this.tweens.add({ targets: t, alpha: 1, duration: 500, hold: 1600, yoyo: true, delay: 300, onComplete: () => t.destroy() });
  }

  showTip(text) {
    const t = this.add.text(this.W / 2, 150, text, {
      fontFamily: FONT, fontSize: '20px', color: '#ffffff', backgroundColor: '#0a0f24cc', padding: { x: 16, y: 10 },
      wordWrap: { width: 1000 }, align: 'center',
    }).setOrigin(0.5).setDepth(30);
    this.tweens.add({ targets: t, alpha: 0, delay: 7000, duration: 800, onComplete: () => t.destroy() });
  }

  // ---------- dialogue & narration ----------
  makePanel(x, y, w, h, style) {
    const g = this.add.graphics().setDepth(10);
    if (style === 'scroll') {
      g.fillStyle(0xf3e6c4, 0.97).fillRoundedRect(x, y, w, h, 10);
      g.lineStyle(4, 0x8a6a3a, 1).strokeRoundedRect(x, y, w, h, 10);
      g.lineStyle(1, 0xb89a5a, 1).strokeRoundedRect(x + 8, y + 8, w - 16, h - 16, 6);
    } else {
      g.fillGradientStyle(0x1d2a66, 0x1d2a66, 0x0a0f2e, 0x0a0f2e, 1).fillRect(x, y, w, h);
      g.lineStyle(4, 0xe8dcc0, 1).strokeRect(x, y, w, h);
      g.lineStyle(2, 0x6a5a3a, 1).strokeRect(x + 5, y + 5, w - 10, h - 10);
    }
    return g;
  }

  // Splits text into pages of at most maxLines lines.
  paginate(textObj, text, maxLines) {
    textObj.setText(text);
    const lines = textObj.getWrappedText(text);
    const pages = [];
    for (let i = 0; i < lines.length; i += maxLines) pages.push(lines.slice(i, i + maxLines).join('\n'));
    textObj.setText('');
    return pages.length ? pages : [''];
  }

  showDialogue({ name, face, mood, text, ref }) {
    const W = this.W, H = this.H;
    const x = 40, h = 220, y = H - h - 24, w = W - 80;
    const parts = [this.makePanel(x, y, w, h, 'box')];
    let tx = x + 30;
    if (face && this.textures.exists(face)) {
      const pf = this.add.image(x + 22, y + 14, face, MOODS[mood] ?? 0).setOrigin(0).setScale(2).setDepth(11);
      parts.push(pf);
      tx = x + 22 + 192 + 24;
    }
    const nameTag = this.add.text(x + 16, y - 18, name || '', {
      fontFamily: FONT, fontSize: '24px', color: '#f1dca0', backgroundColor: '#0a0f2e', padding: { x: 12, y: 4 },
    }).setOrigin(0, 0.5).setDepth(12);
    if (name) parts.push(nameTag); else nameTag.destroy();
    const body = this.add.text(tx, y + 24, '', {
      fontFamily: FONT, fontSize: '26px', color: '#ffffff', lineSpacing: 8, wordWrap: { width: x + w - tx - 30 },
    }).setDepth(11);
    parts.push(body);
    if (ref) parts.push(this.add.text(x + w - 24, y + h - 16, ref, { fontFamily: FONT, fontSize: '18px', color: '#d9c08a', fontStyle: 'italic' }).setOrigin(1, 1).setDepth(11));
    return this.runBox(parts, body, this.paginate(body, text, 4), x + w - 34, y + h - 44, '#ffffff');
  }

  showNarration({ text, ref, pos }) {
    const W = this.W, H = this.H;
    const w = 940, x = (W - w) / 2;
    const probe = this.add.text(0, 0, '', { fontFamily: FONT, fontSize: '26px', lineSpacing: 8, wordWrap: { width: w - 80 } });
    const pages = this.paginate(probe, text, pos === 'bottom' ? 4 : 7);
    const maxLines = Math.max(...pages.map((p) => p.split('\n').length));
    probe.destroy();
    const h = 60 + maxLines * 39 + (ref ? 34 : 0);
    const y = pos === 'bottom' ? H - h - 24 : (H - h) / 2;
    const parts = [this.makePanel(x, y, w, h, 'scroll')];
    const body = this.add.text(x + 40, y + 30, '', {
      fontFamily: FONT, fontSize: '26px', color: '#3a2a16', lineSpacing: 8, wordWrap: { width: w - 80 },
    }).setDepth(11);
    parts.push(body);
    if (ref) parts.push(this.add.text(x + w - 40, y + h - 22, ref, { fontFamily: FONT, fontSize: '20px', color: '#7a5420', fontStyle: 'italic' }).setOrigin(1, 1).setDepth(11));
    return this.runBox(parts, body, pages, x + w - 30, y + h - (ref ? 56 : 30), '#7a5420');
  }

  // Shared typewriter + "press Enter" logic for both box types.
  runBox(parts, body, pages, ax, ay, arrowColor) {
    const arrow = this.add.text(ax, ay, '▼', { fontFamily: FONT, fontSize: '18px', color: arrowColor }).setOrigin(0.5).setDepth(12).setVisible(false);
    parts.push(arrow);
    this.tweens.add({ targets: arrow, y: ay + 5, duration: 400, yoyo: true, repeat: -1 });
    return new Promise((resolve) => {
      this.box = {
        page: 0, pages, shown: 0, body, arrow, parts, resolve,
        openedAt: this.time.now,
      };
    });
  }

  updateBox(dt, s) {
    const b = this.box;
    const full = b.pages[b.page];
    if (b.shown < full.length) {
      b.shown = Math.min(full.length, b.shown + (TYPE_SPEED * dt) / 1000);
      b.body.setText(full.slice(0, Math.floor(b.shown)));
    }
    const done = b.shown >= full.length;
    b.arrow.setVisible(done);
    if (this.time.now - b.openedAt < 180) return; // ignore the key press that opened the box
    if (s.confirm || s.cancel) {
      if (!done) { b.shown = full.length; b.body.setText(full); return; }
      Audio.sfx('text_next');
      if (b.page < b.pages.length - 1) { b.page++; b.shown = 0; b.body.setText(''); return; }
      b.parts.forEach((p) => p.destroy());
      this.box = null;
      b.resolve();
    }
  }

  // ---------- choices ----------
  // A short list to pick from (Up/Down, Enter). Resolves with the index picked.
  showChoice({ prompt, options }) {
    const W = this.W, H = this.H;
    const w = 760, x = (W - w) / 2, rowH = 46;
    const h = 40 + (prompt ? 50 : 0) + options.length * rowH;
    const y = H - h - 40;
    const parts = [this.makePanel(x, y, w, h, 'box')];
    if (prompt) parts.push(this.add.text(x + 30, y + 22, prompt, { fontFamily: FONT, fontSize: '24px', color: '#f1dca0', wordWrap: { width: w - 60 } }).setDepth(11));
    const top = y + 20 + (prompt ? 50 : 0);
    const rows = options.map((o, i) => this.add.text(x + 70, top + i * rowH, o.label, { fontFamily: FONT, fontSize: '26px', color: '#ffffff' }).setDepth(11));
    const cursor = this.add.text(x + 36, top, '▶', { fontFamily: FONT, fontSize: '24px', color: '#f1dca0' }).setDepth(12);
    parts.push(...rows, cursor);
    return new Promise((resolve) => {
      this.overlay = 'choice';
      this.choice = {
        parts, rows, cursor, index: 0, resolve, openedAt: this.time.now,
        show: () => { cursor.setY(top + this.choice.index * rowH); rows.forEach((r, i) => r.setColor(i === this.choice.index ? '#fff3c8' : '#c8c8d8')); },
      };
      this.choice.show();
    });
  }

  updateChoice(s) {
    const c = this.choice;
    if (this.time.now - c.openedAt < 250) return;
    if (s.upPressed) { c.index = (c.index + c.rows.length - 1) % c.rows.length; c.show(); Audio.sfx('cursor'); }
    if (s.downPressed) { c.index = (c.index + 1) % c.rows.length; c.show(); Audio.sfx('cursor'); }
    if (s.confirm) {
      Audio.sfx('confirm');
      c.parts.forEach((p) => p.destroy());
      this.choice = null; this.overlay = null;
      c.resolve(c.index);
    }
  }

  // ---------- journal ----------
  journalAdded(id) {
    const e = this.journalData.find((j) => j.id === id);
    Audio.sfx('journal');
    const t = this.add.text(this.W / 2, -40, `New Scripture journal entry: ${e ? e.title : id}   (press J)`, {
      fontFamily: FONT, fontSize: '22px', color: '#3a2a16', backgroundColor: '#f3e6c4', padding: { x: 18, y: 10 },
    }).setOrigin(0.5, 0).setDepth(40);
    this.tweens.add({ targets: t, y: 16, duration: 400, ease: 'Back.Out', hold: 3200, yoyo: true, onComplete: () => t.destroy() });
  }

  openJournal() {
    const W = this.W, H = this.H;
    const entries = State.journal.map((id) => this.journalData.find((j) => j.id === id)).filter(Boolean);
    const parts = [];
    parts.push(this.add.rectangle(0, 0, W, H, 0x000000, 0.6).setOrigin(0).setDepth(50));
    const px = 60, py = 40, pw = W - 120, ph = H - 80;
    const panel = this.makePanel(px, py, pw, ph, 'scroll').setDepth(51);
    parts.push(panel);
    parts.push(this.add.text(px + 40, py + 26, 'Scripture Journal', { fontFamily: FONT, fontSize: '34px', color: '#5a3a14' }).setDepth(52));
    parts.push(this.add.text(px + pw - 40, py + 36, 'Up/Down: entry   Left/Right: page   Esc or J: close', { fontFamily: FONT, fontSize: '16px', color: '#7a5420' }).setOrigin(1, 0).setDepth(52));
    const g = this.add.graphics().setDepth(52);
    g.lineStyle(2, 0xb89a5a).lineBetween(px + 330, py + 90, px + 330, py + ph - 30);
    parts.push(g);

    const list = entries.map((e, i) => this.add.text(px + 40, py + 100 + i * 64, `${e.title}\n${e.ref}`, {
      fontFamily: FONT, fontSize: '19px', color: '#3a2a16', lineSpacing: 4, wordWrap: { width: 270 },
    }).setDepth(52));
    parts.push(...list);
    const sel = this.add.rectangle(px + 30, 0, 290, 58, 0xd8b25a, 0.35).setOrigin(0, 0).setDepth(51.5);
    parts.push(sel);

    const bodyX = px + 360, bodyW = pw - 400, bodyTop = py + 96, bodyH = ph - 150;
    const title = this.add.text(bodyX, bodyTop, '', { fontFamily: FONT, fontSize: '26px', color: '#5a3a14', fontStyle: 'bold' }).setDepth(52);
    const body = this.add.text(bodyX, bodyTop + 44, '', { fontFamily: FONT, fontSize: '20px', color: '#2a1e10', lineSpacing: 6, wordWrap: { width: bodyW } }).setDepth(52);
    const pageNo = this.add.text(px + pw - 40, py + ph - 24, '', { fontFamily: FONT, fontSize: '18px', color: '#7a5420' }).setOrigin(1, 1).setDepth(52);
    parts.push(title, body, pageNo);
    if (!entries.length) body.setText('No entries yet. Story scenes add verses here.');

    const linesPerPage = Math.floor((bodyH - 44) / 30);
    const j = { parts, entries, index: Math.max(0, entries.length - 1), page: 0, pages: [] };
    j.show = () => {
      const e = entries[j.index];
      if (!e) return;
      sel.setY(list[j.index].y - 6);
      title.setText(`${e.title}  (${e.ref})`);
      let text = e.verses.map((v) => `${v.v}  ${v.text}`).join('\n\n');
      if (e.note) text += `\n\nNote: ${e.note}`;
      if (e.discuss) text += `\n\nFamily discussion: ${e.discuss}`;
      body.setText(text);
      const lines = body.getWrappedText(text);
      j.pages = [];
      for (let i = 0; i < lines.length; i += linesPerPage) j.pages.push(lines.slice(i, i + linesPerPage).join('\n'));
      j.page = Math.min(j.page, j.pages.length - 1);
      body.setText(j.pages[j.page]);
      pageNo.setText(j.pages.length > 1 ? `Page ${j.page + 1} of ${j.pages.length}  ▶` : '');
    };
    j.show();
    this.journal = j;
    this.overlay = 'journal';
  }

  updateJournal(s) {
    const j = this.journal;
    if (s.cancel || s.journal) { Audio.sfx('cancel'); j.parts.forEach((p) => p.destroy()); this.journal = null; this.overlay = this.menu ? 'menu' : null; return; }
    if (!j.entries.length) return;
    if (s.upPressed && j.index > 0) { j.index--; j.page = 0; j.show(); Audio.sfx('cursor'); }
    if (s.downPressed && j.index < j.entries.length - 1) { j.index++; j.page = 0; j.show(); Audio.sfx('cursor'); }
    if ((s.rightPressed || s.confirm) && j.page < j.pages.length - 1) { j.page++; j.show(); Audio.sfx('text_next'); }
    if (s.leftPressed && j.page > 0) { j.page--; j.show(); Audio.sfx('text_next'); }
  }

  // ---------- pause menu ----------
  openMenu() {
    const W = this.W, H = this.H;
    const items = [
      { label: 'Resume', act: () => this.closeMenu() },
      { label: 'Scripture journal', act: () => this.openJournal() },
      { label: 'Party', act: () => this.openParty() },
      { label: 'Settings', act: () => { this.settingsPanel = openSettings(this, 60); this.overlay = 'settings'; } },
      { label: 'Controls', act: () => this.showTip('Arrows/WASD: walk.  Enter/Space: talk or continue.  J: journal.  Esc: menu.  Gamepad: stick, A, B, Y, Start.') },
      { label: 'Return to title', act: () => this.toTitle() },
    ];
    const parts = [this.add.rectangle(0, 0, W, H, 0x000000, 0.45).setOrigin(0).setDepth(45)];
    const w = 380, h = 70 + items.length * 52, x = (W - w) / 2, y = (H - h) / 2;
    parts.push(this.makePanel(x, y, w, h, 'box').setDepth(46));
    const texts = items.map((it, i) => this.add.text(x + 70, y + 40 + i * 52, it.label, { fontFamily: FONT, fontSize: '28px', color: '#ffffff' }).setDepth(47));
    const cur = this.add.text(x + 40, 0, '▶', { fontFamily: FONT, fontSize: '22px', color: '#f1dca0' }).setDepth(47);
    parts.push(...texts, cur);
    this.menu = { parts, items, texts, cur, index: 0 };
    this.menu.show = () => {
      const m = this.menu;
      m.texts.forEach((t, i) => t.setColor(i === m.index ? '#f1dca0' : '#ffffff'));
      m.cur.setY(m.texts[m.index].y + 4);
    };
    this.menu.show();
    this.overlay = 'menu';
  }

  // Party status: levels, health, Faith, stats, Murmur and items.
  openParty() {
    const B = this.cache.json.get('battle');
    State.ensureParty(B);
    const W = this.W, H = this.H;
    const parts = [this.add.rectangle(0, 0, W, H, 0x000000, 0.6).setOrigin(0).setDepth(50)];
    parts.push(this.makePanel(140, 60, W - 280, H - 120, 'box').setDepth(51));
    parts.push(this.add.text(180, 84, 'Party', { fontFamily: FONT, fontSize: '32px', color: '#f1dca0' }).setDepth(52));
    parts.push(this.add.text(W - 180, 96, 'Esc: close', { fontFamily: FONT, fontSize: '16px', color: '#c8bfa8' }).setOrigin(1, 0).setDepth(52));
    B.order.forEach((id, i) => {
      const st = State.stats(B, id), p = State.party[id];
      const mur = State.murmur[id] !== undefined ? `     Murmur ${State.murmur[id]}` : '';
      const line = `${st.name}   Lv ${st.lv}   Health ${p.hp}/${st.maxHp}   Faith ${p.fp}/${st.maxFp}
`
        + `Strength ${st.str}   Spirit ${st.spi}   Speed ${st.spd}   Next level: ${st.lv * B.levels.xpPerLevel - p.xp} exp${mur}\n`
        + `Skills: ${st.skills.map((k) => B.skills[k].name).join(', ')}`;
      parts.push(this.add.text(180, 140 + i * 104, line, { fontFamily: FONT, fontSize: '19px', color: '#ffffff', lineSpacing: 6 }).setDepth(52));
    });
    const items = Object.entries(B.items).map(([k, it]) => `${it.name} x${State.items[k] || 0}`).join('     ');
    parts.push(this.add.text(180, H - 130, 'Items:  ' + items, { fontFamily: FONT, fontSize: '21px', color: '#d9c08a' }).setDepth(52));
    this.partyView = { parts };
    this.overlay = 'party';
  }

  closeMenu() {
    if (!this.menu) return;
    this.menu.parts.forEach((p) => p.destroy());
    this.menu = null;
    this.overlay = null;
  }

  updateMenu(s) {
    const m = this.menu;
    if (s.cancel || s.menu) { Audio.sfx('cancel'); this.closeMenu(); return; }
    if (s.upPressed) { m.index = (m.index + m.items.length - 1) % m.items.length; m.show(); Audio.sfx('cursor'); }
    if (s.downPressed) { m.index = (m.index + 1) % m.items.length; m.show(); Audio.sfx('cursor'); }
    if (s.confirm) { Audio.sfx('confirm'); m.items[m.index].act(); }
  }

  toTitle() {
    this.closeMenu();
    if (this.settingsPanel) this.settingsPanel = null;
    this.scene.stop('World');
    this.scene.stop('Vision');
    this.scene.start('Title');
  }

  // ---------- end banner ----------
  showBanner(title, sub) {
    const W = this.W, H = this.H;
    const parts = [this.add.rectangle(0, 0, W, H, 0x000000, 0.55).setOrigin(0).setDepth(45)];
    parts.push(this.makePanel(W / 2 - 420, H / 2 - 130, 840, 260, 'scroll').setDepth(46));
    parts.push(this.add.text(W / 2, H / 2 - 60, title, { fontFamily: FONT, fontSize: '40px', color: '#5a3a14' }).setOrigin(0.5).setDepth(47));
    parts.push(this.add.text(W / 2, H / 2 + 20, sub, { fontFamily: FONT, fontSize: '22px', color: '#3a2a16', align: 'center', lineSpacing: 8 }).setOrigin(0.5).setDepth(47));
    parts.push(this.add.text(W / 2, H / 2 + 100, 'Press Enter', { fontFamily: FONT, fontSize: '18px', color: '#7a5420', fontStyle: 'italic' }).setOrigin(0.5).setDepth(47));
    return new Promise((resolve) => {
      this.overlay = 'banner';
      this.banner = { parts, resolve, openedAt: this.time.now };
    });
  }

  // ---------- each frame ----------
  update(time, dt) {
    const s = this.controls.update();
    if (this.overlay === 'journal') return this.updateJournal(s);
    if (this.overlay === 'menu') return this.updateMenu(s);
    if (this.overlay === 'choice') return this.updateChoice(s);
    if (this.overlay === 'settings') {
      if (this.settingsPanel.update(s)) { this.settingsPanel = null; this.overlay = this.menu ? 'menu' : null; }
      return;
    }
    if (this.overlay === 'party') {
      if (s.cancel || s.confirm || s.menu) {
        this.partyView.parts.forEach((p) => p.destroy());
        this.partyView = null;
        this.overlay = this.menu ? 'menu' : null;
      }
      return;
    }
    if (this.overlay === 'banner') {
      if (time - this.banner.openedAt > 400 && (s.confirm || s.cancel)) {
        this.banner.parts.forEach((p) => p.destroy());
        const r = this.banner.resolve;
        this.banner = null; this.overlay = null; r();
      }
      return;
    }
    if (this.box) return this.updateBox(dt, s);

    const w = this.world();
    const free = w && !w.busy;
    if (free && s.journal) { Audio.sfx('confirm'); this.openJournal(); }
    else if (free && s.menu) { Audio.sfx('confirm'); this.openMenu(); }
  }
}
