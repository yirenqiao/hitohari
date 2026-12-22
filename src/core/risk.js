// Likelihood x impact on a 5 x 5 grid. When every promise behind a risk is kept, likelihood falls by up to two steps.
// Promises that came loose give that back. It is a deliberately simple rule: anyone in the meeting can check it by hand.
export const RELIEF = 2;
export function residual(risk, rows) {
  const mine = risk.by.map((id) => rows.find((r) => r.id === id)).filter(Boolean);
  const held = mine.filter((r) => r.state === "kept" || r.state === "soon").length;
  const share = mine.length ? held / mine.length : 0;
  const l = Math.max(1, risk.l - Math.round(RELIEF * share));
  return { ...risk, before: risk.l * risk.i, now: l, score: l * risk.i, held, of: mine.length, loose: mine.filter((r) => r.state === "loose" || r.state === "never").map((r) => r.id) };
}
export const band = (score) => (score >= 15 ? "high" : score >= 8 ? "mid" : "low");
