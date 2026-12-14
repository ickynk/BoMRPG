// Game progress: story flags, journal entries, current goal and the save.
const SAVE_KEY = 'bomrpg-save-v1';

export const State = {
  flags: {},
  journal: [],
  objective: '',
  map: null,
  pos: null,

  reset() {
    this.flags = {};
    this.journal = [];
    this.objective = '';
    this.map = null;
    this.pos = null;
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
    const data = { v: 1, flags: this.flags, journal: this.journal, objective: this.objective, map: this.map, pos: this.pos };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (e) { /* private mode: ignore */ }
  },

  hasSave() {
    try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; }
  },

  load() {
    try {
      const data = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!data) return false;
      Object.assign(this, { flags: data.flags || {}, journal: data.journal || [], objective: data.objective || '', map: data.map, pos: data.pos });
      return true;
    } catch (e) { return false; }
  },

  deleteSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
  },
};
