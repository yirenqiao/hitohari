import { PATTERNS } from "./sewing.js";
// The same four patterns as the big cloth, as an SVG path for the small one.
const f = (n) => +(n * 0.84 + 0.08).toFixed(3);
const cache = {};
export const cellPath = (theme) => (cache[theme] ??= PATTERNS[theme].map((p) => "M" + p.map(([x, y]) => `${f(x)} ${f(y)}`).join(" ")).join(""));
