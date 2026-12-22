import { Renderer } from "./gl.js";
import { Sim, toWorld, toCloth, CELL } from "./sim.js";
import { COLS, ROWS, INDEX, cellOf } from "./sewing.js";
import { ANNEX_A, CADENCE } from "../data/promises.js";
import { RISKS } from "../data/risks.js";

// Scroll decides what should be true. Time decides how it gets there. P is the position in the story, 0 to 7.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
export const FOCUS = INDEX.get("5.16");
export const LAST_DAY = 200;
export const dayAt = (P) => Math.round(clamp((P - 2.62) / 0.98) * LAST_DAY);

const [fx, fz] = toWorld(cellOf(FOCUS)[0] + 0.5, cellOf(FOCUS)[1] + 0.5);
//    P     x      y      z     dist  el   az   taut
const CAM = [
  [0.0, 0.0, -0.1, 0.05, 3.9, 63, -9, 0.988],
  [0.6, 0.0, -0.1, 0.0, 3.3, 60, 6, 0.985],
  [1.0, 0.05, -0.12, 0.0, 3.2, 54, 13, 0.985],
  [1.55, fx * 0.7, -0.08, fz * 0.7, 1.5, 50, 20, 0.99],
  [2.0, fx, -0.045, fz, 0.42, 47, 26, 0.993],
  [2.35, fx, -0.045, fz, 0.47, 50, 20, 0.993],
  [2.9, 0.0, -0.12, 0.0, 3.3, 48, -12, 0.98],
  [3.4, 0.0, -0.14, 0.05, 3.4, 40, -24, 0.972],
  [4.0, 0.0, -0.34, 0.0, 3.5, 21, -33, 0.972],
  [4.5, 0.0, -0.3, 0.0, 3.5, 24, -26, 0.972],
  [5.0, 0.0, -0.12, 0.0, 3.1, 55, -5, 0.982],
  [5.45, 0.0, -0.12, 0.0, 3.1, 52, 6, 0.984],
  [6.0, 0.0, -0.1, 0.0, 3.4, 23, 27, 0.982],
  [6.45, 0.0, -0.08, 0.0, 3.5, 34, 20, 0.985],
  [7.0, 0.0, 0.0, 0.0, 4.85, 87, 0, 1.004],
];
function camAt(P) {
  let i = 0; while (i < CAM.length - 2 && P > CAM[i + 1][0]) i++;
  const a = CAM[i], b = CAM[i + 1], t = smooth(a[0], b[0], P);
  return a.map((v, k) => (k === 4 ? Math.exp(mix(Math.log(v), Math.log(b[k]), t)) : mix(v, b[k], t)));
}

export class Story {
  constructor(canvas, { lite = false, still = false } = {}) {
    this.r = new Renderer(canvas, lite); this.sim = new Sim(); this.still = still;
    this.P = 0; this.t = 0; this.born = 0; this.title = [0, 0]; this.sig = 0;
    this.cell = ANNEX_A.map((p, i) => ({ i, days: CADENCE[p.cadence].days, rnd: ((i * 7919) % 93) / 93, grow: 0, loosen: 0, hole: 0, patch: 0, yellow: 0, red: 0, torn: false, mend: 0, wait: 0 }));
    this.today = null; this.hover = -1; this.lastP = 0; this.needle = { x: -2.4, y: 0.6, z: 0.4, dx: 1, dz: 0, on: 0 }; this.trail = [];
    this.dropAt = 0; this.dropped = 0; this.wave = ""; this.queue = []; this.pointer = null; this.labels = [];
    this.sim.weak = (c) => this.cell[c].loosen > 0.3 && this.cell[c].patch < 0.4;
    this.sim.onTear = (c, s) => { this.cell[c].torn = true; s.tore = c; };
    this.risks = RISKS.map((r, i) => ({ ...r, cells: r.by.filter((b) => INDEX.has(b)).map((b) => INDEX.get(b)), i })).map((r) => ({ ...r, at: [...r.cells].sort((a, b) => this.cell[a].days - this.cell[b].days)[0] }));
    for (let i = 0; i < 90; i++) this.sim.step(1 / 60, 5);
  }

  // The desk tells the cloth how today really looks: a map from control number to state.
  setToday(states) { this.today = this.cell.map((c) => states[ANNEX_A[c.i].id] || "kept"); }

  tearAt(sx, sy) {
    const hit = this.pick(sx, sy); if (hit < 0) return -1;
    const [cu, cv] = cellOf(hit); let best = -1, bd = 1.6;
    for (const c of this.cell) if (c.hole > 0.15 && !c.mend) { const [u, v] = cellOf(c.i), d = Math.hypot(u - cu, v - cv); if (d < bd) { bd = d; best = c.i; } }
    return best;
  }
  mendCell(c) { if (c >= 0 && !this.cell[c].mend && !this.queue.includes(c)) this.queue.push(c); }
  pick(sx, sy) {
    let h = -0.1, w = null;
    for (let k = 0; k < 4; k++) { w = this.r.ray(sx, sy, h); if (!w) return -1; h = this.sim.height(...w); }
    const [u, v] = toCloth(...w); if (u < 0 || v < 0 || u >= COLS || v >= ROWS) return -1;
    const c = Math.floor(v) * COLS + Math.floor(u); return c < 93 ? c : -1;
  }
  counts() { const d = dayAt(this.P), n = this.cell.filter((c) => d > c.days).length; return { day: d, loose: n, torn: this.cell.filter((c) => c.hole > 0.2 && c.patch < 0.5).length, mended: this.cell.filter((c) => c.patch > 0.5).length }; }

  frame(dt, P, W, H, dpr) {
    this.P = P; dt = Math.min(dt, 0.12); this.t += dt; const { r, sim } = this, t = this.t;
    r.resize(Math.round(W * dpr), Math.round(H * dpr));

    // --- the title: sewn when the page opens, pulled out when the story starts
    this.born = Math.min(1, this.born + dt / 4.6);
    const e = this.born, sewn = e < 1 ? 1 - Math.pow(1 - e, 1.35) : 1;
    this.title[0] = sewn; this.title[1] = smooth(0.2, 0.72, P);

    // --- what every cell should look like at P
    const day = dayAt(P), S = clamp((P - 0.5) / 0.95) * 93, back = P < 3.55, un = P < 4.5, map = P > 6.55 && this.today;
    let front = -1, frontGrow = 0;
    const M = clamp((P - 4.72) / 0.66);
    if (un) this.queue = [];
    if (P > 5.5) for (const c of this.cell) if ((c.torn || day > c.days) && !c.mend && !this.queue.includes(c.i)) { this.queue.push(c.i); if (P > 6.5 || P - this.lastP > 0.5) c.mend = 1; }
    let lanes = 1;
    if (!un && P <= 5.5) {
      const bad = this.cell.filter((c) => (c.torn || c.loosen > 0.4) && !c.mend && !this.queue.includes(c.i)).sort((a, b) => b.hole - a.hole || a.i - b.i);
      this.nBad ||= bad.length;
      const lag = M - 1 + bad.length / Math.max(1, this.nBad);
      lanes = 1 + Math.min(6, Math.max(0, Math.floor(lag * 9)));
      if (lag > 0) while (bad.length && this.queue.length < lanes) this.mendCell(bad.shift().i);
    }
    if (un) this.nBad = 0;
    const busy = [];
    for (let k = 0; k < Math.min(this.queue.length, P > 5.5 ? 93 : lanes); k++) { const c = this.cell[this.queue[k]]; c.mend = Math.min(1, c.mend + dt * (P > 5.5 ? 0.9 + 1.4 * this.cell[this.queue[k]].rnd : 1.15 + this.queue.length * 0.35)); busy.push(c); }
    this.queue = this.queue.filter((i) => this.cell[i].mend < 1);
    const k1 = 1 - Math.exp(-dt * 5), k2 = 1 - Math.exp(-dt * 9);
    for (const c of this.cell) {
      if (back) { c.torn = false; } if (un) c.mend = 0;
      let grow = clamp(S - c.i), loosen = clamp((day - c.days) / 34), hole = clamp((day - c.days - 34) / 46) * (0.45 + 0.4 * c.rnd), patch = 0, yellow = 0, red = 0;
      if (c.torn) { hole = Math.max(hole, 1.0); loosen = 1; }
      if (c.mend > 0) { patch = smooth(0, 0.35, c.mend); grow = c.mend < 1 ? smooth(0.3, 1, c.mend) : 1; loosen = c.mend > 0.3 ? 0 : loosen; }
      if (map) {
        const s = this.today[c.i]; const g = smooth(6.55, 6.8, P);
        yellow = s === "soon" ? g : 0; if (s === "loose" || s === "never") { patch *= 1 - g; loosen = Math.max(loosen, 0.42 * g); hole = Math.max(c.torn ? hole * (1 - g) : 0, 0.42 * g); red = g; } else if (s === "out") grow *= 1 - 0.8 * g;
      }
      const instant = c.mend > 0 && c.mend < 1;
      c.grow = instant ? grow : c.grow + (grow - c.grow) * (P < 2 ? 1 : k2); c.loosen = instant && c.mend > 0.3 ? 0 : c.loosen + (loosen - c.loosen) * k1; c.hole += (hole - c.hole) * (c.torn ? k2 : k1); c.patch += (patch - c.patch) * k2; c.yellow += (yellow - c.yellow) * k1; c.red += (red - c.red) * k1;
      if (P < 2 && c.grow > 0 && c.grow < 1) { front = c.i; frontGrow = c.grow; }
      if (instant && busy[0] === c) { front = c.i; frontGrow = c.grow; }
      const [x, y] = cellOf(c.i), o = (y * COLS + x) * 4, o2 = ((y + ROWS) * COLS + x) * 4;
      r.cells.set([c.grow, c.loosen, c.hole < 0.02 ? 0 : c.hole, c.patch < 0.01 ? 0 : c.patch], o); r.cells.set([c.yellow, c.red, 0, 0], o2);
      this.soft ??= new Float32Array(93); this.soft[c.i] = Math.max(clamp(c.loosen * 0.75), c.hole > 0.3 ? 1 : 0) * (1 - c.patch);
    }
    sim.setSoft(this.soft);

    // --- stones
    const wave = P > 3.62 && P < 4.62 ? "fall" : P > 5.6 && P < 6.6 && !this.queue.length ? "hold" : "";
    if (wave !== this.wave) { this.wave = wave; this.dropped = 0; this.dropAt = t + 0.15; if (!wave) for (const s of sim.stones) { if (P > 6) { s.lift = true; s.vy = 2.2 + Math.random(); } else s.through = true; } else sim.stones = sim.stones.filter((s) => s.through); }
    if (wave && t > this.dropAt && this.dropped < this.risks.length) {
      const k = this.risks[this.dropped++], [u, v] = cellOf(k.at), [x, z] = toWorld(u + 0.5, v + 0.5);
      sim.drop({ x: x * (wave === "hold" ? 0.8 : 1) + (Math.random() - 0.5) * 0.02, y: 1.5, z: z * (wave === "hold" ? 0.8 : 1), vy: -0.6, r: 0.085 + 0.0032 * k.l * k.i, risk: k, wave }); this.dropAt = t + (wave === "fall" ? 0.62 : 0.34);
    }
    const cam = camAt(P); sim.taut = cam[7]; sim.gravity = mix(1, 0.15, smooth(6.55, 6.9, P)); sim.wind = 0.5 * (1 - smooth(1.5, 1.9, P) * (1 - smooth(2.4, 2.7, P)));

    // --- camera
    const asp = W / H, tall = asp < 0.8, fit = tall ? 1.52 : asp < 1.5 ? 1 + (1.5 - asp) * 0.55 : 1, near = cam[4] < 1.2;
    const tour = this.still ? 0 : 1;
    r.camera({ x: cam[1], y: cam[2], z: cam[3], dist: cam[4] * (near ? mix(1, fit, 0.35) : fit), el: cam[5] + Math.sin(t * 0.23) * 0.7 * tour, az: cam[6] + Math.sin(t * 0.17) * 1.3 * tour * (P > 6.6 ? 0 : 1), fov: tall ? 46 : 34, sx: tall ? 0 : 0.34 * (1 - smooth(0.25, 0.75, P)) + 0.35 * smooth(6.5, 7, P) + 0.12 * smooth(0.6, 1, P) * (1 - smooth(6.4, 6.6, P)), sy: tall ? 0.34 : 0.05 });
    if (this.pointer) { const w = r.ray(this.pointer[0], this.pointer[1], -0.12); const near2 = cam[4] < 1; sim.press = w && Math.abs(w[0]) < 1.7 && Math.abs(w[1]) < 1.2 && P < 6.6 ? { x: w[0], z: w[1], r: near2 ? 0.05 : 0.17, f: near2 ? 3 : 9 } : null; } else sim.press = null;
    for (let left = this.still ? 1 / 60 : dt; left > 0.001; left -= 1 / 30) sim.step(Math.min(left, 1 / 30));

    // --- needle and its thread
    const nd = this.needle; let to = null;
    if (e < 1 && P < 0.5) { const L = r.cloth.title, k = Math.min(L.length - 1, Math.floor(sewn * L.length)), [a, b] = L[k]; to = [b[0], b[1], b[0] - a[0], b[1] - a[1]]; }
    else if (front >= 0) to = r.front(front, frontGrow);
    const ribbons = [];
    if (to) {
      const [x, z] = toWorld(to[0], to[1]), l = Math.hypot(to[2], to[3]) || 1, y = sim.height(x, z), kk = 1 - Math.exp(-dt * (front >= 0 && P < 2 ? 14 : 22));
      const far = Math.hypot(nd.x - x, nd.z - z); if (nd.on < 0.02) { nd.x = x - 0.4; nd.y = y + 0.5; nd.z = z + 0.2; }
      nd.x += (x - nd.x) * kk; nd.z += (z - nd.z) * kk; nd.y += (y + 0.012 + Math.min(0.12, far * 0.5) + Math.abs(Math.sin(t * 16)) * 0.02 - nd.y) * kk; nd.dx += (to[2] / l - nd.dx) * kk * 0.5; nd.dz += (to[3] / l - nd.dz) * kk * 0.5; nd.on += (1 - nd.on) * Math.min(1, dt * 6); nd.anchor = [x, y, z];
    } else if (nd.on > 0) { nd.on = Math.max(0, nd.on - dt * (cam[4] < 1.6 ? 6 : 1.4)); nd.y += dt * 1.6; nd.x += dt * 0.7; }
    if (nd.on > 0.01) {
      const m = Math.hypot(nd.dx, nd.dz) || 1, dx = nd.dx / m, dz = nd.dz / m, len = CELL * 1.15, up = 0.5, tip = [nd.x + dx * 0.03, nd.y - 0.012, nd.z + dz * 0.03], tail = [nd.x - dx * len * 0.86, nd.y + len * up, nd.z - dz * len * 0.86], pts = [];
      for (let i = 0; i <= 10; i++) pts.push(tip.map((v, k) => mix(v, tail[k], i / 10)));
      ribbons.push({ p: pts, r: (q) => 0.0072 * nd.on * (q < 0.35 ? 0.12 + (q / 0.35) * 0.88 : q > 0.96 ? 0.6 : 1), kind: 1 });
      if (nd.anchor) { const A = nd.anchor, th = []; for (let i = 0; i <= 22; i++) { const q = i / 22, w = Math.sin(q * Math.PI); th.push([mix(tail[0], A[0] - dx * 0.05, q) - dx * w * 0.22 + Math.sin(t * 3 + q * 7) * w * 0.012, mix(tail[1], A[1] + 0.006, q) + w * 0.03 - q * w * 0.05, mix(tail[2], A[2] - dz * 0.05, q) - dz * w * 0.22 + Math.cos(t * 2.3 + q * 6) * w * 0.016]); } ribbons.push({ p: th, r: 0.0036 * clamp(nd.on * 2.5 - 1.2), kind: 0 }); }
    }
    for (const p of sim.pins) { const a = [sim.pos[p.k * 4], sim.pos[p.k * 4 + 1], sim.pos[p.k * 4 + 2]], l = Math.hypot(a[0], a[2]), c = []; for (let i = 0; i <= 8; i++) { const q = (i / 8) * 4.2; c.push([a[0] + (a[0] / l) * q, a[1] + q * 0.28 - Math.sin((i / 8) * Math.PI) * 0.03, a[2] + (a[2] / l) * q]); } ribbons.push({ p: c, r: 0.009, kind: 2 }); }

    this.sig += (smooth(6.0, 6.3, P) - this.sig) * k1;
    this.lastP = P;
    r.draw({ pos: sim.pos, ribbons, stones: sim.stones, title: this.title, sig: this.sig, hover: this.hover, time: t });
    this.labels = sim.stones.filter((s) => s.risk && !s.lift).map((s) => { const [x, y, w] = r.project([s.x, s.y, s.z]); return { id: s.risk.id + s.wave, risk: s.risk, x: x * W, y: y * H, r: (s.r / (w * r.tan)) * H * 0.5, on: s.y > (s.through ? -1.5 : -9) && x > 0.02 && x < 0.98 && y > -0.02 && y < 1.02 && (s.wave === "fall" ? P < 4.6 : P > 5.6) ? 1 : 0, through: s.through }; });
  }
  resting() { return this.queue.length === 0 && this.sim.stones.length === 0 && this.born >= 1 && this.needle.on <= 0; }
}
