// Rehearsal: the auditor points at a few controls and says "show me".
export function draw(rows, n, random = Math.random) {
  const pool = rows.filter((r) => r.state !== "out"), out = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
  return out;
}
export const verdict = (r) => (r.state === "kept" || r.state === "soon" ? "ready" : r.last ? "stale" : "missing");
