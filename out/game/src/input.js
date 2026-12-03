/* ORBITLEX — input.js
   Keyboard handling: A-Z capture letters (dispatched to the current game
   state), Enter to start/restart, R to restart anytime. Pure wiring — no
   game logic here; it only forwards to callbacks set by main.js. */

const KEY_ENTER = "Enter";
const KEY_R = "KeyR";

export class Input {
  constructor() {
    this.onLetter = null;    // (letter: string) => void   single uppercase char
    this.onStart = null;     // () => void  (Enter when idle / game over)
    this.onRestart = null;   // () => void  (R anytime, or Enter in play)

    this._onKeyDown = this._onKeyDown.bind(this);
    window.addEventListener("keydown", this._onKeyDown);
    this.enabled = false;    // letters only forwarded while enabled
  }

  setEnabled(v) {
    this.enabled = v;
  }

  _onKeyDown(e) {
    // Ignore modifier-only combos (so Ctrl+R etc. stay browser-native-ish).
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.repeat) return;

    const key = e.key;
    if (key === KEY_ENTER) {
      if (this.onStart) this.onStart();
      return;
    }

    if (key === KEY_R || key === "r") {
      if (this.onRestart) this.onRestart();
      return;
    }

    if (this.enabled && key.length === 1) {
      const upper = key.toUpperCase();
      if (upper >= "A" && upper <= "Z") {
        if (this.onLetter) this.onLetter(upper);
      }
    }
  }

  destroy() {
    window.removeEventListener("keydown", this._onKeyDown);
  }
}

export default Input;
