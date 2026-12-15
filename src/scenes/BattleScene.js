// Turn-based battles with Readiness gauges (they fill over time; when full, that person acts).
// The gauges pause while you choose a command ("wait" style), so nobody is rushed.
import { Controls } from '../systems/Controls.js';
import { State } from '../systems/State.js';
import { FONT } from './TitleScene.js';
import { Audio } from '../systems/Audio.js';

const GAUGE_RATE = 0.0032; // how fast gauges fill (per ms, per point of speed + 20)
const PARTY_POS = [[930, 250], [1010, 320], [1090, 390], [1170, 460]];
const ENEMY_POS = [[470, 300], [330, 230], [560, 430], [400, 420]];
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export class BattleScene extends Phaser.Scene {
  constructor() { super('Battle'); }

  init(data) {
    this.groupId = data.group;
    this.tutorial = !!data.tutorial;
    this.onDone = data.onDone || (() => {});
  }

  create() {
    const B = (this.B = this.cache.json.get('battle'));
    State.ensureParty(B);
    this.controls = new Controls(this);
    // Reset everything from any earlier battle (Phaser reuses this scene object).
    this.mode = 'intro';
    this.finished = false;
    this.endReady = false;
    this.result = null;
    this.active = null;
    this.menu = null;
    this.target = null;
    this.tipText = null;
    this.tippedCommand = false;
    this.spiMod = 0; // party Spirit change for this battle (murmuring lowers it, Encourage raises it)
    // "Endure" battles (data/battle.json "endure"): no attacking, just guard and heal until the turns run out.
    this.cfg = (B.endure || {})[this.groupId] || null;
    this.turns = 0;
    this.anger = 1;
    this.fled = false;
    this.drawBackground();

    // Party
    this.party = (this.cfg ? this.cfg.party : B.order).map((id, i) => {
      const st = State.stats(B, id);
      const saved = State.party[id];
      const f = {
        id, side: 'party', name: st.name, lv: st.lv, maxHp: st.maxHp, maxFp: st.maxFp,
        hp: Math.max(1, Math.min(saved.hp, st.maxHp)), fp: Math.min(saved.fp, st.maxFp),
        str: st.str, spi: st.spi, spd: st.spd, atb: rand(10, 60), defending: false,
        skills: this.cfg ? this.cfg.skills[id].filter((k) => !B.skills[k].needs || State.has(B.skills[k].needs)) : st.skills,
      };
      const [x, y] = PARTY_POS[i];
      f.home = { x, y };
      f.sprite = this.add.sprite(x, y, 'battle-' + id, 0).setScale(2).setOrigin(0.5, 1).setDepth(y);
      return f;
    });

    // Enemies
    const group = B.groups[this.groupId] || B.groups.tutorial;
    const counts = {};
    this.enemies = group.map((eid, i) => {
      const e = B.enemies[eid];
      counts[eid] = (counts[eid] || 0) + 1;
      const [x, y] = ENEMY_POS[i % ENEMY_POS.length];
      const f = {
        id: eid, side: 'enemy', name: e.name, maxHp: e.hp, hp: e.hp, str: e.str, def: e.def, spd: e.spd,
        xp: e.xp, drop: e.drop, atb: rand(0, 40), defending: false, home: { x, y },
      };
      f.sprite = this.add.sprite(x, y, 'enemy-' + e.sprite, 0).setScale(2).setOrigin(0.5, 1).setDepth(y);
      return f;
    });
    // Letter duplicates: Jackal A, Jackal B
    const seen = {};
    for (const e of this.enemies) if (counts[e.id] > 1) { seen[e.id] = (seen[e.id] || 0) + 1; e.name += ' ' + 'ABCD'[seen[e.id] - 1]; }

    this.buildUi();
    Audio.playMusic('battle', 300);
    this.cameras.main.fadeIn(400, 0, 0, 0);
    const kinds = [...new Set(this.enemies.map((e) => e.id))];
    const names = kinds.map((id) => {
      const n = this.enemies.filter((e) => e.id === id).length;
      return n > 1 ? `${n} ${B.enemies[id].plural || B.enemies[id].name + 's'}` : B.enemies[id].name;
    }).join(' and ');
    this.say(this.cfg ? this.cfg.intro : `${names} ${this.enemies.length > 1 ? 'block' : 'blocks'} the way!`);
    if (this.cfg) this.tip(this.cfg.tip);
    if (this.tutorial) {
      this.tip('Each person has a Readiness gauge (the gold bar). When it fills, choose what they do.\n'
        + 'Up/Down to choose, Enter to confirm, Esc to go back. Gauges pause while you choose.');
    }
    this.time.delayedCall(900, () => { this.mode = 'run'; });
  }

  // ---------- drawing ----------
  drawBackground() {
    const { width: W, height: H } = this.scale;
    const g = this.add.graphics().setDepth(-10);
    g.fillGradientStyle(0x7fb2d8, 0x7fb2d8, 0xf2d9a6, 0xf2d9a6, 1).fillRect(0, 0, W, 260);
    g.fillStyle(0xfff4c8, 1).fillCircle(1050, 80, 36);
    g.fillStyle(0xd9b77c, 1);
    g.fillEllipse(250, 270, 700, 120);
    g.fillEllipse(900, 260, 900, 100);
    g.fillStyle(0xe2c48c, 1).fillRect(0, 260, W, H - 260);
    g.fillStyle(0xd4b47c, 1);
    for (let i = 0; i < 26; i++) g.fillEllipse(rand(0, W), rand(290, 520), rand(40, 120), rand(6, 14));
  }

  buildUi() {
    const { width: W } = this.scale;
    // Message bar
    this.msgBg = this.add.rectangle(W / 2, 40, 860, 50, 0x0a0f2e, 0.9).setStrokeStyle(3, 0xe8dcc0).setDepth(1000);
    this.msg = this.add.text(W / 2, 40, '', { fontFamily: FONT, fontSize: '24px', color: '#ffffff' }).setOrigin(0.5).setDepth(1001);

    // Party panel
    const px = 330, py = 548, pw = 930, ph = 160;
    this.panel(px, py, pw, ph);
    this.add.text(px + 20, py + 8, 'Name', this.small()).setDepth(1002);
    this.add.text(px + 210, py + 8, 'Health', this.small()).setDepth(1002);
    this.add.text(px + 470, py + 8, 'Faith', this.small()).setDepth(1002);
    this.add.text(px + 590, py + 8, 'Readiness', this.small()).setDepth(1002);
    this.add.text(px + 770, py + 8, 'Murmur', this.small()).setDepth(1002);
    this.party.forEach((f, i) => {
      const y = py + 38 + i * 30;
      f.ui = {
        name: this.add.text(px + 20, y, `${f.name}  Lv ${f.lv}`, { fontFamily: FONT, fontSize: '21px', color: '#ffffff' }).setDepth(1002),
        hpBar: this.bar(px + 210, y + 6, 120, 0x5cc46a),
        hp: this.add.text(px + 340, y, '', { fontFamily: FONT, fontSize: '19px', color: '#ffffff' }).setDepth(1002),
        fp: this.add.text(px + 470, y, '', { fontFamily: FONT, fontSize: '19px', color: '#bcd4ff' }).setDepth(1002),
        atb: this.bar(px + 590, y + 6, 150, 0xd8b25a),
      };
      if (f.id === 'laman' || f.id === 'lemuel') f.ui.mur = this.bar(px + 770, y + 6, 130, 0x9a6ad0);
    });
    // Enemy list (left)
    this.panel(20, py, 300, ph);
    this.enemyText = this.add.text(40, py + 14, '', { fontFamily: FONT, fontSize: '21px', color: '#ffffff', lineSpacing: 8 }).setDepth(1002);
    this.cursor = this.add.text(0, 0, '▼', { fontFamily: FONT, fontSize: '30px', color: '#ffe680' }).setOrigin(0.5, 1).setDepth(2000).setVisible(false).setShadow(2, 2, '#000', 2);
    this.tweens.add({ targets: this.cursor, alpha: 0.4, duration: 350, yoyo: true, repeat: -1 });
    this.refreshUi();
  }

  small() { return { fontFamily: FONT, fontSize: '15px', color: '#c8bfa8' }; }

  panel(x, y, w, h, depth = 1000) {
    const g = this.add.graphics().setDepth(depth);
    g.fillGradientStyle(0x1d2a66, 0x1d2a66, 0x0a0f2e, 0x0a0f2e, 1).fillRect(x, y, w, h);
    g.lineStyle(3, 0xe8dcc0, 1).strokeRect(x, y, w, h);
    return g;
  }

  bar(x, y, w, color) {
    const bg = this.add.rectangle(x, y, w, 12, 0x000000, 0.6).setOrigin(0).setDepth(1002).setStrokeStyle(1, 0x6a5a3a);
    const fg = this.add.rectangle(x + 1, y + 1, w - 2, 10, color).setOrigin(0).setDepth(1003);
    return { bg, fg, w: w - 2, color };
  }

  setBar(b, frac) { b.fg.width = Math.max(0, Math.min(1, frac)) * b.w; }

  refreshUi() {
    for (const f of this.party) {
      this.setBar(f.ui.hpBar, f.hp / f.maxHp);
      f.ui.hpBar.fg.setFillStyle(f.hp / f.maxHp < 0.3 ? 0xd85a4a : 0x5cc46a);
      f.ui.hp.setText(`${f.hp}/${f.maxHp}`);
      f.ui.fp.setText(`${f.fp}/${f.maxFp}`);
      this.setBar(f.ui.atb, f.atb / 100);
      f.ui.atb.fg.setFillStyle(f.atb >= 100 ? 0xfff08a : 0xd8b25a);
      f.ui.name.setColor(f.hp <= 0 ? '#888888' : this.active === f ? '#ffe680' : '#ffffff');
      if (f.ui.mur) this.setBar(f.ui.mur, State.murmur[f.id] / 100);
    }
    this.enemyText.setText(this.enemies.filter((e) => e.hp > 0).map((e) => e.name).join('\n'));
  }

  say(text) { this.msg.setText(text); }

  tip(text) {
    if (this.tipText) this.tipText.destroy();
    this.tipText = this.add.text(this.scale.width / 2, 100, text, {
      fontFamily: FONT, fontSize: '19px', color: '#3a2a16', backgroundColor: '#f3e6c4', padding: { x: 14, y: 8 }, align: 'center',
    }).setOrigin(0.5, 0).setDepth(1500);
  }

  clearTip() { if (this.tipText) { this.tipText.destroy(); this.tipText = null; } }

  floatText(f, text, color) {
    const t = this.add.text(f.sprite.x, f.sprite.y - 130, text, { fontFamily: FONT, fontSize: '30px', color, fontStyle: 'bold' })
      .setOrigin(0.5).setDepth(3000).setStroke('#000000', 5);
    this.tweens.add({ targets: t, y: t.y - 40, alpha: 0, duration: 1000, delay: 300, onComplete: () => t.destroy() });
  }

  wait(ms) { return new Promise((r) => this.time.delayedCall(ms, r)); }
  tween(cfg) { return new Promise((r) => this.tweens.add({ ...cfg, onComplete: r })); }

  // ---------- combat math ----------
  alive(list) { return list.filter((f) => f.hp > 0); }
  defOf(f) { return f.side === 'enemy' ? f.def : 2 + (f.spi + (f.id === 'nephi' || f.id === 'sam' ? this.spiMod : 0)) * 0.4; }

  damage(att, target, power = 1) {
    let dmg = att.str * 2 * power * rand(0.85, 1.1) - this.defOf(target) * 1.5;
    if (target.defending) dmg /= 2;
    return Math.max(1, Math.round(dmg));
  }

  async hit(att, target, power = 1) {
    const dmg = this.damage(att, target, power);
    target.hp = Math.max(this.cfg ? 1 : 0, target.hp - dmg); // in an endure battle, Nephi and Sam always endure
    Audio.sfx('hit');
    if (target.side === 'party') {
      target.sprite.setFrame(3);
      if (target.id === 'laman' || target.id === 'lemuel') this.addMurmur(target.id, this.B.murmur.whenHurt);
    } else {
      target.sprite.setFrame(1);
    }
    target.sprite.setTint(0xff8080);
    this.floatText(target, String(dmg), '#ffffff');
    this.cameras.main.shake(120, 0.004);
    await this.wait(260);
    target.sprite.clearTint();
    if (target.hp > 0) target.sprite.setFrame(0);
    if (target.hp <= 0) await this.knockOut(target);
    this.refreshUi();
  }

  async knockOut(f) {
    if (f.side === 'enemy') {
      Audio.sfx('enemy_down');
      await this.tween({ targets: f.sprite, alpha: 0, duration: 400 });
    } else {
      f.atb = 0;
      Audio.sfx('party_down');
      f.sprite.setFrame(3).setAlpha(0.45).setAngle(-90);
      this.say(`${f.name} can't go on!`);
      await this.wait(500);
    }
  }

  addMurmur(id, amount) {
    State.murmur[id] = Phaser.Math.Clamp((State.murmur[id] || 0) + amount, 0, 100);
  }

  // ---------- each frame ----------
  update(time, dt) {
    const s = this.controls.update();
    if (this.mode === 'run') return this.tick(dt);
    if (this.mode === 'command') return this.updateMenu(s);
    if (this.mode === 'target') return this.updateTarget(s);
    if (this.mode === 'end' && this.endReady && (s.confirm || s.cancel)) return this.finish();
  }

  tick(dt) {
    // Fill gauges
    for (const f of [...this.party, ...this.enemies]) {
      if (f.hp <= 0 || f.atb >= 100) continue;
      f.atb = Math.min(100, f.atb + (f.spd + 20) * GAUGE_RATE * dt);
    }
    this.refreshUi();
    // Enemies act as soon as they're ready
    const e = this.enemies.find((x) => x.hp > 0 && x.atb >= 100);
    if (e) return this.act(() => this.enemyTurn(e));
    const p = this.party.find((x) => x.hp > 0 && x.atb >= 100);
    if (p) {
      if ((p.id === 'laman' || p.id === 'lemuel') && this.refuses(p)) return this.act(() => this.refuse(p));
      this.openCommand(p);
    }
  }

  async act(fn) {
    this.mode = 'anim';
    await fn();
    if (this.checkEnd()) return;
    this.mode = 'run';
  }

  refuses(f) {
    const M = this.B.murmur;
    this.addMurmur(f.id, M.perTurn);
    const m = State.murmur[f.id];
    if (m <= M.refuseAbove) return false;
    return Math.random() < ((m - M.refuseAbove) / 100) * 1.2;
  }

  async refuse(f) {
    // Played seriously: the screen dims and the brother speaks a line based on the text.
    const M = this.B.murmur;
    const line = pick(M.lines[f.id]);
    const dim = this.add.rectangle(0, 0, this.scale.width, this.scale.height, 0x000000, 0).setOrigin(0).setDepth(900);
    f.sprite.setDepth(950);
    Audio.sfx('murmur');
    await this.tween({ targets: dim, fillAlpha: 0.55, duration: 400 });
    this.say(`${f.name} refuses to act.`);
    const box = this.add.text(this.scale.width / 2, 200, `${f.name}: "${line.text}"\n${line.ref}`, {
      fontFamily: FONT, fontSize: '24px', color: '#f3ead2', align: 'center', lineSpacing: 10,
      backgroundColor: '#1a1030ee', padding: { x: 20, y: 14 }, wordWrap: { width: 800 },
    }).setOrigin(0.5).setDepth(960);
    await this.wait(2600);
    this.spiMod = Math.max(-4, this.spiMod - 1);
    this.say("The family's Spirit falls.");
    if (f.id === 'laman') this.addMurmur('lemuel', M.lemuelFollows);
    await this.wait(900);
    box.destroy();
    await this.tween({ targets: dim, fillAlpha: 0, duration: 300 });
    dim.destroy();
    f.sprite.setDepth(f.home.y);
    f.atb = 0;
  }

  async enemyTurn(e) {
    e.atb = 0;
    e.defending = false;
    if (this.cfg) return this.endureTurn(e);
    const target = pick(this.alive(this.party));
    if (!target) return;
    this.say(`${e.name} attacks ${target.name}!`);
    Audio.sfx('attack');
    await this.tween({ targets: e.sprite, x: e.home.x + 60, duration: 160, yoyo: true });
    await this.hit(e, target);
    await this.wait(250);
  }

  // Endure battle: the brothers' blows grow harder each turn, and a big rod strike is
  // announced one turn ahead so the player can Defend or Shield.
  async endureTurn(e) {
    const C = this.cfg;
    this.turns++;
    this.anger = Math.min(C.maxAnger, this.anger + C.angerPerTurn);
    const shield = this.party.find((p) => p.shielding);
    let target = pick(this.party);
    if (shield && target !== shield) { target = shield; this.say(`${shield.name} steps in front of his brother!`); await this.wait(600); }
    if (!e.charging && Math.random() < C.telegraph) {
      e.charging = true;
      e.sprite.setTint(0xffc080);
      this.say(`${e.name} raises ${C.weapon || 'the rod'} high! Defend!`);
      await this.wait(900);
      return;
    }
    const big = e.charging;
    e.charging = false;
    e.sprite.clearTint();
    if (target.dodging) {
      target.dodging = false;
      this.say(`${target.name} dodges the blow!`);
      await this.tween({ targets: e.sprite, x: e.home.x + 60, duration: 160, yoyo: true });
      await this.tween({ targets: target.sprite, x: target.home.x + 40, duration: 120, yoyo: true });
      this.floatText(target, 'Miss', '#ffffff');
      await this.wait(300);
      return;
    }
    this.say(big ? `${e.name} brings ${C.weapon || 'the rod'} down hard!` : `${e.name} strikes at ${target.name} with ${C.weapon || 'a rod'}.`);
    Audio.sfx('attack');
    await this.tween({ targets: e.sprite, x: e.home.x + 60, duration: 160, yoyo: true });
    await this.hit(e, target, this.anger * (big ? C.bigPower : 1));
    await this.wait(250);
  }

  // Flee (endure battles with "flee"): fails at first, then gets likelier each turn.
  async doFlee(f) {
    const F = this.cfg.flee;
    const ok = this.turns >= F.maxTurns || (this.turns >= F.minTurns && Math.random() < F.chance + 0.08 * (this.turns - F.minTurns));
    Audio.sfx('cancel');
    if (!ok) {
      this.say(this.cfg.fleeFail);
      await this.tween({ targets: f.sprite, x: f.home.x + 50, duration: 180, yoyo: true });
      await this.wait(400);
      return;
    }
    this.fled = true;
    this.say(this.cfg.fled);
    f.sprite.setFlipX(true);
    await this.tween({ targets: f.sprite, x: this.scale.width + 80, duration: 700 });
  }

  // ---------- player commands ----------
  openCommand(f) {
    this.mode = 'command';
    this.active = f;
    f.defending = false;
    f.sprite.setFrame(1);
    this.tweens.add({ targets: f.sprite, x: f.home.x - 24, duration: 150 });
    if (this.tutorial && !this.tippedCommand) {
      this.tippedCommand = true;
      this.tip('Attack hits one enemy. Skill uses Faith. Item uses food or water. Defend halves damage until your next turn.');
    }
    this.say(`${f.name}'s turn.`);
    f.shielding = false;
    const attack = this.cfg && this.cfg.flee
      ? { label: 'Flee', desc: 'Try to break away. Easier the longer you hold out.', act: () => this.run(() => this.doFlee(f)) }
      : this.cfg
      ? { label: 'Attack', disabled: true, why: this.cfg.noAttack }
      : { label: 'Attack', act: () => this.chooseTarget('enemy', (t) => this.doAttack(f, t)) };
    this.menu = this.makeMenu([
      attack,
      { label: 'Skill', act: () => this.skillMenu(f) },
      { label: 'Item', act: () => this.itemMenu(f) },
      { label: 'Defend', act: () => this.run(() => this.doDefend(f)) },
    ], 20, 330, 'Command');
    this.refreshUi();
  }

  makeMenu(items, x, y, title, parent = null) {
    const w = 300, h = 54 + items.length * 40;
    const top = y + 210 - h;
    const parts = [this.panel(x, top, w, h, 1100)];
    parts.push(this.add.text(x + 16, top + 8, title, this.small()).setDepth(1102));
    const texts = items.map((it, i) => this.add.text(x + 46, top + 34 + i * 40, it.label, {
      fontFamily: FONT, fontSize: '23px', color: it.disabled ? '#777777' : '#ffffff',
    }).setDepth(1102));
    const cur = this.add.text(x + 18, 0, '▶', { fontFamily: FONT, fontSize: '20px', color: '#ffe680' }).setDepth(1102);
    const descr = this.add.text(x + w + 12, top + h - 8, '', {
      fontFamily: FONT, fontSize: '18px', color: '#3a2a16', backgroundColor: '#f3e6c4', padding: { x: 10, y: 6 }, wordWrap: { width: 380 },
    }).setOrigin(0, 1).setDepth(1102).setVisible(false);
    parts.push(...texts, cur, descr);
    const m = { items, texts, cur, descr, parts, index: 0, parent };
    m.show = () => {
      m.texts.forEach((t, i) => t.setColor(m.items[i].disabled ? '#777777' : i === m.index ? '#ffe680' : '#ffffff'));
      m.cur.setY(m.texts[m.index].y + 2);
      const d = m.items[m.index].desc;
      m.descr.setText(d || '').setVisible(!!d);
    };
    m.destroy = () => m.parts.forEach((p) => p.destroy());
    m.show();
    return m;
  }

  closeMenus() {
    let m = this.menu;
    while (m) { m.destroy(); m = m.parent; }
    this.menu = null;
  }

  updateMenu(s) {
    const m = this.menu;
    if (!m) return;
    if (s.upPressed) { m.index = (m.index + m.items.length - 1) % m.items.length; m.show(); Audio.sfx('cursor'); }
    if (s.downPressed) { m.index = (m.index + 1) % m.items.length; m.show(); Audio.sfx('cursor'); }
    if (s.cancel && m.parent) { Audio.sfx('cancel'); m.destroy(); this.menu = m.parent; return; }
    if (s.confirm) {
      const it = m.items[m.index];
      if (it.disabled) { Audio.sfx('cancel'); this.say(it.why || "You can't do that now."); return; }
      Audio.sfx('confirm');
      it.act();
    }
  }

  skillMenu(f) {
    const items = f.skills.map((id) => {
      const sk = this.B.skills[id];
      const used = sk.oncePerBattle && f.used && f.used[id];
      const disabled = f.fp < sk.fp || used;
      return {
        label: `${sk.name}  (${sk.fp})`, desc: sk.desc, disabled,
        why: used ? `${sk.name} can be used once per battle.` : `Not enough Faith for ${sk.name}.`,
        act: () => {
          if (sk.target === 'enemy') this.chooseTarget('enemy', (t) => this.doSkill(f, id, t));
          else if (sk.target === 'ally') this.chooseTarget('ally', (t) => this.doSkill(f, id, t));
          else this.run(() => this.doSkill(f, id, null));
        },
      };
    });
    this.menu = this.makeMenu(items, 330, 330, 'Skill (Faith cost)', this.menu);
  }

  itemMenu(f) {
    const items = Object.entries(this.B.items).map(([id, it]) => {
      const n = State.items[id] || 0;
      return {
        label: `${it.name}  x${n}`, desc: it.desc, disabled: n <= 0, why: `No ${it.name} left.`,
        act: () => this.chooseTarget('ally', (t) => this.doItem(f, id, t)),
      };
    });
    this.menu = this.makeMenu(items, 330, 330, 'Item', this.menu);
  }

  chooseTarget(kind, then) {
    const list = kind === 'enemy' ? this.alive(this.enemies) : this.party.filter((p) => p.hp > 0);
    this.target = { list, index: 0, then, kind };
    if (kind === 'ally') this.target.index = Math.max(0, list.indexOf(this.active));
    this.mode = 'target';
    this.showCursor();
  }

  showCursor() {
    const t = this.target.list[this.target.index];
    this.cursor.setPosition(t.sprite.x, t.sprite.y - 128).setVisible(true);
    this.say(this.target.kind === 'enemy' ? `Target: ${t.name}` : `Use on: ${t.name}  (${t.hp}/${t.maxHp})`);
  }

  updateTarget(s) {
    const T = this.target;
    const n = T.list.length;
    if (s.upPressed || s.leftPressed) { T.index = (T.index + n - 1) % n; this.showCursor(); Audio.sfx('cursor'); }
    if (s.downPressed || s.rightPressed) { T.index = (T.index + 1) % n; this.showCursor(); Audio.sfx('cursor'); }
    if (s.cancel) {
      Audio.sfx('cancel'); this.cursor.setVisible(false); this.mode = 'command'; this.say(`${this.active.name}'s turn.`); return; }
    if (s.confirm) {
      Audio.sfx('confirm');
      this.cursor.setVisible(false);
      const t = T.list[T.index];
      this.run(() => T.then(t));
    }
  }

  run(fn) {
    this.closeMenus();
    this.cursor.setVisible(false);
    this.clearTip();
    const f = this.active;
    this.act(async () => {
      await fn();
      f.atb = f.goAgain ? 100 : 0;
      f.goAgain = false;
      if (f.hp > 0) { f.sprite.setFrame(0); this.tweens.add({ targets: f.sprite, x: f.home.x, duration: 150 }); }
      this.active = null;
    });
  }

  async doAttack(f, t) {
    this.say(`${f.name} attacks ${t.name}!`);
    Audio.sfx('attack');
    f.sprite.setFrame(2);
    await this.tween({ targets: f.sprite, x: f.home.x - 80, duration: 140, yoyo: true });
    await this.hit(f, t);
  }

  async doDefend(f) {
    f.defending = true;
    Audio.sfx('defend');
    this.say(`${f.name} defends.`);
    f.sprite.setTint(0xa0c8ff);
    await this.wait(500);
    f.sprite.clearTint();
  }

  async doSkill(f, id, t) {
    const sk = this.B.skills[id];
    f.fp -= sk.fp;
    if (sk.oncePerBattle) f.used = { ...(f.used || {}), [id]: true };
    f.sprite.setFrame(2);
    Audio.sfx('skill');
    this.say(`${f.name} uses ${sk.name}!`);
    if (id === 'encourage') {
      this.addMurmur('laman', -this.B.murmur.encourage);
      this.addMurmur('lemuel', -this.B.murmur.encourage);
      this.spiMod = Math.min(3, this.spiMod + 1);
      for (const p of this.party) if (p.hp > 0) this.sparkle(p, 0xfff0b0);
      await this.wait(700);
      this.say("Laman and Lemuel's murmuring quiets. The family's Spirit rises.");
      await this.wait(900);
    } else if (id === 'pray') {
      // Pray (1 Nephi 2:16): Faith returns to everyone, and the brothers are calmed a little.
      const tint = this.add.rectangle(0, 0, this.scale.width, this.scale.height, 0xfff0c0, 0).setOrigin(0).setDepth(890);
      await this.tween({ targets: tint, fillAlpha: 0.2, duration: 400, yoyo: true });
      tint.destroy();
      Audio.sfx('heal');
      for (const p of this.party) {
        if (p.hp <= 0) continue;
        p.fp = Math.min(p.maxFp, p.fp + sk.faith);
        this.sparkle(p, 0xbcd4ff);
        this.floatText(p, '+' + sk.faith + ' Faith', '#a0c8ff');
      }
      this.addMurmur('laman', -sk.murmur);
      this.addMurmur('lemuel', -sk.murmur);
      await this.wait(900);
      this.say('Faith returns. Laman and Lemuel grow a little calmer.');
      await this.wait(700);
    } else if (id === 'goanddo') {
      // Go and Do (1 Nephi 3:7): Nephi's gauge fills again at once.
      f.used = { ...(f.used || {}), goanddo: true };
      f.goAgain = true;
      this.sparkle(f, 0xffe680);
      await this.wait(500);
      this.say('"I will go and do." Nephi is ready again!');
      await this.wait(800);
    } else if (id === 'dodge') {
      f.dodging = true;
      this.say(`${f.name} watches the sword closely.`);
      await this.wait(700);
    } else if (id === 'shield') {
      const other = this.party.find((p) => p !== f);
      f.shielding = true;
      f.defending = true;
      Audio.sfx('defend');
      f.sprite.setTint(0xa0c8ff);
      this.say(`${f.name} shields ${other ? other.name : 'his brother'}. Blows aimed at him will hit ${f.name} instead, halved.`);
      await this.wait(1100);
      f.sprite.clearTint();
    } else if (id === 'plead') {
      this.anger = Math.max(1, this.anger - sk.calm);
      this.sparkle(f, 0xfff0b0);
      this.say(`${f.name} pleads with his brothers. Their blows grow a little softer.`);
      await this.wait(1100);
    } else if (id === 'bind') {
      Audio.sfx('heal');
      for (const p of this.party) {
        const amt = Math.round((f.spi + this.spiMod) * 1.2 + 8);
        p.hp = Math.min(p.maxHp, p.hp + amt);
        this.sparkle(p, 0x90ffa0);
        this.floatText(p, '+' + amt, '#90ff90');
      }
      await this.wait(900);
    } else if (id === 'befaithful') {
      this.spiMod = Math.min(4, this.spiMod + 2);
      this.addMurmur('laman', -sk.murmur);
      this.addMurmur('lemuel', -sk.murmur);
      for (const p of this.party) if (p.hp > 0) this.sparkle(p, 0xfff0b0);
      await this.wait(700);
      this.say('"Let us be faithful." The whole family\'s Spirit rises.');
      await this.wait(900);
    } else if (id === 'mend') {
      const amt = Math.round((f.spi + this.spiMod) * 2.2 + 12);
      t.hp = Math.min(t.maxHp, t.hp + amt);
      Audio.sfx('heal');
      this.sparkle(t, 0x90ffa0);
      this.floatText(t, '+' + amt, '#90ff90');
      await this.wait(800);
    } else {
      await this.tween({ targets: f.sprite, x: f.home.x - 80, duration: 140, yoyo: true });
      for (let i = 0; i < (sk.hits || 1); i++) {
        if (t.hp <= 0) break;
        await this.hit(f, t, sk.power || 1);
      }
    }
    this.refreshUi();
  }

  async doItem(f, id, t) {
    const it = this.B.items[id];
    State.items[id]--;
    this.say(`${f.name} gives ${it.name} to ${t.name}.`);
    if (it.hp) { t.hp = Math.min(t.maxHp, t.hp + it.hp); this.floatText(t, '+' + it.hp, '#90ff90'); }
    if (it.fp) { t.fp = Math.min(t.maxFp, t.fp + it.fp); this.floatText(t, '+' + it.fp + ' Faith', '#a0c8ff'); }
    Audio.sfx('heal');
    this.sparkle(t, 0x90ffa0);
    await this.wait(800);
    this.refreshUi();
  }

  sparkle(f, tint) {
    const g = this.add.image(f.sprite.x, f.sprite.y - 60, 'glow').setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setScale(0.5).setDepth(2500);
    this.tweens.add({ targets: g, scale: 2.4, alpha: 0, duration: 700, onComplete: () => g.destroy() });
  }

  // ---------- end of battle ----------
  checkEnd() {
    if (this.cfg) {
      if (this.cfg.flee ? this.fled : this.turns >= this.cfg.turns) { this.endured(); return true; }
      return false;
    }
    if (this.alive(this.enemies).length === 0) { this.win(); return true; }
    if (this.alive(this.party).length === 0) { this.lose(); return true; }
    return false;
  }

  async win() {
    this.mode = 'end';
    this.closeMenus();
    this.active = null;
    this.cursor.setVisible(false);
    const B = this.B;
    const xp = this.enemies.reduce((sum, e) => sum + e.xp, 0);
    const lines = [`Victory!  Each standing family member gains ${xp} experience.`];
    let leveled = false;
    Audio.playMusic('victory', 200);
    for (const f of this.party) {
      if (f.hp > 0) f.sprite.setFrame(2);
      const p = State.party[f.id];
      p.hp = Math.max(1, f.hp); p.fp = f.fp;
      if (f.hp <= 0) continue;
      p.xp += xp;
      while (p.xp >= p.lv * B.levels.xpPerLevel) {
        p.xp -= p.lv * B.levels.xpPerLevel;
        p.lv++;
        const st = State.stats(B, f.id);
        p.hp = Math.min(st.maxHp, p.hp + Math.round(st.maxHp * 0.2));
        lines.push(`${f.name} reached level ${p.lv}!`);
        leveled = true;
      }
    }
    for (const e of this.enemies) {
      if (e.drop && Math.random() < 0.5) {
        State.items[e.drop] = (State.items[e.drop] || 0) + 1;
        lines.push(`Found ${B.items[e.drop].name}.`);
      }
    }
    this.addMurmur('laman', B.murmur.victory);
    this.addMurmur('lemuel', B.murmur.victory);
    this.say('Victory!');
    await this.wait(600);
    this.showResult(lines.join('\n'));
    if (leveled) this.time.delayedCall(700, () => Audio.sfx('level_up'));
    this.result = { won: true };
  }

  async endured() {
    this.mode = 'end';
    this.closeMenus();
    this.active = null;
    this.cursor.setVisible(false);
    this.clearTip();
    for (const f of this.party) { State.party[f.id].hp = f.hp; State.party[f.id].fp = f.fp; }
    for (const e of this.enemies) { e.sprite.clearTint(); e.charging = false; }
    this.say('...');
    await this.wait(700);
    this.showResult(this.cfg.done);
    this.result = { won: true };
  }

  async lose() {
    this.mode = 'end';
    this.closeMenus();
    this.active = null;
    this.cursor.setVisible(false);
    for (const f of this.party) { State.party[f.id].hp = 1; State.party[f.id].fp = f.fp; }
    await this.wait(600);
    this.showResult('The family falls back to rest and recover.\nNothing is lost but time.');
    this.result = { won: false };
  }

  showResult(text) {
    const { width: W } = this.scale;
    this.panel(W / 2 - 360, 140, 720, 230, 2000);
    this.add.text(W / 2, 255, text, { fontFamily: FONT, fontSize: '24px', color: '#ffffff', align: 'center', lineSpacing: 10, wordWrap: { width: 660 } })
      .setOrigin(0.5).setDepth(2001);
    this.add.text(W / 2, 352, 'Press Enter', { fontFamily: FONT, fontSize: '17px', color: '#d9c08a', fontStyle: 'italic' }).setOrigin(0.5).setDepth(2001);
    this.time.delayedCall(500, () => { this.endReady = true; });
  }

  finish() {
    if (this.finished) return;
    this.finished = true;
    Audio.sfx('confirm');
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      const done = this.onDone;
      const result = this.result;
      this.scene.stop();
      done(result);
    });
  }
}
