// Developer menu for play-testing. Press F2 (or the ` key) anywhere to open or close it.
// Tabs: Stats (levels, health, faith, stat bonuses, Murmur, items), Teleport (any map and tile),
// Chapters (jump to the start of any part, from data/checkpoints.json) and Flags (story flags).
// It is plain HTML laid over the game, so it is easy to change. It never runs unless you open it.
import { State } from './State.js';

const CSS = `
#devmenu { position: fixed; top: 20px; right: 20px; width: 540px; max-height: calc(100vh - 40px); overflow: auto;
  background: #10162ef2; color: #eee; font: 14px/1.4 system-ui, sans-serif; border: 2px solid #e8dcc0;
  border-radius: 8px; z-index: 1000; box-shadow: 0 6px 30px #000a; }
#devmenu header { display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; background: #1d2a66; }
#devmenu header b { color: #f1dca0; font-size: 16px; }
#devmenu nav { display: flex; gap: 4px; padding: 8px 12px 0; }
#devmenu nav button.on { background: #f1dca0; color: #10162e; }
#devmenu section { padding: 10px 12px 14px; }
#devmenu button { background: #2c3a7a; color: #fff; border: 1px solid #6a78b8; border-radius: 4px; padding: 4px 10px; cursor: pointer; font: inherit; }
#devmenu button:hover { background: #3d4d99; }
#devmenu input, #devmenu select { background: #0a0f24; color: #fff; border: 1px solid #6a78b8; border-radius: 4px; padding: 3px 5px; font: inherit; }
#devmenu input[type=number] { width: 56px; }
#devmenu .bonus input { width: 40px; }
#devmenu .bonus td { font-size: 12px; color: #c8c8d8; }
#devmenu table { border-collapse: collapse; width: 100%; margin: 6px 0 10px; }
#devmenu td, #devmenu th { padding: 3px 4px; text-align: left; }
#devmenu th { color: #f1dca0; font-weight: normal; font-size: 12px; }
#devmenu h4 { margin: 12px 0 4px; color: #f1dca0; font-weight: normal; }
#devmenu .row { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; margin: 6px 0; }
#devmenu .list button { display: block; width: 100%; text-align: left; margin: 3px 0; }
#devmenu .note { color: #9aa3c0; font-size: 12px; }
#devmenu .msg { color: #9fe39f; min-height: 18px; margin-top: 6px; }
#devmenu .flags { max-height: 220px; overflow: auto; columns: 2; font-size: 12px; }
`;

export const DevMenu = {
  el: null,
  tab: 'stats',

  install(game) {
    this.game = game;
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    window.addEventListener('keydown', (e) => {
      if (e.key === 'F2' || e.key === '`') { e.preventDefault(); this.toggle(); }
    });
  },

  get B() { return this.game.cache.json.get('battle'); },
  get world() { return this.game.scene.getScene('World'); },
  worldRunning() { return this.game.scene.isActive('World') || this.game.scene.isPaused('World'); },

  toggle() { if (this.el) this.close(); else this.open(); },

  open() {
    if (!this.game.cache.json.get('battle')) return; // still loading
    this.el = document.createElement('div');
    this.el.id = 'devmenu';
    // Typing in the menu should not move Nephi.
    this.el.addEventListener('keydown', (e) => e.stopPropagation());
    document.body.appendChild(this.el);
    this.game.input.keyboard.enabled = false;
    if (this.game.scene.isActive('World')) { this.game.scene.pause('World'); this.pausedWorld = true; }
    this.render();
  },

  close() {
    if (!this.el) return;
    this.el.remove();
    this.el = null;
    this.game.input.keyboard.enabled = true;
    if (this.pausedWorld) { this.game.scene.resume('World'); this.pausedWorld = false; }
  },

  say(text) { const m = this.el && this.el.querySelector('.msg'); if (m) m.textContent = text; },

  render() {
    const tabs = [['stats', 'Stats'], ['teleport', 'Teleport'], ['chapters', 'Chapters'], ['flags', 'Flags']];
    this.el.innerHTML = `<header><b>Dev menu</b><span class="note">F2 to close</span><button data-act="close">✕</button></header>
      <nav>${tabs.map(([k, l]) => `<button data-tab="${k}" class="${this.tab === k ? 'on' : ''}">${l}</button>`).join('')}</nav>
      <section>${this['tab_' + this.tab]()}<div class="msg"></div></section>`;
    this.el.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { this.tab = b.dataset.tab; this.render(); });
    this.el.querySelector('[data-act=close]').onclick = () => this.close();
    this['bind_' + this.tab]();
  },

  // ---------- Stats ----------
  tab_stats() {
    const B = this.B;
    State.ensureParty(B);
    const rows = B.order.map((id) => {
      const p = State.party[id];
      const st = State.stats(B, id);
      const bn = p.bonus || {};
      return `<tr data-id="${id}"><td>${st.name}</td>
        <td><input type="number" min="1" max="99" data-k="lv" value="${p.lv}"></td>
        <td><input type="number" min="1" data-k="hp" value="${p.hp}"> / ${st.maxHp}</td>
        <td><input type="number" min="0" data-k="fp" value="${p.fp}"> / ${st.maxFp}</td></tr>
        <tr data-id="${id}" class="bonus"><td class="note">bonus</td>
        <td colspan="3">${['str', 'spi', 'spd', 'maxHp', 'maxFp'].map((k) =>
          `${k} <input type="number" data-b="${k}" value="${bn[k] || 0}">`).join(' ')}</td></tr>`;
    }).join('');
    const items = Object.entries(B.items).map(([k, it]) =>
      `${it.name} <input type="number" min="0" data-item="${k}" value="${(State.items || {})[k] || 0}">`).join(' ');
    return `<table><tr><th></th><th>Level</th><th>Health</th><th>Faith</th></tr>${rows}</table>
      <p class="note">Level raises all stats. "bonus" adds extra Strength, Spirit, Speed, max Health or max Faith on top.</p>
      <h4>Murmur (0 to 100)</h4>
      <div class="row">Laman <input type="number" min="0" max="100" data-m="laman" value="${State.murmur.laman ?? 30}">
        Lemuel <input type="number" min="0" max="100" data-m="lemuel" value="${State.murmur.lemuel ?? 30}"></div>
      <h4>Items</h4><div class="row">${items}</div>
      <div class="row"><button data-act="apply">Apply</button><button data-act="heal">Heal everyone</button>
        <button data-act="max">Level 20 + heal</button><button data-act="journal">Unlock all journal entries</button></div>`;
  },

  bind_stats() {
    const B = this.B;
    const q = (s) => this.el.querySelectorAll(s);
    const num = (v, d = 0) => (Number.isFinite(+v) ? +v : d);
    q('[data-act=apply]')[0].onclick = () => {
      q('tr[data-id]').forEach((tr) => {
        const p = State.party[tr.dataset.id];
        tr.querySelectorAll('[data-k]').forEach((i) => { p[i.dataset.k] = Math.max(i.dataset.k === 'fp' ? 0 : 1, num(i.value, 1)); });
        tr.querySelectorAll('[data-b]').forEach((i) => { p.bonus = p.bonus || {}; p.bonus[i.dataset.b] = num(i.value); });
      });
      for (const id of B.order) {
        const st = State.stats(B, id), p = State.party[id];
        p.hp = Math.min(p.hp, st.maxHp); p.fp = Math.min(p.fp, st.maxFp); p.xp = 0;
      }
      q('[data-m]').forEach((i) => { State.murmur[i.dataset.m] = Math.max(0, Math.min(100, num(i.value))); });
      q('[data-item]').forEach((i) => { State.items[i.dataset.item] = Math.max(0, num(i.value)); });
      State.save();
      this.render(); this.say('Saved.');
    };
    q('[data-act=heal]')[0].onclick = () => { State.healParty(B); State.save(); this.render(); this.say('Everyone healed.'); };
    q('[data-act=max]')[0].onclick = () => {
      for (const id of B.order) { State.party[id].lv = 20; State.party[id].xp = 0; }
      State.healParty(B); State.save(); this.render(); this.say('Party is level 20.');
    };
    q('[data-act=journal]')[0].onclick = () => {
      for (const e of this.game.cache.json.get('journal').entries) State.addJournal(e.id);
      State.save(); this.say('All journal entries unlocked (press J).');
    };
  },

  // ---------- Teleport ----------
  mapIds() {
    return this.game.cache.json.getKeys().filter((k) => k.startsWith('map-')).map((k) => k.slice(4)).sort();
  },

  tab_teleport() {
    const cur = this.worldRunning() ? this.world.mapId : null;
    const opts = this.mapIds().map((id) => {
      const m = this.game.cache.json.get('map-' + id);
      return `<option value="${id}" ${id === cur ? 'selected' : ''}>${m.name || id} (${id})</option>`;
    }).join('');
    const p = this.worldRunning() && this.world.player;
    const here = p ? `You are on <b>${cur}</b> at x ${Math.floor(p.x / 32)}, y ${Math.floor((p.y - 6) / 32)}.` : 'Start or continue a game first.';
    return `<p>${here}</p>
      <div class="row"><select data-k="map">${opts}</select></div>
      <div class="row">x <input type="number" data-k="x"> y <input type="number" data-k="y">
        <span class="note">leave empty for the map's start point</span></div>
      <div class="row"><button data-act="go">Teleport</button></div>
      <p class="note">Teleporting keeps your story flags, so people and events show as they would at this point in the story.</p>`;
  },

  bind_teleport() {
    const sel = this.el.querySelector('[data-k=map]');
    const xi = this.el.querySelector('[data-k=x]'), yi = this.el.querySelector('[data-k=y]');
    this.el.querySelector('[data-act=go]').onclick = () => {
      if (!this.worldRunning()) { this.say('Start or continue a game first.'); return; }
      const w = this.world;
      if (w.busy) { this.say('Wait until the scene finishes, then try again.'); return; }
      const m = this.game.cache.json.get('map-' + sel.value);
      const r = m.respawn || { x: 2, y: 2, dir: 'down' };
      const x = xi.value === '' ? r.x : +xi.value, y = yi.value === '' ? r.y : +yi.value;
      if (!m.rows[y] || m.rows[y][x] === undefined) { this.say('That tile is outside the map.'); return; }
      w.loadMap(sel.value, x, y, r.dir || 'down');
      State.save();
      this.close();
    };
  },

  // ---------- Chapters ----------
  tab_chapters() {
    const list = (this.game.cache.json.get('checkpoints') || { checkpoints: [] }).checkpoints;
    return `<p class="note">Jump to the start of a part. This replaces your current save.</p>
      <div class="list">${list.map((c, i) => `<button data-cp="${i}">${c.label}</button>`).join('')}</div>`;
  },

  bind_chapters() {
    const list = this.game.cache.json.get('checkpoints').checkpoints;
    this.el.querySelectorAll('[data-cp]').forEach((b) => b.onclick = () => this.loadCheckpoint(list[+b.dataset.cp]));
  },

  loadCheckpoint(c) {
    const B = this.B;
    State.reset();
    if (!c.new) {
      for (const f of c.flags) State.set(f);
      State.ensureParty(B);
      for (const id of B.order) { State.party[id].lv = c.level || 1; State.party[id].xp = 0; }
      State.healParty(B);
      State.map = c.map;
      State.pos = { x: c.x, y: c.y, dir: c.dir || 'down' };
      State.objective = c.objective || '';
    }
    State.save();
    if (!c.new) State.load(); else State.deleteSave();
    this.close();
    const sm = this.game.scene;
    for (const k of ['Battle', 'Temptation', 'Title', 'World', 'Vision', 'UI']) if (sm.isActive(k) || sm.isPaused(k) || sm.isSleeping(k)) sm.stop(k);
    sm.start('World', { continue: !c.new });
    sm.start('Vision');
    sm.start('UI');
  },

  // ---------- Flags ----------
  tab_flags() {
    const on = Object.keys(State.flags).filter((f) => State.flags[f]).sort();
    return `<div class="row"><input data-k="flag" placeholder="flag name" style="flex:1">
        <button data-act="add">Set</button><button data-act="del">Clear</button></div>
      <p class="note">${on.length} flags set. Changes apply on the next map load or teleport.</p>
      <div class="flags">${on.map((f) => `<div>${f}</div>`).join('') || '<i>none</i>'}</div>`;
  },

  bind_flags() {
    const inp = this.el.querySelector('[data-k=flag]');
    const go = (v) => { const f = inp.value.trim(); if (!f) return; State.set(f, v); State.save(); this.render(); this.say((v ? 'Set ' : 'Cleared ') + f); };
    this.el.querySelector('[data-act=add]').onclick = () => go(true);
    this.el.querySelector('[data-act=del]').onclick = () => go(false);
  },
};
