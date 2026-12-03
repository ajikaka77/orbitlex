/* ORBITLEX — globe.js
   three.js scene: renderer, perspective camera, starfield Points, wireframe
   globe sphere, glowing letter-node sprites built from canvas textures.
   Exposes: update(dt), nodes (list of live nodes), globe group (for rings),
   capture helpers and drag-rotate / wheel-zoom input. No DOM logic. */

import * as THREE from "three";

export const NODE_CAP = 84;

// Shared scratch vectors for per-frame work (no per-frame allocations).
const _v0 = new THREE.Vector3();
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();

export class Globe {
  constructor(canvas, seed = 1) {
    this.canvas = canvas;
    this.seed = seed >>> 0 || 1;

    // Renderer — one directional + ambient light, capped pixel ratio.
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setClearColor(0x041512);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1000);
    this.camera.position.set(0, 0.6, 7.4);

    // Lights.
    const ambient = new THREE.AmbientLight(0x9fd8c7, 0.7);
    this.scene.add(ambient);
    const dir = new THREE.DirectionalLight(0xffffff, 1.15);
    dir.position.set(3, 4, 5);
    this.scene.add(dir);

    this._buildStarfield();
    this._buildGlobe();

    // Interaction state.
    this._drag = { active: false, lastX: 0, lastY: 0 };
    this._spinTarget = 0;      // auto-rotation angle (rad/s)
    this.spinSpeed = 0.22;     // base auto-rotation speed
    this._userPitch = 0.0;     // manual pitch offset
    this._zoom = 1.0;          // wheel zoom factor
    this.baseCameraZ = this.camera.position.z;
    this.stunUntil = 0;        // globe spin stunned by a wrong key press

    this._bindInput();
    this.resize();

    window.addEventListener("resize", () => this.resize());
  }

  /* ---------- construction ---------- */

  _buildStarfield() {
    const count = 700;
    const positions = new Float32Array(count * 3);
    const rng = this._rng();
    for (let i = 0; i < count; i++) {
      // Distribute on a large sphere shell so no per-frame allocation.
      const theta = rng() * Math.PI * 2;
      const phi = Math.acos(2 * rng() - 1);
      const r = 40 + rng() * 50;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xf2ead8,
      size: 0.14,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.8,
    });
    this.starfield = new THREE.Points(geo, mat);
    this.scene.add(this.starfield);
  }

  _buildGlobe() {
    this.globeGroup = new THREE.Group();
    this.scene.add(this.globeGroup);

    // Wireframe sphere (the planet) — reuses shared geometry/material.
    const sphereGeo = new THREE.SphereGeometry(2.15, 24, 18);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x3fd8c7,
      wireframe: true,
      transparent: true,
      opacity: 0.18,
    });
    this.sphere = new THREE.Mesh(sphereGeo, wireMat);
    this.globeGroup.add(this.sphere);

    // Nodes are sprites; store their live state in this.nodes.
    this.nodes = [];
    this._textureCache = new Map(); // letter -> CanvasTexture (reused)
  }

  /* Create a letter node sprite pinned at a point on the globe surface.
     Returns the sprite and its surface angle (for hemisphere checks). */
  makeNode(letter, lat, lon) {
    const texture = this._texture(letter);
    const mat = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);

    // Position on a sphere of radius 2.15 (a touch above the wireframe shell).
    const radius = 2.2;
    const latRad = lat * (Math.PI / 180);
    const lonRad = lon * (Math.PI / 180);
    const x = radius * Math.cos(latRad) * Math.cos(lonRad);
    const y = radius * Math.sin(latRad);
    const z = radius * Math.cos(latRad) * Math.sin(lonRad);
    sprite.position.set(x, y, z);

    sprite.scale.set(0.9, 0.9, 1);
    this.globeGroup.add(sprite);

    const node = {
      sprite,
      letter,
      lat,
      lon,
      baseScale: 0.9,
      // For the far-side penalty / orbit bonus we later read node.sprite
      // world position vs camera; helpers below.
    };
    this.nodes.push(node);
    return node;
  }

  /* Canvas-generated texture for a glowing letter node (cached per letter). */
  _texture(letter) {
    if (this._textureCache.has(letter)) return this._textureCache.get(letter);
    const tex = this._letterTexture(letter);
    this._textureCache.set(letter, tex);
    return tex;
  }

  /* Canvas-generated texture for a glowing letter node. */
  _letterTexture(letter) {
    const size = 128;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, size, size);

    // Thin, tight halo — crisp letters over a faint edge glow.
    const g = ctx.createRadialGradient(64, 64, 26, 64, 64, 56);
    g.addColorStop(0, "rgba(63,216,199,0.28)");
    g.addColorStop(0.6, "rgba(63,216,199,0.10)");
    g.addColorStop(1, "rgba(63,216,199,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    // Letter itself — large, crisp, near-white with a teal cast on the halo.
    ctx.shadowColor = "rgba(63,216,199,0.65)";
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#f2ead8";
    ctx.font = "bold 74px 'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(letter, 64, 66);
    ctx.shadowBlur = 0;

    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    return tex;
  }

  /* ---------- input ---------- */

  _bindInput() {
    const cv = this.canvas;
    cv.addEventListener("pointerdown", (e) => {
      this._drag.active = true;
      this._drag.lastX = e.clientX;
      this._drag.lastY = e.clientY;
    });
    window.addEventListener("pointermove", (e) => {
      if (!this._drag.active) return;
      const dx = e.clientX - this._drag.lastX;
      const dy = e.clientY - this._drag.lastY;
      this._drag.lastX = e.clientX;
      this._drag.lastY = e.clientY;
      this._userPitch = THREE.MathUtils.clamp(
        this._userPitch - dy * 0.005, -0.8, 0.8
      );
      this._spinTarget += dx * 0.005;
    });
    window.addEventListener("pointerup", () => { this._drag.active = false; });
    cv.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        this._zoom = THREE.MathUtils.clamp(this._zoom - e.deltaY * 0.0006, 0.7, 1.5);
      },
      { passive: false }
    );
  }

  /* Stun the auto-spin for a moment (wrong key). */
  stun(seconds = 0.8) {
    this.stunUntil = performance.now() + seconds * 1000;
  }

  /* Manually nudge the spin (used by main for targeting easing). */
  spinBy(delta) {
    this._spinTarget += delta;
  }

  /* ---------- per-frame ---------- */

  update(dt) {
    const now = performance.now();

    // Auto-rotate unless stunned by a wrong key.
    if (now < this.stunUntil) {
      // Ease back into rotation.
      this._spinTarget = this._spinTarget * 0.92;
    } else {
      this._spinTarget += this.spinSpeed * dt;
    }

    this.globeGroup.rotation.y = this._spinTarget;
    this.globeGroup.rotation.x = this._userPitch;

    // Dim nodes on the far hemisphere (0.15 floor) so facing letters pop.
    const camDir = this.camera.getWorldDirection(_v0).normalize();
    for (const node of this.nodes) {
      const wp = node.sprite.getWorldPosition(_v1);
      const toward = _v2.subVectors(wp, this.camera.position).normalize();
      const facing = toward.dot(camDir);
      // t from 0.15 (far) to 1.0 (facing); clamp so nothing vanishes entirely.
      const t = Math.max(0.15, Math.min(1, 0.15 + 0.85 * (facing + 0.25)));
      node.sprite.material.opacity = t;
      // Slight desaturation on the far side: nudge material color toward grey.
      const sat = 0.35 + 0.65 * Math.max(0, Math.min(1, (facing + 0.5) / 1.5));
      node.sprite.material.color.setScalar(sat);
    }

    // Camera zoom ease.
    const targetZ = this.baseCameraZ * (1 / this._zoom);
    this.camera.position.z += (targetZ - this.camera.position.z) * Math.min(1, dt * 6);

    // Gentle bob of the starfield for life (tiny, cheap).
    this.starfield.rotation.y += dt * 0.004;

    this._render();
  }

  _render() {
    this.camera.aspect = this.canvas.clientWidth / this.canvas.clientHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.render(this.scene, this.camera);
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /* Whether a node's current world position is on the camera-facing hemisphere. */
  isFacing(node) {
    const v = node.sprite.getWorldPosition(new THREE.Vector3());
    v.sub(this.camera.position);
    const dot = v.normalize().dot(this.camera.getWorldDirection(new THREE.Vector3()));
    return dot > 0;
  }

  /* ---------- random ---------- */

  _rng() {
    // Deterministic per-globe stream; reused across construction only.
    let s = this.seed;
    return function next() {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  /* Scatter up to `cap` letter nodes across the globe surface using the
     given per-letter weights. Returns the nodes created. */
  scatter(weights, cap = NODE_CAP, rng = this._rng()) {
    const letters = Object.keys(weights);
    const total = letters.reduce((a, k) => a + weights[k], 0);
    const made = [];
    const existing = this.nodes.length;
    for (let i = 0; i < cap; i++) {
      // Weighted pick.
      let r = rng() * total;
      let ch = letters[0];
      for (const k of letters) {
        r -= weights[k];
        if (r <= 0) { ch = k; break; }
      }
      const lat = (rng() * 160 - 80) * 0.9; // mostly toward the equator
      const lon = rng() * 360;
      made.push(this.makeNode(ch, lat, lon));
    }
    return made;
  }
}

export default Globe;
