// An append-only list where every entry carries the hash of the one before it.
// Change one letter in the past and every later hash stops matching.
// The file itself never enters the ledger: only its name, size and SHA-256.
const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

export const sha256 = async (data) => hex(await crypto.subtle.digest("SHA-256", typeof data === "string" ? enc.encode(data) : data));

const FIELDS = ["n", "date", "promise", "name", "size", "sha256", "by", "note", "prev"];
export const canonical = (e) => JSON.stringify(FIELDS.map((k) => e[k] ?? null));
export const GENESIS = "0".repeat(64);

export async function append(ledger, entry) {
  const prev = ledger.length ? ledger[ledger.length - 1].hash : GENESIS;
  const e = { ...entry, n: ledger.length + 1, prev };
  e.hash = await sha256(canonical(e));
  return [...ledger, e];
}

export async function verify(ledger) {
  let prev = GENESIS;
  for (let i = 0; i < ledger.length; i++) {
    const e = ledger[i];
    if (e.n !== i + 1) return { ok: false, at: i + 1, why: "order" };
    if (e.prev !== prev) return { ok: false, at: i + 1, why: "link" };
    if ((await sha256(canonical(e))) !== e.hash) return { ok: false, at: i + 1, why: "content" };
    prev = e.hash;
  }
  return { ok: true, count: ledger.length, head: prev };
}
