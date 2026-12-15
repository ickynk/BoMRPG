// On-screen buttons for phones and tablets. They only show on touch screens.
// D-pad (bottom left) moves; A = talk / confirm, B = back / cancel, Book = journal, Menu = menu.
// Hold the Menu button for 1.5 seconds to open the dev menu.
// Controls.js reads Touch.held (buttons being held) and Touch.seq (a counter that goes up on every tap).
export const Touch = {
  held: {},
  seq: {},
  enabled: false,

  isTouchDevice() {
    return (window.matchMedia && matchMedia('(pointer: coarse)').matches) || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  },

  tap(name) { this.seq[name] = (this.seq[name] || 0) + 1; },

  install(game, onLongMenu) {
    this.game = game;
    const params = new URLSearchParams(location.search);
    if (params.get('touch') === '0') return;
    if (!this.isTouchDevice() && params.get('touch') !== '1') return;
    this.enabled = true;
    document.body.classList.add('touch');

    const style = document.createElement('style');
    style.textContent = `
      body.touch { touch-action: none; -webkit-user-select: none; user-select: none; }
      #touch { position: fixed; inset: 0; pointer-events: none; z-index: 900; }
      #touch .pad, #touch .btns { position: absolute; bottom: 18px; pointer-events: none; }
      #touch .pad { left: 18px; width: 168px; height: 168px; }
      #touch .btns { right: 18px; width: 190px; height: 168px; }
      #touch button { position: absolute; pointer-events: auto; touch-action: none; border: 2px solid #e8dcc0aa;
        background: #1d2a66aa; color: #f1dca0; font: bold 20px Georgia, serif; border-radius: 50%; padding: 0;
        -webkit-tap-highlight-color: transparent; }
      #touch button.on { background: #f1dca0cc; color: #10162e; }
      #touch .pad button { width: 58px; height: 58px; border-radius: 12px; font-size: 22px; }
      #touch [data-k=up] { left: 55px; top: 0; } #touch [data-k=down] { left: 55px; top: 110px; }
      #touch [data-k=left] { left: 0; top: 55px; } #touch [data-k=right] { left: 110px; top: 55px; }
      #touch [data-k=confirm] { right: 0; top: 52px; width: 76px; height: 76px; font-size: 26px; }
      #touch [data-k=cancel] { right: 90px; top: 92px; width: 62px; height: 62px; }
      #touch [data-k=journal] { right: 100px; top: 8px; width: 52px; height: 52px; font-size: 14px; border-radius: 10px; }
      #touch [data-k=menu] { right: 18px; top: -28px; width: 52px; height: 52px; font-size: 14px; border-radius: 10px; }
      /* Portrait: give the game the top of the screen and put the buttons underneath. */
      body.touch.portrait #game { height: calc(100vw * 9 / 16) !important; margin-top: max(6vh, env(safe-area-inset-top)); }
      body.touch.portrait #touch .pad, body.touch.portrait #touch .btns { bottom: 6vh; }
      #devmenu { max-width: calc(100vw - 20px); right: 10px !important; touch-action: pan-y; }
      #devmenu input, #devmenu select { -webkit-user-select: text; user-select: text; font-size: 16px; }
      /* Short landscape screens (phones on their side): smaller buttons. */
      @media (max-height: 520px) {
        #touch .pad { transform: scale(0.78); transform-origin: bottom left; }
        #touch .btns { transform: scale(0.78); transform-origin: bottom right; }
      }
    `;
    document.head.appendChild(style);

    const root = document.createElement('div');
    root.id = 'touch';
    root.innerHTML = `<div class="pad">
        <button data-k="up">▲</button><button data-k="left">◀</button><button data-k="right">▶</button><button data-k="down">▼</button>
      </div><div class="btns">
        <button data-k="menu">Menu</button><button data-k="journal">Book</button>
        <button data-k="cancel">B</button><button data-k="confirm">A</button>
      </div>`;
    document.body.appendChild(root);

    // Each button tracks its own touches, so you can hold the D-pad and tap A at the same time.
    root.querySelectorAll('button').forEach((b) => {
      const k = b.dataset.k;
      let timer = null;
      const down = (e) => {
        e.preventDefault(); e.stopPropagation();
        try { if (b.setPointerCapture && e.pointerId !== undefined) b.setPointerCapture(e.pointerId); } catch (err) { /* not a real pointer */ }
        this.held[k] = true; b.classList.add('on');
        // Menu taps count when released, so holding it can open the dev menu instead.
        if (k === 'menu') timer = setTimeout(() => { timer = null; this.held[k] = false; if (onLongMenu) onLongMenu(); }, 1500);
        else this.tap(k);
      };
      const up = (e) => {
        e.preventDefault(); e.stopPropagation();
        this.held[k] = false; b.classList.remove('on');
        if (timer) { clearTimeout(timer); timer = null; if (k === 'menu') this.tap('menu'); }
      };
      b.addEventListener('pointerdown', down);
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    });

    const orient = () => {
      document.body.classList.toggle('portrait', window.innerHeight > window.innerWidth);
      setTimeout(() => game.scale && game.scale.refresh(), 50);
    };
    window.addEventListener('resize', orient);
    window.addEventListener('orientationchange', orient);
    orient();
  },
};
