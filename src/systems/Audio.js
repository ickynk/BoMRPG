// Music and sound effects, driven by data/audio.json.
// Missing or broken files are skipped quietly, so the game never stops because of a sound.
const SETTINGS_KEY = 'bomrpg-settings-v1';

export const Audio = {
  game: null,
  data: null,
  music: null,      // the Phaser sound that is playing now
  musicId: null,    // its id in audio.json ("none" or null = silence)
  settings: { music: 0.7, sfx: 0.8 },

  // Called by the Boot scene once audio.json has loaded: queues every file.
  queue(loader, data) {
    this.data = data;
    const formats = data.formats || ['ogg', 'mp3'];
    for (const kind of ['music', 'sfx']) {
      for (const [id, e] of Object.entries(data[kind] || {})) {
        if (id.startsWith('_') || !e.file) continue;
        const hasExt = /\.[a-z0-9]{2,4}$/i.test(e.file);
        loader.audio(`${kind}-${id}`, hasExt ? [e.file] : formats.map((f) => `${e.file}.${f}`));
      }
    }
  },

  init(game) {
    this.game = game;
    try {
      const s = JSON.parse(localStorage.getItem(SETTINGS_KEY));
      if (s) Object.assign(this.settings, s);
    } catch (e) { /* ignore */ }
  },

  saveSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings)); } catch (e) { /* ignore */ }
  },

  has(key) { return !!(this.game && this.game.cache.audio.exists(key)); },

  entry(kind, id) { return this.data && this.data[kind] && this.data[kind][id]; },

  // Plays a sound effect once.
  sfx(id) {
    const e = this.entry('sfx', id);
    if (!e || !this.has('sfx-' + id) || this.settings.sfx <= 0) return;
    try { this.game.sound.play('sfx-' + id, { volume: (e.volume ?? 1) * this.settings.sfx }); } catch (err) { /* ignore */ }
  },

  // Switches music with a short fade. Same track = keep playing. "none" = silence.
  playMusic(id, fadeMs = 600) {
    if (!this.game) return;
    if (id === this.musicId && (id === 'none' || !id || (this.music && this.music.isPlaying))) return;
    this.musicId = id;
    const old = this.music;
    this.music = null;
    if (old) this.fade(old, 0, fadeMs, () => old.destroy());
    const e = this.entry('music', id);
    if (!e || !this.has('music-' + id)) return;
    const start = () => {
      if (this.musicId !== id) return; // something else was asked for meanwhile
      const snd = this.game.sound.add('music-' + id, { loop: e.loop !== false, volume: 0 });
      snd.baseVolume = e.volume ?? 1;
      snd.play();
      this.music = snd;
      this.fade(snd, snd.baseVolume * this.settings.music, fadeMs);
    };
    // Browsers only allow sound after the first key press or click.
    if (this.game.sound.locked) this.game.sound.once('unlocked', start);
    else start();
  },

  stopMusic(fadeMs = 600) { this.playMusic('none', fadeMs); },

  // Volume fade without needing a scene (works even while scenes are paused).
  fade(snd, to, ms, done) {
    const from = snd.volume;
    const t0 = performance.now();
    const step = () => {
      if (!snd || !snd.manager) return;
      const k = ms > 0 ? Math.min(1, (performance.now() - t0) / ms) : 1;
      try { snd.setVolume(from + (to - from) * k); } catch (e) { return; }
      if (k < 1) requestAnimationFrame(step);
      else if (done) done();
    };
    step();
  },

  setVolume(kind, value) {
    this.settings[kind] = Math.round(Math.max(0, Math.min(1, value)) * 10) / 10;
    this.saveSettings();
    if (kind === 'music' && this.music) this.music.setVolume(this.music.baseVolume * this.settings.music);
  },
};
