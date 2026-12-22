import TITLE from "../data/title.js";
import { ANNEX_A } from "../data/promises.js";

// Everything that is sewn, as short dashes in cloth units. One cell is 1 x 1, and the cloth holds 12 x 8 cells.
export const COLS = 12, ROWS = 8, MARGIN = 0.7;
export const cellOf = (i) => [i % COLS, Math.floor(i / COLS)];
export const INDEX = new Map(ANNEX_A.map((p, i) => [p.id, i]));

const line = (...p) => p;
const arc = (cx, cy, r, a, b, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r]; });
const q = Math.PI / 2, R = Math.SQRT1_2;

// Four traditional sashiko patterns, one for each theme.
export const PATTERNS = {
  // hemp leaf: grows fast and straight. How the company is organised.
  5: (() => {
    const c = [0.5, 0.5], k = 0.27, out = [line([0, 0], c), line([1, 0], c), line([1, 1], c), line([0, 1], c)];
    for (const [a, b, p] of [[[0, 0], [1, 0], [0.5, k]], [[1, 0], [1, 1], [1 - k, 0.5]], [[1, 1], [0, 1], [0.5, 1 - k]], [[0, 1], [0, 0], [k, 0.5]]]) out.push(line(a, p, b), line(p, c));
    return out;
  })(),
  // seven treasures: linked circles. People.
  6: [arc(0, 0, R, 0, q), arc(1, 0, R, q, 2 * q), arc(1, 1, R, 2 * q, 3 * q), arc(0, 1, R, 3 * q, 4 * q)],
  // measuring boxes: a room inside a room. Places.
  7: [0.07, 0.21, 0.35].map((m) => line([m, m], [1 - m, m], [1 - m, 1 - m], [m, 1 - m], [m, m])),
  // small crosses on a grid. Technology.
  8: [0.125, 0.375, 0.625, 0.875].flatMap((y) => [0.125, 0.375, 0.625, 0.875].flatMap((x) => [line([x - 0.082, y], [x + 0.082, y]), line([x, y - 0.082], [x, y + 0.082])])),
};

function dashes(path, len, gap, emit) {
  const seg = []; let total = 0;
  for (let i = 1; i < path.length; i++) { const d = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); seg.push([total, d]); total += d; }
  const at = (s) => { let i = seg.findIndex(([a, d]) => s <= a + d); if (i < 0) i = seg.length - 1; const [a, d] = seg[i], t = d ? (s - a) / d : 0; return [path[i][0] + (path[i + 1][0] - path[i][0]) * t, path[i][1] + (path[i + 1][1] - path[i][1]) * t]; };
  const n = Math.max(1, Math.round((total + gap) / (len + gap))), unit = (total + gap) / n;
  for (let i = 0; i < n; i++) { const a = at(i * unit), b = at(Math.min(total, i * unit + unit - gap)); emit(a, b); }
}

// kind: 0 title, 1 cell, 2 hem, 3 signature
export function build(lite) {
  const out = []; // u0 v0 u1 v1 | cell order kind random
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const push = (a, b, cell, order, kind) => out.push([a[0], a[1], b[0], b[1], cell, order, kind, rnd()]);

  const sew = (word, x, y, size, kind, len) => {
    const list = [];
    for (const l of word.lines) dashes(l.map(([a, b]) => [x + a * size, y + b * size]), len, len * 0.52, (a, b) => list.push([a, b]));
    list.forEach(([a, b], i) => push(a, b, -1, i / list.length, kind));
    return list;
  };
  const ja = 3.1, title = [...sew(TITLE.ja, 6 - (TITLE.ja.w * ja) / 2, 0.35, ja, 0, 0.2)];
  const nJa = title.length;
  title.push(...sew(TITLE.en, 6 - (TITLE.en.w * 1.55) / 2 + 0.05, 4.55, 1.55, 0, 0.115));
  out.forEach((d, i) => (d[5] = i / title.length));

  ANNEX_A.forEach((p, i) => {
    const [c, r] = cellOf(i), list = [], pad = 0.035, k = 1 - 2 * pad;
    for (const path of PATTERNS[p.theme]) dashes(path.map(([x, y]) => [c + pad + x * k, r + pad + y * k]), p.theme === "8" ? 0.17 : lite ? 0.15 : 0.125, 0.052, (a, b) => list.push([a, b]));
    list.forEach(([a, b], j) => push(a, b, i, j / list.length, 1));
  });
  const m = 0.42;
  dashes([[-m, -m], [COLS + m, -m], [COLS + m, ROWS + m], [-m, ROWS + m], [-m, -m]], 0.2, 0.11, (a, b) => push(a, b, -1, 0, 2));
  sew(TITLE.sig, 9.32, 7.02, 0.82, 3, 0.07);
  return { data: new Float32Array(out.flat()), count: out.length, title, nJa };
}
