// The map you walk around on: tiles, Nephi, other characters, doors, and story scripts.
import { Controls } from '../systems/Controls.js';
import { State } from '../systems/State.js';
import { DIRS } from './BootScene.js';
import { Audio } from '../systems/Audio.js';

const TILE = 32;
const SPEED = 110;       // player walk speed (pixels per second, before 2x zoom)
const NPC_SPEED = 90;    // walk speed in cutscenes
const DIR_VEC = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };

// Feet position of a tile (sprites are anchored at their feet).
const tileToPx = (tx, ty) => ({ x: tx * TILE + TILE / 2, y: ty * TILE + TILE - 2 });

export class WorldScene extends Phaser.Scene {
  constructor() { super('World'); }

  init(data) { this.startData = data || {}; }

  create() {
    this.controls = new Controls(this);
    this.cameras.main.setZoom(2).setRoundPixels(true);
    this.legend = this.cache.json.get('tiles').legend;
    this.scripts = this.cache.json.get('scripts');
    this.chars = this.cache.json.get('characters');
    this.actors = {};
    this.mapObjects = [];
    this.busy = false;
    this.lockUntil = 0;
    this.musicOverride = false; // true while a script has chosen the music

    this.player = this.makeActor('player', 'nephi', 0, 0, 'down');
    this.player.body.moves = true;

    const go = () => this.begin();
    const ui = this.scene.get('UI');
    if (ui && ui.ready) go(); else this.game.events.once('ui-ready', go);
  }

  get ui() { return this.scene.get('UI'); }
  get vision() { return this.scene.get('Vision'); }

  begin() {
    if (this.startData.continue && State.map) {
      this.loadMap(State.map, State.pos.x, State.pos.y, State.pos.dir);
      this.ui.setObjective(State.objective);
      this.ui.fade('in', 600);
    } else {
      State.reset();
      this.musicOverride = true; // the intro picks its own music
      this.overrideMusic = 'sacred';
      this.loadMap('lehi_house', 6, 7, 'right');
      this.runScript('intro');
    }
  }

  // ---------- map ----------
  loadMap(id, tx, ty, dir, opts = {}) {
    const m = this.cache.json.get('map-' + id);
    if (!m) throw new Error('Unknown map: ' + id);
    this.mapId = id;
    this.mapData = m;

    // Clear the old map.
    this.mapObjects.forEach((o) => o.destroy());
    this.mapObjects = [];
    for (const [key, a] of Object.entries(this.actors)) if (key !== 'player') a.destroy();
    this.actors = { player: this.player };
    this.stopEffects();
    this.clearChase();

    // Tiles that change once a flag is set (for example the altar after it is built).
    const rows = m.rows.map((r) => r);
    for (const ch of m.changes || []) {
      if (State.check(ch)) rows[ch.y] = rows[ch.y].slice(0, ch.x) + ch.ch + rows[ch.y].slice(ch.x + 1);
    }
    this.rows = rows;
    const h = rows.length;
    const w = rows[0].length;
    const data = rows.map((r) => [...r].map((ch) => (this.legend[ch] ? this.legend[ch].tile : 0)));
    const map = this.make.tilemap({ data, tileWidth: TILE, tileHeight: TILE });
    const ts = map.addTilesetImage('tiles', 'tiles', TILE, TILE, 0, 0);
    const layer = map.createLayer(0, ts, 0, 0).setDepth(-10);
    layer.forEachTile((t) => {
      const ch = rows[t.y][t.x];
      if (this.legend[ch] && this.legend[ch].solid) t.setCollision(true, true, true, true, false);
    });
    layer.calculateFacesWithin(0, 0, w, h);
    this.layer = layer;
    this.mapObjects.push(map, layer);
    this.mapSize = { w: w * TILE, h: h * TILE };

    this.physics.world.setBounds(0, 0, w * TILE, h * TILE);
    this.cameras.main.setBounds(0, 0, w * TILE, h * TILE);
    this.mapObjects.push(this.physics.add.collider(this.player, layer));

    // Characters on this map.
    for (const n of m.npcs || []) {
      if (!State.check(n)) continue;
      const a = this.makeActor(n.id, n.char || n.id, n.x, n.y, n.dir || 'down');
      a.def = n;
      if (n.pose) this.setPose(a, n.pose, n.x, n.y);
    }

    // Who you control: Nephi, or Laman during his turn at Laban's house (1 Nephi 3:11-14).
    const as = State.has('playingLaman') ? 'laman' : 'nephi';
    if (this.player.charId !== as) { this.player.charId = as; this.player.setTexture('walk-' + as, 1); }
    this.placePlayer(tx, ty, dir);
    this.player.setVisible(!opts.hidePlayer);
    if (opts.hidePlayer) {
      this.cameras.main.stopFollow();
      this.cameras.main.centerOn(tx * TILE + TILE / 2, ty * TILE + TILE / 2);
    } else {
      this.cameras.main.startFollow(this.player, true, 1, 1, 0, 24);
    }
    State.map = id;
    State.pos = { x: tx, y: ty, dir };
    this.ui && this.ui.showMapName && this.ui.showMapName(m.name);
    if (!this.musicOverride) Audio.playMusic(m.music || 'none');
    this.walked = 0;
    this.nextEncounter = this.rollEncounter();
    if (this.ui && this.ui.setTint) this.ui.setTint(m.tint || 'none');
    this.setupChase();
    // A script that runs when you arrive (only if its conditions match).
    // It waits until any script that is running now (like the door fade) has finished.
    const enter = (m.onEnter || []).find((e) => State.check(e));
    this.pendingEnter = enter ? enter.script : null;
    if (enter && !this.busy) this.time.delayedCall(50, () => this.flushEnter());
  }

  flushEnter() {
    const script = this.pendingEnter;
    if (!script || this.busy) return;
    this.pendingEnter = null;
    this.runScript(script).then(() => this.autoSave());
  }

  // ---------- chases (Laban's servants, 1 Nephi 3:25-27) ----------
  // A map's "chase" makes characters run after Nephi. If one catches him, a battle starts;
  // afterwards they start again from where they came in. See docs/EDITING.md.
  setupChase() {
    // "chase" can be one entry or a list; the first whose flags match is used.
    const list = [].concat(this.mapData.chase || []);
    const c = list.find((e) => State.check(e));
    if (!c) return;
    this.chase = { def: c, list: [], posts: [], startAt: this.time.now + (c.delay ?? 1500) };
    this.placePosts();
  }

  // Servants already standing in the streets (posts). They join the chase when Nephi comes close.
  placePosts() {
    const c = this.chase;
    c.posts.forEach((s) => s.destroy());
    c.posts = (c.def.posts || []).map(([x, y]) => {
      const s = this.makeChaser(x, y);
      s.waiting = true;
      return s;
    });
  }

  makeChaser(x, y) {
    const c = this.chase;
    const p = tileToPx(x, y);
    const s = this.physics.add.sprite(p.x, p.y, 'walk-' + c.def.char, 1).setOrigin(0.5, 1);
    s.body.setSize(18, 12).setOffset(7, 34);
    s.charId = c.def.char;
    s.dir = 'down';
    s.lag = Math.random() * 0.15; // each one a little slower, so they don't stack up
    this.physics.add.collider(s, this.layer);
    return s;
  }

  clearChase() {
    if (this.chase) { this.chase.list.forEach((s) => s.destroy()); this.chase.posts.forEach((s) => s.destroy()); }
    this.chase = null;
  }

  spawnChasers() {
    const c = this.chase;
    c.list.push(...c.def.spawn.map(([x, y]) => this.makeChaser(x, y)));
    Audio.sfx('encounter');
  }

  async updateChase() {
    const c = this.chase;
    if (!c || this.busy) { if (c) c.list.forEach((s) => { s.setVelocity(0, 0); s.anims.stop(); }); return; }
    const p = this.player;
    // Posted servants who spot Nephi join in.
    const R = (c.def.postRadius || 5) * TILE;
    for (const s of [...c.posts]) {
      s.setDepth(s.y);
      if (Math.hypot(p.x - s.x, p.y - s.y) < R) {
        c.posts.splice(c.posts.indexOf(s), 1);
        s.waiting = false;
        c.list.push(s);
        this.floatMark(s);
      }
    }
    if (!c.spawned) {
      // They come in only once Nephi has a head start (at least 5 tiles from where they appear).
      const near = c.def.spawn.some(([x, y]) => { const q = tileToPx(x, y); return Math.hypot(q.x - p.x, q.y - p.y) < 160; });
      if (this.time.now >= c.startAt && !near) { this.spawnChasers(); c.spawned = true; }
    }
    for (const s of c.list) {
      s.setDepth(s.y);
      const dx = p.x - s.x, dy = p.y - s.y;
      const d = Math.hypot(dx, dy);
      if (d < 16) {
        // Caught: fight, then they start over from where they came in.
        c.list.forEach((o) => o.destroy());
        c.list = [];
        await this.runScript([{ battle: c.def.battle }]);
        // Afterwards the ones from the door come again, with a head start for Nephi.
        if (this.chase === c) { c.startAt = this.time.now + (c.def.delay ?? 1500) + 2000; c.spawned = false; }
        return;
      }
      // Head for the next tile on the shortest path, so market stalls and walls don't stop them.
      const goal = this.nextStep(s, p);
      const gx = goal.x - s.x, gy = goal.y - s.y, gd = Math.hypot(gx, gy) || 1;
      const sp = (c.def.speed || 70) * (1 - s.lag);
      s.setVelocity((gx / gd) * sp, (gy / gd) * sp);
      const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      s.anims.play(`${s.charId}-walk-${dir}`, true);
    }
  }

  // Shortest walkable path (breadth-first over the tiles) from a chaser to Nephi.
  // Returns the point to walk toward next; recomputed a few times a second.
  nextStep(s, target) {
    const now = this.time.now;
    if (s.pathAt && now - s.pathAt < 300 && s.goal) {
      if (Math.hypot(s.goal.x - s.x, s.goal.y - (s.y - 6)) > 4) return { x: s.goal.x, y: s.goal.y + 6 };
    }
    s.pathAt = now;
    const ft = (a) => ({ x: Math.floor(a.x / TILE), y: Math.floor((a.y - 6) / TILE) });
    const a = ft(s), b = ft(target);
    const w = this.rows[0].length, h = this.rows.length;
    const solid = (x, y) => x < 0 || y < 0 || x >= w || y >= h || !!(this.legend[this.rows[y][x]] || {}).solid;
    const prev = new Map();
    const key = (x, y) => y * w + x;
    const q = [[a.x, a.y]];
    prev.set(key(a.x, a.y), null);
    let found = false;
    while (q.length && !found) {
      const [x, y] = q.shift();
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (solid(nx, ny) || prev.has(key(nx, ny))) continue;
        prev.set(key(nx, ny), [x, y]);
        if (nx === b.x && ny === b.y) { found = true; break; }
        q.push([nx, ny]);
      }
    }
    if (!found) { s.goal = null; return { x: target.x, y: target.y }; }
    // Walk back from Nephi to the first step.
    let cur = [b.x, b.y], step = cur;
    while (cur && !(cur[0] === a.x && cur[1] === a.y)) { step = cur; cur = prev.get(key(cur[0], cur[1])); }
    if (step[0] === b.x && step[1] === b.y) { s.goal = null; return { x: target.x, y: target.y }; }
    s.goal = { x: step[0] * TILE + TILE / 2, y: step[1] * TILE + TILE / 2 };
    return { x: s.goal.x, y: s.goal.y + 6 };
  }

  // A "!" over a servant who has just spotted Nephi.
  floatMark(s) {
    const t = this.add.text(s.x, s.y - 52, '!', { fontFamily: 'Georgia, serif', fontSize: '18px', color: '#ffe680', fontStyle: 'bold' })
      .setOrigin(0.5).setDepth(6000).setStroke('#000000', 3);
    this.tweens.add({ targets: t, y: t.y - 10, alpha: 0, duration: 700, delay: 300, onComplete: () => t.destroy() });
  }

  rollEncounter() {
    const e = this.mapData && this.mapData.encounters;
    if (!e) return Infinity;
    return Phaser.Math.Between(e.distance[0], e.distance[1]);
  }

  // Change one map tile while playing (for example, Lehi builds the altar).
  setTile(x, y, ch) {
    const t = this.layer.getTileAt(x, y);
    const L = this.legend[ch];
    if (!t || !L) return;
    t.index = L.tile;
    t.setCollision(!!L.solid, !!L.solid, !!L.solid, !!L.solid);
    this.rows[y] = this.rows[y].slice(0, x) + ch + this.rows[y].slice(x + 1);
  }

  // Starts a battle and waits for it to finish. Losing never ends the game.
  async startBattle(group, opts = {}) {
    const B = this.cache.json.get('battle');
    State.ensureParty(B);
    this.player.setVelocity(0, 0);
    this.player.anims.stop();
    Audio.sfx('encounter');
    Audio.playMusic('battle', 300);
    this.cameras.main.flash(250, 255, 255, 255);
    this.cameras.main.shake(300, 0.006);
    await new Promise((r) => this.time.delayedCall(450, r));
    const result = await new Promise((resolve) => {
      this.scene.setVisible(false, 'UI');
      this.scene.pause();
      this.scene.launch('Battle', { group, tutorial: opts.tutorial, onDone: resolve });
    });
    this.scene.resume();
    this.scene.setVisible(true, 'UI');
    Audio.playMusic(this.musicOverride ? this.overrideMusic : (this.mapData.music || 'none'));
    this.walked = 0;
    this.nextEncounter = this.rollEncounter();
    if (!result.won) {
      State.healParty(B);
      const r = this.mapData.respawn;
      if (r) this.placePlayer(r.x, r.y, r.dir || 'down');
      await this.ui.showNarration({ text: 'The family rests and recovers. Everyone is back to full health.' });
    }
    State.save();
    return result;
  }

  // A Temptation battle (data/temptation.json). It always ends in Nephi's favor.
  async startTemptation(id) {
    this.player.setVelocity(0, 0);
    this.player.anims.stop();
    Audio.sfx('whisper');
    await this.ui.fade('out', 900);
    await new Promise((resolve) => {
      this.scene.setVisible(false, 'UI');
      this.scene.pause();
      this.scene.launch('Temptation', { id, onDone: resolve });
    });
    this.scene.resume();
    this.scene.setVisible(true, 'UI');
    Audio.playMusic(this.musicOverride ? this.overrideMusic : (this.mapData.music || 'none'));
    await this.ui.fade('in', 700);
    State.save();
  }

  // ---------- characters ----------
  makeActor(key, charId, tx, ty, dir) {
    const p = tileToPx(tx, ty);
    const s = this.physics.add.sprite(p.x, p.y, 'walk-' + charId, DIRS.indexOf(dir) * 3 + 1);
    s.setOrigin(0.5, 1);
    s.body.setSize(18, 12).setOffset(7, 34);
    s.charId = charId;
    s.dir = dir;
    s.pose = 'stand';
    if (key !== 'player') {
      s.body.setImmovable(true);
      s.body.moves = false; // body follows the sprite, so tweens can move it
      this.mapObjects.push(this.physics.add.collider(this.player, s));
    }
    this.actors[key] = s;
    return s;
  }

  placePlayer(tx, ty, dir) {
    const p = tileToPx(tx, ty);
    this.player.body.reset(p.x, p.y);
    this.player.setPosition(p.x, p.y);
    this.face(this.player, dir);
  }

  face(a, dir) {
    a.dir = dir;
    a.anims.stop();
    a.setFrame(DIRS.indexOf(dir) * 3 + 1);
  }

  setPose(a, pose, tx, ty) {
    a.pose = pose;
    a.setScale(1).setAngle(0);
    if (a.glowFx) { a.glowFx.destroy(); a.glowFx = null; }
    if (tx !== undefined) {
      const p = tileToPx(tx, ty);
      a.setPosition(p.x, p.y);
    }
    if (pose === 'kneel') {
      this.face(a, a.dir);
      a.setScale(1, 0.8);
    } else if (pose === 'lying') {
      // Lying on the bed: drawn over the 2-tile bed, head on the pillow.
      this.face(a, 'down');
      a.setPosition(tx * TILE + TILE / 2, (ty + 2) * TILE - 8);
      a.body.enable = false;
      a.glowFx = this.add.image(a.x, a.y - 24, 'glow').setScale(1.4).setTint(0xfff0b0).setAlpha(0.25)
        .setBlendMode(Phaser.BlendModes.ADD).setDepth(a.y + 1);
      this.tweens.add({ targets: a.glowFx, alpha: 0.5, duration: 1400, yoyo: true, repeat: -1 });
      this.mapObjects.push(a.glowFx);
    } else {
      a.body.enable = true;
      this.face(a, a.dir);
    }
  }

  walkActor(a, path) {
    return new Promise((resolve) => {
      const steps = path.map(([tx, ty]) => tileToPx(tx, ty));
      const isPlayer = a === this.player;
      if (isPlayer) a.body.moves = false;
      const next = () => {
        const p = steps.shift();
        if (!p) {
          this.face(a, a.dir);
          if (isPlayer) { a.body.reset(a.x, a.y); a.body.moves = true; }
          return resolve();
        }
        const dx = p.x - a.x, dy = p.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 1) return next();
        a.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        a.anims.play(`${a.charId}-walk-${a.dir}`, true);
        this.tweens.add({ targets: a, x: p.x, y: p.y, duration: (dist / NPC_SPEED) * 1000, onComplete: next });
      };
      next();
    });
  }

  // ---------- scripts ----------
  async runScript(idOrSteps) {
    const steps = typeof idOrSteps === 'string' ? this.scripts[idOrSteps] : idOrSteps;
    if (!steps) { console.warn('No script', idOrSteps); return; }
    const outer = !this.busy;
    this.busy = true;
    this.player.setVelocity(0, 0);
    this.player.anims.stop();
    this.face(this.player, this.player.dir);
    try {
      for (const step of steps) await this.runStep(step);
    } catch (e) {
      console.error('Script error', e);
    }
    if (outer) {
      this.busy = false;
      this.lockUntil = this.time.now + 250;
      if (this.pendingEnter) this.flushEnter();
    }
  }

  async runStep(c) {
    const ui = this.ui;
    const wait = (ms) => new Promise((r) => this.time.delayedCall(ms, r));
    const who = (k) => this.actors[k];

    if (c.if !== undefined || c.unless !== undefined) {
      if (c.then || c.else) {
        const branch = State.check(c) ? c.then : c.else;
        if (branch) for (const s of branch) await this.runStep(s);
        return;
      }
      if (!State.check(c)) return; // conditional single step
    }

    if (c.say) {
      const ch = this.chars[c.say] || { name: c.say };
      const speaker = who(c.say);
      if (speaker && speaker !== this.player && speaker.pose === 'stand' && speaker.visible) {
        const dx = this.player.x - speaker.x, dy = this.player.y - speaker.y;
        if (Math.hypot(dx, dy) < 80) this.face(speaker, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
      }
      await ui.showDialogue({ name: ch.name, face: ch.portrait ? 'face-' + c.say : null, mood: c.face || 'calm', text: c.text, ref: c.ref });
    } else if (c.narrate) {
      await ui.showNarration({ text: c.narrate, ref: c.ref, pos: c.pos });
    } else if (c.flag) {
      State.set(c.flag);
    } else if (c.unflag) {
      State.set(c.unflag, false);
    } else if (c.journal) {
      if (State.addJournal(c.journal)) ui.journalAdded(c.journal);
    } else if (c.objective !== undefined) {
      State.objective = c.objective;
      ui.setObjective(c.objective);
    } else if (c.tip) {
      ui.showTip(c.tip);
    } else if (c.fade) {
      await ui.fade(c.fade, c.ms ?? 600, c.color);
    } else if (c.wait) {
      await wait(c.wait);
    } else if (c.goto) {
      this.loadMap(c.goto, c.x, c.y, c.dir || 'down', { hidePlayer: c.hidePlayer });
    } else if (c.show) {
      const a = who(c.show) || this.makeActor(c.show, c.char || c.show, c.x, c.y, c.dir || 'down');
      a.setVisible(true);
      a.body.enable = true;
      const p = tileToPx(c.x, c.y);
      a.setPosition(p.x, p.y);
      this.face(a, c.dir || a.dir);
    } else if (c.hide) {
      const a = who(c.hide);
      if (a) { a.setVisible(false); a.body.enable = false; if (a.glowFx) a.glowFx.setVisible(false); }
    } else if (c.walk) {
      const a = c.walk === 'player' ? this.player : who(c.walk);
      if (a) await this.walkActor(a, c.path);
    } else if (c.place) {
      if (c.place === 'player') this.placePlayer(c.x, c.y, c.dir || this.player.dir);
      else { const a = who(c.place); if (a) { const p = tileToPx(c.x, c.y); a.setPosition(p.x, p.y); if (c.dir) this.face(a, c.dir); } }
    } else if (c.face) {
      const a = c.face === 'player' ? this.player : who(c.face);
      if (a) this.face(a, c.dir);
    } else if (c.pose) {
      const a = who(c.who);
      if (a) {
        if (c.dir) a.dir = c.dir;
        const tx = c.x ?? Math.floor(a.x / TILE), ty = c.y ?? Math.floor((a.y - 4) / TILE);
        this.setPose(a, c.pose, tx, ty);
      }
    } else if (c.effect) {
      await this.effect(c);
    } else if (c.vision) {
      await this.vision.step(c.vision);
    } else if (c.save) {
      this.savePosition();
      State.save();
    } else if (c.endSlice) {
      await ui.showBanner(c.title || 'End of the playable slice', c.text || 'Thank you for playing!');
    } else if (c.battle) {
      const res = await this.startBattle(c.battle, { tutorial: c.tutorial });
      if (res.won && c.ifWon) for (const s of c.ifWon) await this.runStep(s);
    } else if (c.temptation) {
      await this.startTemptation(c.temptation);
    } else if (c.tile) {
      this.setTile(c.x, c.y, c.tile);
    } else if (c.run) {
      await this.runScript(c.run);
    } else if (c.tint) {
      ui.setTint(c.tint);
    } else if (c.heal) {
      State.healParty(this.cache.json.get('battle'));
    } else if (c.item) {
      State.ensureParty(this.cache.json.get('battle'));
      State.items[c.item] = (State.items[c.item] || 0) + (c.count || 1);
    } else if (c.music) {
      // "map" goes back to the map's own music; anything else overrides it.
      this.musicOverride = c.music !== 'map';
      this.overrideMusic = c.music;
      Audio.playMusic(c.music === 'map' ? (this.mapData.music || 'none') : c.music);
    } else if (c.sfx) {
      Audio.sfx(c.sfx);
    } else {
      console.warn('Unknown script step', c);
    }
  }

  savePosition() {
    const tx = Math.floor(this.player.x / TILE), ty = Math.floor((this.player.y - 4) / TILE);
    State.pos = { x: tx, y: ty, dir: this.player.dir };
    State.map = this.mapId;
  }

  // ---------- visual effects ----------
  async effect(c) {
    if (c.effect === 'pillar') {
      const x = c.x * TILE + TILE / 2, y = c.y * TILE + TILE / 2;
      const col = this.add.image(x, y - 40, 'glow').setScale(1.2, 5).setTint(0xffa030).setAlpha(0)
        .setBlendMode(Phaser.BlendModes.ADD).setDepth(5000);
      const core = this.add.image(x, y - 30, 'glow').setScale(0.6, 3.5).setTint(0xfff0b0).setAlpha(0)
        .setBlendMode(Phaser.BlendModes.ADD).setDepth(5001);
      const emitter = this.add.particles(x, y, 'glow', {
        lifespan: 1100, speedY: { min: -110, max: -50 }, speedX: { min: -14, max: 14 },
        scale: { start: 0.45, end: 0 }, alpha: { start: 0.9, end: 0 },
        tint: [0xffdd66, 0xff8822, 0xffffff], blendMode: 'ADD', frequency: 18,
        x: { min: -10, max: 10 },
      }).setDepth(5002);
      this.fx = [col, core, emitter];
      this.cameras.main.flash(500, 255, 220, 150);
      Audio.sfx('pillar');
      this.tweens.add({ targets: [col, core], alpha: 0.9, duration: 700 });
      this.tweens.add({ targets: col, scaleX: 1.4, duration: 300, yoyo: true, repeat: -1 });
    } else if (c.effect === 'pillarEnd') {
      const fx = this.fx || [];
      this.fx = null;
      fx.forEach((o) => { if (o.stop) o.stop(); });
      await new Promise((r) => this.tweens.add({ targets: fx.filter((o) => !o.stop), alpha: 0, duration: 900, onComplete: r }));
      this.time.delayedCall(1200, () => fx.forEach((o) => o.destroy()));
    } else if (c.effect === 'light') {
      // A soft light from above on someone (shown only as light).
      // At a tile (x, y), on someone ("who"), or on Nephi.
      const a = c.x !== undefined ? tileToPx(c.x, c.y) : (c.who ? this.actors[c.who] : this.player);
      const g = this.add.image(a.x, a.y - 60, 'glow').setOrigin(0.5, 0.5).setScale(0.8, 4).setTint(0xfff2c0).setAlpha(0)
        .setBlendMode(Phaser.BlendModes.ADD).setDepth(5000);
      const halo = this.add.image(a.x, a.y - 20, 'glow').setScale(1.2).setTint(0xfff8e0).setAlpha(0)
        .setBlendMode(Phaser.BlendModes.ADD).setDepth(5001);
      this.fx = [g, halo];
      Audio.sfx('vision');
      this.tweens.add({ targets: [g, halo], alpha: 0.8, duration: 1200 });
      this.tweens.add({ targets: halo, scale: 1.5, duration: 1400, yoyo: true, repeat: -1 });
      await new Promise((r) => this.time.delayedCall(1200, r));
    } else if (c.effect === 'lightEnd') {
      const fx = this.fx || [];
      this.fx = null;
      await new Promise((r) => this.tweens.add({ targets: fx, alpha: 0, duration: 900, onComplete: r }));
      fx.forEach((o) => o.destroy());
    } else if (c.effect === 'tremble') {
      const a = this.actors[c.who];
      if (!a) return;
      const x0 = a.x;
      await new Promise((r) => this.tweens.add({ targets: a, x: x0 + 1, duration: 50, yoyo: true, repeat: Math.floor((c.ms || 1200) / 100), onComplete: () => { a.x = x0; r(); } }));
    } else if (c.effect === 'shake') {
      this.cameras.main.shake(c.ms || 400, 0.004);
    }
  }

  stopEffects() {
    if (this.fx) { this.fx.forEach((o) => o.destroy()); this.fx = null; }
  }

  // ---------- each frame ----------
  update(time) {
    const s = this.controls.update();
    for (const a of Object.values(this.actors)) {
      a.setDepth(a.y);
      if (a.glowFx) a.glowFx.setDepth(a.y + 1);
    }
    const p = this.player;
    if (this.busy || !this.ui || !this.ui.ready || this.ui.isBlocking() || time < this.lockUntil) {
      if (!this.busy) { p.setVelocity(0, 0); p.anims.stop(); if (p.anims.currentAnim) this.face(p, p.dir); }
      if (this.chase) this.chase.list.forEach((c) => { c.setVelocity(0, 0); c.anims.stop(); });
      return;
    }

    let vx = (s.right ? 1 : 0) - (s.left ? 1 : 0);
    let vy = (s.down ? 1 : 0) - (s.up ? 1 : 0);
    if (vx || vy) {
      const len = Math.hypot(vx, vy);
      p.setVelocity((vx / len) * SPEED, (vy / len) * SPEED);
      // Face the direction just pressed; keep facing when moving diagonally.
      let dir = p.dir;
      if (vy && !vx) dir = vy > 0 ? 'down' : 'up';
      else if (vx && !vy) dir = vx > 0 ? 'right' : 'left';
      else if (!(DIR_VEC[dir][0] === vx || DIR_VEC[dir][1] === vy)) dir = vx > 0 ? 'right' : 'left';
      p.dir = dir;
      p.anims.play(`${p.charId}-walk-${dir}`, true);
    } else {
      p.setVelocity(0, 0);
      if (p.anims.isPlaying) this.face(p, p.dir);
    }

    this.updateChase();
    if (s.confirm) { this.tryInteract(); return; }
    this.checkExits();
    this.checkEncounter(vx || vy);
  }

  checkEncounter(moving) {
    const e = this.mapData.encounters;
    if (!e || !moving || this.busy || !State.check(e)) return;
    this.walked += SPEED * (this.game.loop.delta / 1000);
    if (this.walked < this.nextEncounter) return;
    const group = Phaser.Utils.Array.GetRandom(e.groups);
    this.runScript([{ battle: group }]).then(() => this.autoSave());
  }

  feetTile(a = this.player) {
    return { x: Math.floor(a.x / TILE), y: Math.floor((a.y - 6) / TILE) };
  }

  tryInteract() {
    const p = this.player;
    const [dx, dy] = DIR_VEC[p.dir];
    // A point just past the edge of Nephi's feet, in the direction he faces.
    const REACH = 20;
    const px = p.x + dx * (9 + REACH);
    const py = dy < 0 ? p.y - 12 - REACH : dy > 0 ? p.y + REACH : p.y - 6;
    const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);

    for (const [key, a] of Object.entries(this.actors)) {
      if (key === 'player' || !a.visible || !a.def || !a.def.talk) continue;
      const tiles = a.def.tiles || [[Math.floor(a.x / TILE), Math.floor((a.y - 6) / TILE)]];
      if (tiles.some(([x, y]) => x === tx && y === ty)) {
        const entry = a.def.talk.find((t) => State.check(t));
        if (entry) {
          if (a.pose === 'stand') this.face(a, { up: 'down', down: 'up', left: 'right', right: 'left' }[p.dir]);
          this.runScript(entry.script).then(() => this.autoSave());
        }
        return;
      }
    }
    for (const o of this.mapData.objects || []) {
      if (o.x === tx && o.y === ty && State.check(o)) {
        this.runScript(o.script).then(() => this.autoSave());
        return;
      }
    }
  }

  checkExits() {
    const t = this.feetTile();
    for (const e of this.mapData.exits || []) {
      if (e.x === t.x && e.y === t.y && State.check(e)) {
        if (e.sfx !== 'none') Audio.sfx(e.sfx || 'door');
        this.runScript([
          { fade: 'out', ms: 250 },
          { goto: e.to, x: e.tx, y: e.ty, dir: e.dir },
          { save: true },
          { fade: 'in', ms: 250 },
        ]);
        return;
      }
    }
  }

  autoSave() {
    if (!State.has('introDone')) return;
    this.savePosition();
    State.save();
  }
}
