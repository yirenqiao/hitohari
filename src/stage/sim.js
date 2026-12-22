import { COLS, ROWS, MARGIN } from "./sewing.js";

// Cloth and stones. Position-based dynamics with small steps: simple, stable, and quick enough for a phone.
export const NX = 68, NY = 48, CELL = 0.25;
export const W = (COLS + 2 * MARGIN) * CELL, D = (ROWS + 2 * MARGIN) * CELL;
const N = NX * NY, H = W / (NX - 1), G = 3.6;

export const toWorld = (u, v) => [(u + MARGIN) * CELL - W / 2, (v + MARGIN) * CELL - D / 2];
export const toCloth = (x, z) => [(x + W / 2) / CELL - MARGIN, (z + D / 2) / CELL - MARGIN];

export class Sim {
  constructor() {
    this.pos = new Float32Array(N * 4); this.old = new Float32Array(N * 3); this.w = new Float32Array(N).fill(1);
    this.soft = new Float32Array(N); // 0 firm, 1 torn
    this.cell = new Int16Array(N).fill(-1);
    this.pins = []; this.stones = []; this.taut = 0.985; this.gravity = 1; this.press = null; this.wind = 0; this.t = 0;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i, x = -W / 2 + i * H, z = -D / 2 + (j * D) / (NY - 1);
      this.pos.set([x, 0, z, 1], k * 4); this.old.set([x, 0, z], k * 3);
      const [u, v] = toCloth(x, z);
      if (u >= 0 && u < COLS && v >= 0 && v < ROWS) this.cell[k] = Math.floor(v) * COLS + Math.floor(u);
    }
    // eight teams hold the cloth: four corners and four sides
    for (const [i, j] of [[0, 0], [33, 0], [67, 0], [67, 23], [67, 47], [33, 47], [0, 47], [0, 23]]) {
      const k = j * NX + i; this.w[k] = 0; this.pins.push({ k, x: this.pos[k * 4], z: this.pos[k * 4 + 2] });
    }
    const c = [];
    const add = (a, b, s) => { const p = this.pos, d = Math.hypot(p[a * 4] - p[b * 4], p[a * 4 + 2] - p[b * 4 + 2]); c.push([a, b, d, s]); };
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i;
      if (i + 1 < NX) add(k, k + 1, 1);
      if (j + 1 < NY) add(k, k + NX, 1);
      if (i + 1 < NX && j + 1 < NY) { add(k, k + NX + 1, 0.35); add(k + 1, k + NX, 0.35); }
      if (i + 2 < NX) add(k, k + 2, 0.12);
      if (j + 2 < NY) add(k, k + 2 * NX, 0.12);
    }
    // shuffle in a fixed order so that the solver has no preferred direction
    let s = 11; for (let i = c.length - 1; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [c[i], c[j]] = [c[j], c[i]]; }
    this.ca = Int32Array.from(c, (x) => x[0]); this.cb = Int32Array.from(c, (x) => x[1]); this.cl = Float32Array.from(c, (x) => x[2]); this.cs = Float32Array.from(c, (x) => x[3]);
  }

  setSoft(cellSoft) { for (let k = 0; k < N; k++) this.soft[k] = this.cell[k] >= 0 && this.cell[k] < 93 ? cellSoft[this.cell[k]] : 0; }

  drop(s) { this.stones.push({ x: 0, y: 2, z: 0, vx: 0, vy: 0, vz: 0, r: 0.13, q: [Math.random(), Math.random(), Math.random()], ax: Math.random() * 6, spin: 1 + Math.random(), through: false, ...s }); }

  step(dt, sub = 7) {
    const { pos, old, w, soft, ca, cb, cl, cs } = this, h = dt / sub;
    this.t += dt;
    for (const p of this.pins) { pos[p.k * 4] = p.x * this.taut; pos[p.k * 4 + 1] = p.y || 0; pos[p.k * 4 + 2] = p.z * this.taut; }
    const g = -G * this.gravity * h * h, damp = Math.pow(0.22, h), pr = this.press, wind = this.wind;
    for (let n = 0; n < sub; n++) {
      for (let k = 0; k < N; k++) {
        if (!w[k]) continue;
        const a = k * 4, b = k * 3;
        for (let c = 0; c < 3; c++) { const p = pos[a + c]; let v = (p - old[b + c]) * damp; if (v > 0.03) v = 0.03; else if (v < -0.03) v = -0.03; old[b + c] = p; pos[a + c] = p + v; }
        pos[a + 1] += g;
        if (wind) pos[a + 1] += Math.sin(pos[a] * 2.1 + this.t * 1.3) * Math.cos(pos[a + 2] * 2.7 - this.t * 0.9) * wind * h * h;
        if (pr) { const dx = pos[a] - pr.x, dz = pos[a + 2] - pr.z, d2 = (dx * dx + dz * dz) / (pr.r * pr.r); if (d2 < 4) pos[a + 1] -= Math.exp(-d2 * 1.6) * pr.f * h * h; }
      }
      for (let i = 0; i < ca.length; i++) {
        const a = ca[i] * 4, b = cb[i] * 4, wa = w[ca[i]], wb = w[cb[i]], ws = wa + wb;
        if (!ws) continue;
        const dx = pos[b] - pos[a], dy = pos[b + 1] - pos[a + 1], dz = pos[b + 2] - pos[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        const loose = (soft[ca[i]] + soft[cb[i]]) * 0.5, L = cl[i] * (1 + 0.1 * loose);
        const f = ((d - L) / d / ws) * cs[i] * (1 - 0.55 * loose);
        pos[a] += dx * f * wa; pos[a + 1] += dy * f * wa; pos[a + 2] += dz * f * wa;
        pos[b] -= dx * f * wb; pos[b + 1] -= dy * f * wb; pos[b + 2] -= dz * f * wb;
      }
      this.moveStones(h);
    }
    this.stones = this.stones.filter((s) => s.y > -4.5 && s.y < 7);
  }

  moveStones(h) {
    const { pos, soft } = this, S = this.stones;
    for (const s of S) {
      s.vy -= (s.lift ? -5 : G) * h; s.vx *= 1 - 0.5 * h; s.vz *= 1 - 0.5 * h;
      s.x += s.vx * h; s.y += s.vy * h; s.z += s.vz * h;
      s.ax += (s.touch ? Math.hypot(s.vx, s.vz) / s.r : s.spin) * h; s.touch = false;
      if (s.through || s.lift) continue;
      const [u, v] = toCloth(s.x, s.z), c = u >= 0 && v >= 0 && u < COLS && v < ROWS ? Math.floor(v) * COLS + Math.floor(u) : -1;
      const near = pos[(Math.min(NY - 1, Math.max(0, Math.round((s.z + D / 2) / H))) * NX + Math.min(NX - 1, Math.max(0, Math.round((s.x + W / 2) / H)))) * 4 + 1];
      if (c >= 0 && c < 93 && this.weak?.(c) && s.y - s.r * 0.6 < near) { s.through = true; s.vy *= 0.72; this.onTear?.(c, s); continue; }
      const i0 = Math.max(0, Math.floor((s.x - s.r + W / 2) / H)), i1 = Math.min(NX - 1, Math.ceil((s.x + s.r + W / 2) / H)), j0 = Math.max(0, Math.floor((s.z - s.r + D / 2) / H)), j1 = Math.min(NY - 1, Math.ceil((s.z + s.r + D / 2) / H));
      let fx = 0, fy = 0, fz = 0, n = 0;
      for (let j = j0 - 1; j <= j1 + 1; j++) for (let i = i0 - 1; i <= i1 + 1; i++) {
        if (i < 0 || j < 0 || i >= NX || j >= NY) continue;
        const k = j * NX + i, a = k * 4; if (soft[k] > 0.9) continue;
        let dx = pos[a] - s.x, dy = pos[a + 1] - s.y, dz = pos[a + 2] - s.z; const d = Math.hypot(dx, dy, dz) || 1e-6, R = s.r + 0.012;
        if (d > R) continue;
        if (dy > 0) dy = -dy * 0.2; // the cloth is always below the stone
        const m = Math.hypot(dx, dy, dz) || 1e-6, push = R - d, f = push * 0.62; dx /= m; dy /= m; dz /= m;
        if (this.w[k]) { pos[a] += dx * f; pos[a + 1] += dy * f; pos[a + 2] += dz * f; }
        fx -= dx * push; fy -= dy * push; fz -= dz * push; n++;
      }
      if (n) {
        const k = 0.5 / Math.sqrt(n), px = fx * k, py = fy * k, pz = fz * k;
        s.x += px * 0.4; s.y += py * 0.4; s.z += pz * 0.4; s.vx += (px / h) * 0.1; s.vy += (py / h) * 0.13; s.vz += (pz / h) * 0.1; s.touch = true;
        s.vx *= 1 - 1.6 * h; s.vz *= 1 - 1.6 * h; s.vy *= 1 - 3.2 * h;
      }
    }
    for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) {
      const a = S[i], b = S[j]; if (a.through !== b.through) continue;
      const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-6, o = a.r + b.r - d;
      if (o > 0) { const f = (o / d) * 0.3; a.x -= dx * f; a.y -= dy * f; a.z -= dz * f; b.x += dx * f; b.y += dy * f; b.z += dz * f; const k = (o / d / h) * 0.06; a.vx -= dx * k; a.vz -= dz * k; b.vx += dx * k; b.vz += dz * k; }
    }
  }

  height(x, z) {
    const i = Math.min(NX - 1, Math.max(0, Math.round((x + W / 2) / H))), j = Math.min(NY - 1, Math.max(0, Math.round((z + D / 2) / H)));
    return this.pos[(j * NX + i) * 4 + 1];
  }
}
