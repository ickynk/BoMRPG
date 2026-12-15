// Entry point: sets up Phaser and lists the scenes in drawing order.
import { BootScene } from './scenes/BootScene.js';
import { TitleScene } from './scenes/TitleScene.js';
import { WorldScene } from './scenes/WorldScene.js';
import { VisionScene } from './scenes/VisionScene.js';
import { UIScene } from './scenes/UIScene.js';
import { BattleScene } from './scenes/BattleScene.js';
import { TemptationScene } from './scenes/TemptationScene.js';
import { State } from './systems/State.js';
import { Audio } from './systems/Audio.js';
import { DevMenu } from './systems/DevMenu.js';
import { Touch } from './systems/Touch.js';

const config = {
  type: Phaser.AUTO,
  parent: 'game',
  width: 1280,
  height: 720,
  backgroundColor: '#07080f',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { gamepad: true },
  physics: { default: 'arcade', arcade: { debug: false } },
  // Order matters: later scenes draw on top of earlier ones.
  scene: [BootScene, TitleScene, WorldScene, VisionScene, UIScene, BattleScene, TemptationScene],
};

window.game = new Phaser.Game(config);
window.BoM = { State, Audio, DevMenu }; // handy for testing in the browser console
DevMenu.install(window.game); // F2 opens the developer menu
Touch.install(window.game, () => DevMenu.toggle()); // on-screen buttons on phones and tablets
