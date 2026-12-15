// Loads every data file and image, builds walk animations, then opens the title screen.
import { Audio } from '../systems/Audio.js';

export const DATA_VERSION = '2026-12-15n';

export const DIRS = ['down', 'left', 'right', 'up']; // row order in every walk sheet

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    const { width, height } = this.scale;
    const bar = this.add.rectangle(width / 2 - 200, height / 2, 0, 12, 0xd8b25a).setOrigin(0, 0.5);
    this.add.rectangle(width / 2, height / 2, 404, 16).setStrokeStyle(2, 0x8a7440);
    this.load.on('progress', (p) => { bar.width = 400 * p; });

    // "?v=" makes browsers fetch fresh data after each update instead of an old cached copy.
    // Change DATA_VERSION whenever data files change.
    const v = (url) => url + '?v=' + DATA_VERSION;
    this.load.json('characters', v('data/characters.json'));
    this.load.json('tiles', v('data/tiles.json'));
    this.load.json('scripts', v('data/scripts.json'));
    this.load.json('journal', v('data/journal.json'));
    this.load.json('battle', v('data/battle.json'));
    this.load.json('audio', v('data/audio.json'));
    this.load.json('temptation', v('data/temptation.json'));
    this.load.json('checkpoints', v('data/checkpoints.json'));
    for (const id of ['lehi_house', 'ishmael_house', 'wilderness_road', 'shazer', 'mountain', 'nahom', 'east_road', 'bountiful', 'bountiful_mount', 'ship_deck', 'open_sea', 'promised_land', 'hillside', 'wilderness', 'valley_camp',
      'jerusalem_outside', 'jerusalem_city', 'laban_house', 'inheritance', 'cavity']) {
      this.load.json('map-' + id, v(`data/maps/${id}.json`));
    }
    this.load.image('tiles', 'assets/tiles/tileset.png');
    this.load.image('glow', 'assets/fx/glow.png');
    this.load.image('book', 'assets/fx/book.png');
    for (const n of [1, 2, 3, 4]) this.load.image('ship' + n, `assets/fx/ship${n}.png`);
    this.load.image('tempter', 'assets/enemies/tempter.png');

    // Once the character list arrives, queue each character's images.
    this.load.on('filecomplete-json-characters', (key, type, data) => {
      for (const [id, c] of Object.entries(data)) {
        if (id.startsWith('_')) continue;
        this.load.spritesheet('walk-' + id, c.walk, { frameWidth: 32, frameHeight: 48 });
        if (c.portrait) this.load.spritesheet('face-' + id, c.portrait, { frameWidth: 96, frameHeight: 96 });
        if (c.battle) this.load.spritesheet('battle-' + id, c.battle, { frameWidth: 64, frameHeight: 64 });
      }
    });
    // Music and sound effects listed in audio.json
    this.load.on('filecomplete-json-audio', (key, type, data) => Audio.queue(this.load, data));
    // A missing sound file is not a problem: it is skipped.
    this.load.on('loaderror', (file) => console.warn('Could not load', file.key, file.url));
    // Enemy battle sprites (128 x 64: idle, hurt)
    this.load.on('filecomplete-json-battle', (key, type, data) => {
      const sprites = new Set(Object.values(data.enemies).map((e) => e.sprite));
      for (const sp of sprites) this.load.spritesheet('enemy-' + sp, `assets/enemies/${sp}.png`, { frameWidth: 64, frameHeight: 64 });
    });
  }

  create() {
    Audio.init(this.game);
    const chars = this.cache.json.get('characters');
    for (const id of Object.keys(chars)) {
      if (id.startsWith('_')) continue;
      DIRS.forEach((dir, row) => {
        const f = row * 3;
        this.anims.create({
          key: `${id}-walk-${dir}`,
          frames: this.anims.generateFrameNumbers('walk-' + id, { frames: [f, f + 1, f + 2, f + 1] }),
          frameRate: 8,
          repeat: -1,
        });
      });
    }
    this.scene.start('Title');
  }
}
