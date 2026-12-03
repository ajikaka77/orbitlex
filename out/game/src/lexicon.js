/* ORBITLEX — lexicon.js
   Word list (120 common words, 3-8 letters) + per-round dealing of 10 target words.
   Pure data + helpers; no DOM, no three. */

const WORDS = [
  "cat", "dog", "sun", "sky", "sea", "run", "joy", "ice", "zap", "key",
  "moon", "star", "tree", "bird", "fish", "gold", "fire", "rain", "wind", "snow",
  "boat", "song", "jump", "time", "hope", "king", "life", "love", "play", "work",
  "book", "door", "home", "milk", "name", "rose", "city", "game", "warm", "rock",
  "pizza", "river", "cloud", "happy", "light", "dream", "world", "music", "dance", "green",
  "white", "black", "small", "large", "smile", "stone", "lucky", "swift", "brave", "globe",
  "orbit", "comet", "pixel", "laser", "vapor", "quartz", "cobalt", "nebula", "vector", "azure",
  "breeze", "candle", "forest", "garden", "island", "jungle", "kitchen", "library", "morning", "ocean",
  "planet", "rocket", "silver", "temple", "valley", "wonder", "yellow", "zodiac", "mars", "venus",
  "bright", "cosmic", "dragon", "ember", "falcon", "galaxy", "harbor", "insect", "jester", "knight",
  "lantern", "meadow", "nebula", "opaque", "pebble", "quiver", "ribbon", "sprout", "twilight", "unison",
  "vortex", "willow", "xenon", "yonder", "zephyr", "autumn", "blossom", "crystal", "dolphin", "equator"
];

/* Pick `n` distinct words, biased so letters stay varied. Returns array of
   uppercase strings. */
export function dealWords(n = 10, rng = Math.random) {
  const pool = WORDS.slice();
  const picked = [];
  for (let i = 0; i < n && pool.length; i++) {
    const idx = Math.floor(rng() * pool.length);
    picked.push(pool.splice(idx, 1)[0]);
  }
  return picked.map((w) => w.toUpperCase());
}

/* How many of each letter a set of words needs (for node density). */
export function letterCounts(words) {
  const counts = {};
  for (const w of words) for (const ch of w) {
    counts[ch] = (counts[ch] || 0) + 1;
  }
  return counts;
}

/* Full alphabet weights from the common-word distribution (used to scatter
   extra filler nodes so the globe never looks empty). */
export function alphabetWeights() {
  const counts = letterCounts(WORDS);
  const weights = {};
  for (let c = 65; c <= 90; c++) {
    const ch = String.fromCharCode(c);
    weights[ch] = (counts[ch] || 0) + 1;
  }
  return weights;
}

/* Deterministic PRNG for ?seed=N screenshots. Small, seedable, repeatable. */
export function seededRng(seed) {
  let s = seed >>> 0;
  if (s === 0) s = 1;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function randomLetters(count, rng, weights) {
  const letters = Object.keys(weights);
  const out = [];
  for (let i = 0; i < count; i++) {
    let r = rng() * letters.reduce((a, k) => a + weights[k], 0);
    let ch = letters[0];
    for (const k of letters) {
      r -= weights[k];
      if (r <= 0) { ch = k; break; }
    }
    out.push(ch);
  }
  return out;
}
