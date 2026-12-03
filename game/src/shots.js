/* ORBITLEX — shots.js
   Deterministic screenshot scenes behind ?shot=start|play|end.
   Exports runShotScene(mode, state, hud) — reuses existing GameState/Hud
   APIs so main.js stays the single wiring point. No game logic lives here. */

/* Autopilot a mid-round screenshot: capture a handful of letters across a
   few target words so several words complete (combo climbing toward x3),
   leaving the HUD mid-word. Press letters directly through state.press. */
export function runShotScene(mode, state, hud, globe) {
  if (mode === "play") {
    // Complete the first word or two (combo climbing), then leave the next
    // word partly filled — capture only its first 2-3 letters so slots show
    // progress and a capture beam is visible mid-flight when frozen.
    let wordCount = 0;
    let guard = 0;
    let misses = 0;
    while (wordCount < 2 && guard++ < 200 && !state.over && misses < 40) {
      const word = state.currentWord;
      if (!word) break;
      // Fully complete words 0 and 1, then stop partway into word 2.
      if (wordCount === 2) {
        const n = Math.min(3, word.length);
        for (let i = 0; i < n && !state.over && misses < 40; i++) {
          const before = state.charIndex;
          state.press(word[state.charIndex]);
          if (state.charIndex === before) misses++;
        }
        break;
      }
      for (let i = 0; i < word.length && !state.over && misses < 40; i++) {
        const before = state.charIndex;
        state.press(word[state.charIndex]);
        if (state.charIndex === before) misses++;
      }
      wordCount++;
    }
    // Ensure the current word has its first letters captured even if the loop
    // finished all words (unlikely) — fill 2-3 slots of the current word.
    if (!state.over && state.currentWord) {
      const word = state.currentWord;
      const target = Math.min(3, Math.max(state.charIndex, 3), word.length);
      while (state.charIndex < target && !state.over && misses < 40) {
        const before = state.charIndex;
        state.press(word[state.charIndex]);
        if (state.charIndex === before) misses++;
      }
    }
    // Steady the timer so the ring shows a healthy fraction remaining.
    state.timeLeft = Math.max(state.timeLeft, 96);
    hud.hideScreens();
    hud.setScore(state.score);
    hud.setCombo(state.combo);
    hud.setWords(state.wordsDone, state.words.length);
    hud.setSlots(
      state.currentWord.split(""),
      state.charIndex,
      state.charIndex - 1
    );
    return;
  }

  if (mode === "end") {
    // Run the full autopilot to finish every word, then end the round.
    let guard = 0;
    let misses = 0;
    while (!state.over && guard++ < 1000 && misses < 40) {
      const word = state.currentWord;
      if (!word) { state._end(); break; }
      for (let i = 0; i < word.length && !state.over && misses < 40; i++) {
        const before = state.charIndex;
        state.press(word[state.charIndex]);
        if (state.charIndex === before) misses++;
      }
    }
    // Force the over screen with the real breakdown.
    if (!state.over) state._end();
    hud.setWords(state.wordsDone, state.words.length);
    hud.showEnd([
      ["Words completed", String(state.wordsDone)],
      ["Best combo", "x" + state.bestCombo],
      ["Orbit bonuses", String(state.orbitBonuses)],
      ["Final score", String(state.score)],
    ]);
    return;
  }

  // 'start' — the title is already shown by main.js; nothing extra needed.
}

export default runShotScene;
