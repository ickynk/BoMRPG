// Game progress: story flags, journal entries, current goal and the save.
const SAVE_KEY = 'bomrpg-save-v1';

export const State = {
  flags: {},
  journal: [],
  objective: '',
  map: null,
  pos: null,
  party: {},   // { nephi: { lv, xp, hp, fp }, ... }
  items: null, // { bread: 3, ... }
  murmur: {},  // { laman: 30, lemuel: 30 }

  reset() {
    this.flags = {};
    this.journal = [];
    this.objective = '';
    this.map = null;
    this.pos = null;
    this.party = {};
    this.items = null;
    this.murmur = {};
  },

  // Fill in any party members, items and murmur values that are missing.
  ensureParty(B) {
    for (const id of B.order) {
      if (!this.party[id]) {
        const base = B.party[id];
        this.party[id] = { lv: 1, xp: 0, hp: base.hp, fp: base.fp };
      }
    }
    if (!this.items) this.items = { ...B.startItems };
    for (const id of ['laman', 'lemuel']) if (this.murmur[id] === undefined) this.murmur[id] = B.murmur.start;
  },

  // Party member's current stats (base stats grow a little each level).
  stats(B, id) {
    const base = B.party[id];
    const lv = (this.party[id] && this.party[id].lv) || 1;
    const g = 1 + B.levels.growth * (lv - 1);
    // "bonus" is extra added on top by the dev menu (F2), e.g. { str: 5 }.
    const bn = (this.party[id] && this.party[id].bonus) || {};
    return {
      name: base.name, lv,
      maxHp: Math.round(base.hp * g) + (bn.maxHp || 0), maxFp: Math.round(base.fp * g) + (bn.maxFp || 0),
      str: Math.round(base.str * g) + (bn.str || 0), spi: Math.round(base.spi * g) + (bn.spi || 0), spd: Math.round(base.spd * g) + (bn.spd || 0),
      // Story skills are added once their flag is set (for example Pray after the first Temptation battle).
      skills: [...(base.skills || []), ...Object.entries(base.learn || {}).filter(([, f]) => this.has(f)).map(([k]) => k)],
    };
  },

  healParty(B) {
    this.ensureParty(B);
    for (const id of B.order) {
      const st = this.stats(B, id);
      this.party[id].hp = st.maxHp;
      this.party[id].fp = st.maxFp;
    }
  },

  has(flag) { return !!this.flags[flag]; },
  set(flag, value = true) { this.flags[flag] = value; },

  // cond is { if: "flag" | ["a","b"], unless: "flag" | [...] }
  check(cond) {
    const list = (c) => (Array.isArray(c) ? c : [c]);
    if (cond.if && !list(cond.if).every((f) => this.has(f))) return false;
    if (cond.unless && list(cond.unless).some((f) => this.has(f))) return false;
    return true;
  },

  addJournal(id) {
    if (this.journal.includes(id)) return false;
    this.journal.push(id);
    return true;
  },

  save() {
    const data = {
      v: 1, flags: this.flags, journal: this.journal, objective: this.objective, map: this.map, pos: this.pos,
      party: this.party, items: this.items, murmur: this.murmur,
    };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (e) { /* private mode: ignore */ }
  },

  hasSave() {
    try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; }
  },

  load() {
    try {
      const data = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!data) return false;
      Object.assign(this, {
        flags: data.flags || {}, journal: data.journal || [], objective: data.objective || '', map: data.map, pos: data.pos,
        party: data.party || {}, items: data.items || null, murmur: data.murmur || {},
      });
      return true;
    } catch (e) { return false; }
  },

  deleteSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
  },
};
