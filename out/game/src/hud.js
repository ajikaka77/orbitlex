/* ORBITLEX — hud.js
   All HUD DOM updates: score, combo, words-done, word slots, time ring,
   screen shake, and the start/end overlay screens. No game logic. */

const $ = (id) => document.getElementById(id);

export class Hud {
  constructor() {
    this.scoreEl = $("score");
    this.comboEl = $("combo");
    this.wordsEl = $("words-done");
    this.slotsEl = $("word-slots");
    this.timeText = $("time-text");
    this.ringFg = $("time-ring").querySelector(".ring-fg");
    this.hudEl = $("hud");
    this.screenStart = $("screen-start");
    this.screenEnd = $("screen-end");
    this.breakdownEl = $("breakdown");

    this._ringLen = 289; // 2*pi*46, matches CSS
    this.ringFg.style.strokeDasharray = this._ringLen;
    // Scale up the ring slightly so seconds inside stay readable.
    const wrap = this.timeText.closest("#time-ring-wrap");
    if (wrap) {
      wrap.style.transform = "scale(1.15)";
      wrap.style.transformOrigin = "center";
    }
  }

  showStart() {
    this.screenStart.classList.remove("hidden");
    this.screenEnd.classList.add("hidden");
  }

  showEnd(breakdownRows) {
    this.screenStart.classList.add("hidden");
    this.screenEnd.classList.remove("hidden");
    this.breakdownEl.innerHTML = "";
    for (const [label, value] of breakdownRows) {
      const row = document.createElement("div");
      row.className = "row";
      const a = document.createElement("span");
      a.textContent = label;
      const b = document.createElement("span");
      b.textContent = value;
      b.className = "row-v";
      row.append(a, b);
      this.breakdownEl.appendChild(row);
    }
  }

  hideScreens() {
    this.screenStart.classList.add("hidden");
    this.screenEnd.classList.add("hidden");
  }

  /* Score / combo / words. */
  setScore(score) { this.scoreEl.textContent = String(score); }
  setCombo(combo) {
    this.comboEl.textContent = "x" + combo;
    if (combo > 1) {
      this.comboEl.classList.remove("pulse");
      void this.comboEl.offsetWidth; // restart animation
      this.comboEl.classList.add("pulse");
    }
  }
  setWords(done, total) { this.wordsEl.textContent = done + " / " + total; }

  /* Word slots: letters array of the current word, filledCount how many are
     captured, plus an optional "just captured" index to spring. */
  setSlots(letters, filledCount, springIndex = -1) {
    this.slotsEl.innerHTML = "";
    for (let i = 0; i < letters.length; i++) {
      const slot = document.createElement("div");
      slot.className = "slot" + (i < filledCount ? " filled" : "");
      slot.textContent = letters[i];
      if (i === springIndex) {
        slot.classList.add("anim");
      }
      this.slotsEl.appendChild(slot);
    }
  }

  /* Time ring + label. frac in [0,1] remaining. Ring shifts to coral < 30s. */
  setTime(seconds, frac) {
    const secs = Math.ceil(seconds);
    this.timeText.textContent = String(secs);
    this.ringFg.style.strokeDashoffset = String(this._ringLen * (1 - frac));
    const low = secs <= 30;
    this.ringFg.style.stroke = low ? "#ff6b57" : "#3fd8c7";
    this.timeText.style.color = low ? "#ff6b57" : "#f2ead8";
    if (low) {
      this.ringFg.classList.add("urgent");
    } else {
      this.ringFg.classList.remove("urgent");
    }
  }

  /* Screen shake on wrong letter. */
  shake() {
    this.hudEl.classList.remove("shake");
    void this.hudEl.offsetWidth; // restart animation
    this.hudEl.classList.add("shake");
  }

  flashMissSlot() {
    const slots = this.slotsEl.children;
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      if (s.classList.contains("filled")) continue;
      s.classList.remove("empty-miss");
      void s.offsetWidth;
      s.classList.add("empty-miss");
      break;
    }
  }
}

export default Hud;
