/* ORBITLEX — audio.js
   Soft procedural WebAudio blips (capture, wrong, word, orbit, gameover).
   Silent when AudioContext is unavailable; everything wrapped in try/catch. */

export class Audio {
  constructor() {
    this.ctx = null;
    this.master = null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.22;
        this.master.connect(this.ctx.destination);
      }
    } catch (err) {
      this.ctx = null;
    }
  }

  /* Resume the context on first user gesture if suspended. */
  unlock() {
    try {
      if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    } catch (err) { /* silent */ }
  }

  _blip(freq, dur = 0.12, type = "sine", gain = 1) {
    if (!this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch (err) { /* silent */ }
  }

  capture(orbit) {
    this._blip(orbit ? 660 : 520, 0.1, "triangle", 0.9);
  }
  orbitBonus() {
    this._blip(990, 0.16, "triangle", 0.7);
  }
  wrong() {
    this._blip(150, 0.2, "sawtooth", 0.5);
  }
  word() {
    this._blip(440, 0.12, "triangle", 0.8);
    setTimeout(() => this._blip(660, 0.14, "triangle", 0.8), 90);
    setTimeout(() => this._blip(880, 0.18, "triangle", 0.8), 180);
  }
  start() {
    this.unlock();
    this._blip(330, 0.12, "triangle", 0.8);
    setTimeout(() => this._blip(440, 0.16, "triangle", 0.8), 120);
  }
  gameover() {
    this._blip(220, 0.25, "sawtooth", 0.5);
    setTimeout(() => this._blip(165, 0.3, "sawtooth", 0.5), 220);
  }

  /* Tiny dispatch API: playBlip('capture'|'orbit'|'wrong'|'word'|'start'|'gameover'). */
  playBlip(kind) {
    switch (kind) {
      case "capture": return this.capture(false);
      case "orbit": return this.capture(true) + this.orbitBonus();
      case "wrong": return this.wrong();
      case "word": return this.word();
      case "start": return this.start();
      case "gameover": return this.gameover();
      default: return undefined;
    }
  }
}

/* Standalone helper for one-shot blips without constructing a full Audio. */
export function playBlip(kind) {
  if (!_shared) _shared = new Audio();
  return _shared.playBlip(kind);
}
let _shared = null;

export default Audio;
