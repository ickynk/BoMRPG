// Keyboard + gamepad input. Call update() once per frame, then read the results.
// Keyboard: arrows/WASD move, Enter/Space/Z confirm, Esc/X/Backspace cancel, J journal.
// Gamepad (Xbox layout): stick/d-pad move, A confirm, B cancel, Y journal, Start menu.
import { Touch } from './Touch.js';

export class Controls {
  constructor(scene) {
    this.scene = scene;
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = scene.input.keyboard.addKeys({
      up: K.UP, down: K.DOWN, left: K.LEFT, right: K.RIGHT,
      w: K.W, a: K.A, s: K.S, d: K.D,
      enter: K.ENTER, space: K.SPACE, z: K.Z,
      esc: K.ESC, x: K.X, back: K.BACKSPACE, j: K.J,
    }, true);
    this.prevPad = {};
    this.touchSeen = { ...Touch.seq };
    this.state = {};
    // Remember every key press (even very quick taps) until the next update().
    this.presses = new Set();
    scene.input.keyboard.on('keydown', (e) => { if (!e.repeat) this.presses.add(e.keyCode); });
  }

  pad() {
    const gp = this.scene.input.gamepad;
    if (!gp || !gp.total) return null;
    return gp.getPad(0) || null;
  }

  update() {
    const k = this.keys;
    const pad = this.pad();
    const btn = (i) => !!(pad && pad.buttons[i] && pad.buttons[i].pressed);
    const ax = pad && pad.axes[0] ? pad.axes[0].getValue() : 0;
    const ay = pad && pad.axes[1] ? pad.axes[1].getValue() : 0;

    const padNow = {
      a: btn(0), b: btn(1), y: btn(3), start: btn(9),
      up: btn(12) || ay < -0.5, down: btn(13) || ay > 0.5,
      left: btn(14) || ax < -0.5, right: btn(15) || ax > 0.5,
    };
    const padJust = (n) => padNow[n] && !this.prevPad[n];

    // Presses since the last frame. Cleared each frame so they never "carry over".
    const kd = {};
    for (const name of Object.keys(k)) kd[name] = this.presses.has(k[name].keyCode);
    this.presses.clear();
    // On-screen touch buttons (src/systems/Touch.js).
    const th = Touch.held;
    const tp = {};
    for (const n of ['up', 'down', 'left', 'right', 'confirm', 'cancel', 'menu', 'journal']) {
      tp[n] = (Touch.seq[n] || 0) !== (this.touchSeen[n] || 0);
      this.touchSeen[n] = Touch.seq[n] || 0;
    }

    this.state = {
      left: k.left.isDown || k.a.isDown || padNow.left || !!th.left,
      right: k.right.isDown || k.d.isDown || padNow.right || !!th.right,
      up: k.up.isDown || k.w.isDown || padNow.up || !!th.up,
      down: k.down.isDown || k.s.isDown || padNow.down || !!th.down,
      confirm: kd.enter || kd.space || kd.z || padJust('a') || tp.confirm,
      cancel: kd.esc || kd.x || kd.back || padJust('b') || tp.cancel || tp.menu,
      menu: kd.esc || padJust('start') || tp.menu,
      journal: kd.j || padJust('y') || tp.journal,
      upPressed: kd.up || kd.w || padJust('up') || tp.up,
      downPressed: kd.down || kd.s || padJust('down') || tp.down,
      leftPressed: kd.left || kd.a || padJust('left') || tp.left,
      rightPressed: kd.right || kd.d || padJust('right') || tp.right,
    };
    this.prevPad = padNow;
    return this.state;
  }

  get s() { return this.state; }
}
