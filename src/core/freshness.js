import { CADENCE } from "../data/promises.js";
import { addDays, daysBetween } from "./days.js";

// A promise is only as good as its last piece of evidence.
//   kept  : evidence is recent enough
//   soon  : still fine, but due within the notice period
//   loose : the evidence has expired
//   never : no evidence yet
//   out   : ruled out in the Statement of Applicability
export const NOTICE = { M: 7, Q: 14, H: 21, Y: 30 };

export function lastEvidence(ledger, id) {
  let best = null;
  for (const e of ledger) if (e.promise === id && (!best || e.date >= best.date)) best = e;
  return best;
}

export function stateOf(promise, ledger, day, soa = {}) {
  if (soa[promise.id]?.applicable === false) return { state: "out", due: null, left: null, last: null };
  const last = lastEvidence(ledger, promise.id);
  if (!last) return { state: "never", due: day, left: 0, last: null };
  const due = addDays(last.date, CADENCE[promise.cadence].days);
  const left = daysBetween(day, due);
  return { state: left < 0 ? "loose" : left <= NOTICE[promise.cadence] ? "soon" : "kept", due, left, last };
}

export const survey = (promises, ledger, day, soa) => promises.map((p) => ({ ...p, ...stateOf(p, ledger, day, soa) }));

export function tally(rows) {
  const n = { kept: 0, soon: 0, loose: 0, never: 0, out: 0 };
  for (const r of rows) n[r.state]++;
  return n;
}

// If nobody asked for evidence from day 0, which promises would have come loose by `day`?
export const looseAfter = (promises, day) => promises.filter((p) => day > CADENCE[p.cadence].days);
