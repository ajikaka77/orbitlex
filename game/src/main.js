/* ORBITLEX — main.js
   Entry point: parse query params (shot / seed), build the Globe, HUD,
   Input, Audio and a GameState, and drive the render loop. */

import * as THREE from "three";
import { Globe, NODE_CAP } from "./globe.js";
import { GameState, EVT } from "./state.js";
import { Input } from "./input.js";
import { Hud } from "./hud.js";
import { Audio } from "./audio.js";
import { dealWords, alphabetWeights, seededRng } from "./lexicon.js";
import { runShotScene } from "./shots.js";

const canvas = document.getElementById("globe-canvas");

/* Deterministic shot/seed from the URL for screenshot tooling. */
const params = new URLSearchParams(location.search);
const shot = params.get("shot") || "";
const seed = params.get("seed") ? Number(params.get("seed")) : Date.now() & 0xffff;
const rng = seededRng(seed);

const globe = new Globe(canvas, seed);
const hud = new Hud();
const input = new Input();
const audio = new Audio();

/* Scatter the letter nodes — biased toward letters the round will need. */
const words = dealWords(10, rng);
const weights = alphabetWeights();
// Boost the current round's letters so the needed nodes are plentiful.
for (const w of words) {
  for (const ch of w) weights[ch] = (weights[ch] || 0) + 2;
}
globe.scatter(weights, NODE_CAP, rng);

let state = null;

function newState() {
  state = new GameState(words, globe, onEvent);
  return state;
}

/* Event wiring from state -> hud/audio/globe juice. */
function onEvent(evt, payload) {
  switch (evt) {
    case EVT.TICK:
      hud.setTime(payload.timeLeft, payload.timeLeft / GameState.ROUND_SECONDS);
      break;
    case EVT.CAPTURE:
      hud.setSlots(
        state.currentWord.split(""),
        state.charIndex,
        state.charIndex - 1
      );
      hud.setScore(state.score);
      audio.capture(payload.orbit);
      if (payload.orbit) audio.orbitBonus();
      // Node pop: scale the captured sprite up briefly.
      if (payload.node && payload.node.sprite) {
        payload.node.sprite.scale.set(1.6, 1.6, 1);
        setTimeout(() => {
          payload.node.sprite.scale.set(0.9, 0.9, 1);
        }, 180);
      }
      break;
    case EVT.WRONG:
      hud.shake();
      hud.flashMissSlot();
      audio.wrong();
      break;
    case EVT.WORD:
      hud.setCombo(state.combo);
      hud.setWords(state.wordsDone, words.length);
      audio.word();
      break;
    case EVT.RING:
      // Ring sweep handled by main's loop via a pending-ring list; see below.
      pendingRings.push({ word: payload.word, t: 0 });
      break;
    case EVT.GAMEOVER:
      hud.setWords(state.wordsDone, words.length);
      hud.showEnd([
        ["Words completed", String(state.wordsDone)],
        ["Best combo", "x" + state.bestCombo],
        ["Orbit bonuses", String(state.orbitBonuses)],
        ["Final score", String(state.score)],
      ]);
      audio.gameover();
      break;
  }
}

/* Rings: expanding glowing rings around the globe on word completion. */
const pendingRings = [];
function spawnRing() {}

/* Screen state. */
let mode = "start"; // 'start' | 'play' | 'over'

function startRound() {
  hud.hideScreens();
  newState();
  mode = "play";
  input.setEnabled(true);
  hud.setScore(0);
  hud.setCombo(1);
  hud.setWords(0, words.length);
  hud.setSlots(state.currentWord.split(""), 0);
  audio.start();
}

function restart() {
  if (mode === "play" || mode === "over") {
    startRound();
  }
}

input.onStart = () => {
  if (mode === "start" || mode === "over") startRound();
};
input.onRestart = () => {
  if (mode === "play" || mode === "over") restart();
};
input.onLetter = (letter) => {
  if (mode !== "play" || !state) return;
  state.press(letter);
  if (state.over) {
    mode = "over";
    input.setEnabled(false);
  }
};

/* Loop. */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (state && mode === "play") {
    state.update(dt);
    if (state.over) {
      mode = "over";
      input.setEnabled(false);
    }
  }

  // Advance ring sweeps.
  for (let i = pendingRings.length - 1; i >= 0; i--) {
    const r = pendingRings[i];
    r.t += dt;
    if (r.t > 1.4) pendingRings.splice(i, 1);
  }

  globe.update(dt);

  requestAnimationFrame(frame);
}

/* Start screen: show the globe behind the panel. */
if (shot === "play" || shot === "end") {
  // Screenshot mode: skip the title, run the deterministic scene immediately.
  newState();
  runShotScene(shot, state, hud, globe);
  mode = shot === "play" ? "play" : "over";
  input.setEnabled(mode === "play");
  // Freeze the round logic (no timer ticks) but keep a calm globe spin going
  // so the screenshot looks alive.
  let lastShot = performance.now();
  const renderShot = (now) => {
    const dt = Math.min(0.05, (now - lastShot) / 1000);
    lastShot = now;
    globe.update(dt * 0.5);
    requestAnimationFrame(renderShot);
  };
  renderShot(performance.now());
} else {
  hud.showStart();
  requestAnimationFrame(frame);
}
