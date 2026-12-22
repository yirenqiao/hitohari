import { PROMISES } from "./data/promises.js";
import { survey } from "./core/freshness.js";
import { append, verify, sha256 } from "./core/ledger.js";
import { sampleLedger } from "./core/sample.js";
import { addDays, today, isDate } from "./core/days.js";

// The whole state of the desk. It is saved in this browser only after the reader changes something.
const KEY = "hitohari.desk.1";
const subs = new Set();
export const store = { day: today(), ledger: [], soa: {}, steps: {}, old: [], audit: null, rows: [], fresh: [] };
export const onChange = (f) => subs.add(f);
const pack = () => ({ kind: "hitohari", v: 1, ledger: store.ledger, soa: store.soa, steps: store.steps, old: store.old, audit: store.audit });

export function refresh(persist = true, fresh = []) {
  store.fresh = fresh; store.rows = survey(PROMISES, store.ledger, store.day, store.soa);
  if (persist) try { localStorage.setItem(KEY, JSON.stringify(pack())); } catch { /* private mode: the desk still works */ }
  for (const f of subs) f(fresh);
}
export const row = (id) => store.rows.find((r) => r.id === id);

function take(d) {
  if (d?.kind !== "hitohari" || !Array.isArray(d.ledger)) throw new Error("not a desk");
  Object.assign(store, { ledger: d.ledger, soa: d.soa || {}, steps: d.steps || {}, old: d.old || [], audit: isDate(d.audit || "") ? d.audit : null });
}
export async function start() {
  try { take(JSON.parse(localStorage.getItem(KEY))); } catch { await reset(false); return; }
  refresh(false);
}
export async function reset(clear = true) {
  if (clear) try { localStorage.removeItem(KEY); } catch { /* nothing to clear */ }
  Object.assign(store, { ledger: await sampleLedger(store.day), soa: {}, steps: {}, old: [], audit: addDays(store.day, 55) });
  refresh(false);
}
export const exportDesk = () => JSON.stringify(pack(), null, 1);
export async function importDesk(text) { take(JSON.parse(text)); const v = await verify(store.ledger); refresh(); return v; }

// File one piece of evidence for one or more promises.
export async function file(ids, { name, bytes, by, note = "" }) {
  const data = typeof bytes === "string" ? new TextEncoder().encode(bytes) : bytes, hash = await sha256(data), from = store.ledger.length + 1;
  for (const id of ids) store.ledger = await append(store.ledger, { date: store.day, promise: id, name, size: data.byteLength, sha256: hash, by, note });
  refresh(true, ids); return [from, store.ledger.length];
}
