/* ORBITLEX — state.js
   Round state machine: 150s timer, a queue of 10 target words, in-order
   capture against the nearest matching globe node, ORBIT x2 for facing
   hemisphere, 3s penalty for far-side, wrong-letter stun/shake, combo
   x1..x5, score, game over with breakdown.

   Emits events via an onEvent callback so main/hud/audio can react without
   this module touching the DOM. */

export const ROUND_SECONDS = 150;
export const MAX_COMBO = 5;
export const FAR_PENALTY_SECONDS = 3;

/* Export type-codes for events. */
export const EVT = {
  CAPTURE: "capture",        // { letter, node, word, index, orbit, points }
  WRONG: "wrong",            // { letter }
  WORD: "word",              // { word, points, combo, wordsDone }
  RING: "ring",              // { word }
  GAMEOVER: "gameover",      // { score, wordsDone, bestCombo, orbitBonuses }
  TICK: "tick",              // { timeLeft }
};

export class GameState {
  /* words: array of target words (uppercase). globe: Globe instance used for
     nearest-node lookup and hemisphere checks. onEvent: callback. */
  constructor(words, globe, onEvent = () => {}) {
    this.words = words.slice();
    this.globe = globe;
    this.onEvent = onEvent;
    this.reset();
  }

  reset() {
    this.wordIndex = 0;
    this.charIndex = 0;
    this.currentWord = this.words[0] || "";
    this.score = 0;
    this.combo = 1;
    this.bestCombo = 1;
    this.wordsDone = 0;
    this.orbitBonuses = 0;
    this.timeLeft = ROUND_SECONDS;
    this.over = false;
    this.captured = [];   // captured node refs for the current round (juice)
    this.usedNodes = new Set();  // nodes already consumed this round
  }

  /* Called by main's loop with elapsed seconds (dt). Returns true when the
     round just ended. */
  update(dt) {
    if (this.over) return false;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    this.onEvent(EVT.TICK, { timeLeft: this.timeLeft });
    if (this.timeLeft <= 0) {
      this._end();
      return true;
    }
    return false;
  }

  _end() {
    this.over = true;
    this.onEvent(EVT.GAMEOVER, {
      score: this.score,
      wordsDone: this.wordsDone,
      bestCombo: this.bestCombo,
      orbitBonuses: this.orbitBonuses,
    });
  }

  /* Handle a letter key press (uppercase single char). Returns true if the
     round ended from this press, else false. */
  press(letter) {
    if (this.over) return false;
    const word = this.currentWord;
    if (!word) return false;

    const expected = word[this.charIndex];
    if (letter !== expected) {
      // Wrong letter: stun the globe, shake the HUD, no points lost.
      this.globe.stun(0.8);
      this.onEvent(EVT.WRONG, { letter });
      return false;
    }

    // Correct letter — find the nearest node with this letter still available.
    const node = this._nearestNode(letter);
    if (!node) {
      // Shouldn't happen with a well-scattered globe; bail quietly.
      return false;
    }
    this.usedNodes.add(node);
    this.captured.push(node);

    // Orbit x2 when the node is on the camera-facing hemisphere.
    let orbit = false;
    try {
      orbit = this.globe.isFacing(node);
    } catch (err) {
      orbit = false;
    }
    if (orbit) {
      this.orbitBonuses += 1;
    } else {
      // Far-side capture still counts but costs 3 seconds.
      this.timeLeft = Math.max(0, this.timeLeft - FAR_PENALTY_SECONDS);
    }

    this.charIndex += 1;
    const points = orbit ? 2 : 1;
    this.onEvent(EVT.CAPTURE, {
      letter, node, word, index: this.charIndex - 1, orbit, points,
    });

    if (this.charIndex >= word.length) {
      this._completeWord();
    }
    return this.over;
  }

  _completeWord() {
    const word = this.currentWord;
    const len = word.length;
    const wordPoints = 10 * len + this.combo;
    this.score += wordPoints;
    this.wordsDone += 1;

    this.onEvent(EVT.WORD, { word, points: wordPoints, combo: this.combo, wordsDone: this.wordsDone });
    this.onEvent(EVT.RING, { word });

    // Advance combo meter (x1..x5), keep the current letter-for-loop going.
    if (this.combo < MAX_COMBO) this.combo += 1;
    if (this.combo > this.bestCombo) this.bestCombo = this.combo;

    // Next word.
    this.wordIndex += 1;
    this.charIndex = 0;
    this.currentWord = this.words[this.wordIndex] || "";

    if (!this.currentWord) {
      this._end();
    }
  }

  /* Nearest *unused* node matching `letter`. Uses the globe's live node list;
     the world-space distance is what matters (facing handled separately). */
  _nearestNode(letter) {
    let best = null;
    let bestDist = Infinity;
    for (const node of this.globe.nodes) {
      if (this.usedNodes.has(node)) continue;
      if (node.letter !== letter) continue;
      const p = node.sprite.position;
      // Distance from the camera along the view axis.
      const camPos = this.globe.camera.position;
      const dx = p.x - camPos.x;
      const dy = p.y - camPos.y;
      const dz = p.z - camPos.z;
      const d = dx * dx + dy * dy + dz * dz;
      if (d < bestDist) {
        bestDist = d;
        best = node;
      }
    }
    return best;
  }
}

export default GameState;
