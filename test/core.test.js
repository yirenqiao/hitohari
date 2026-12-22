import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PROMISES, ANNEX_A, OWNERS, CADENCE, byId } from "../src/data/promises.js";
import { RISKS } from "../src/data/risks.js";
import { OLD, NEW, BRAND_NEW } from "../src/data/cloud27017.js";
import { addDays, addYears, daysBetween, isDate } from "../src/core/days.js";
import { stateOf, survey, tally, looseAfter, NOTICE } from "../src/core/freshness.js";
import { append, verify, sha256 } from "../src/core/ledger.js";
import { parseCSV, toCSV } from "../src/core/csv.js";
import { reviewAccess } from "../src/core/access.js";
import { residual, band } from "../src/core/risk.js";
import { todo, message } from "../src/core/remind.js";
import { zip, crc32 } from "../src/core/zip.js";
import { calendar } from "../src/core/ics.js";
import { soaCSV, riskCSV, VERIFY } from "../src/core/pack.js";
import { sampleLedger, PEOPLE_CSV, ACCOUNTS_CSV, fill } from "../src/core/sample.js";
import { draw, verdict } from "../src/core/audit.js";
import { move, deadline, timeLeft } from "../src/core/cloud.js";

const DAY = "2026-12-23";

test("Annex A has 93 controls: 37, 8, 14 and 34", () => {
  assert.equal(ANNEX_A.length, 93);
  const n = (t) => ANNEX_A.filter((p) => p.theme === t).length;
  assert.deepEqual([n("5"), n("6"), n("7"), n("8")], [37, 8, 14, 34]);
  for (const [t, max] of [["5", 37], ["6", 8], ["7", 14], ["8", 34]])
    for (let i = 1; i <= max; i++) assert.ok(byId.get(`${t}.${i}`)?.std === "27001", `${t}.${i}`);
});

test("every promise is complete in both languages", () => {
  assert.equal(new Set(PROMISES.map((p) => p.id)).size, PROMISES.length);
  for (const p of PROMISES) {
    assert.ok(OWNERS[p.owner] && CADENCE[p.cadence], p.id);
    for (const s of [p.en, p.ja, p.evidence.en, p.evidence.ja]) assert.ok(s && s.length > 2, p.id);
    assert.ok(/[ぁ-んァ-ン一-龯]/.test(p.ja) && !/[ぁ-ん]/.test(p.en), p.id);
  }
});

test("risks and the 27017 table only point at controls that exist", () => {
  for (const r of RISKS) for (const id of r.by) assert.ok(byId.has(id), id);
  for (const o of OLD) for (const id of o.to) assert.ok(byId.has(id), id);
  assert.equal(OLD.length, 7);
  assert.equal(NEW.length, 4);
});

test("dates survive leap years and month ends", () => {
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
  assert.equal(addYears("2026-10-31", 3), "2029-10-31");
  assert.equal(daysBetween("2026-12-23", "2027-01-02"), 10);
  assert.equal(isDate("2026-02-30"), false);
});

test("a promise is kept, due soon, loose, never kept or ruled out", () => {
  const p = byId.get("5.16"), at = (age) => [{ promise: "5.16", date: addDays(DAY, -age) }];
  assert.equal(stateOf(p, at(3), DAY).state, "kept");
  assert.equal(stateOf(p, at(31 - NOTICE.M), DAY).state, "soon");
  assert.equal(stateOf(p, at(31), DAY).state, "soon");
  assert.equal(stateOf(p, at(32), DAY).state, "loose");
  assert.equal(stateOf(p, [], DAY).state, "never");
  assert.equal(stateOf(p, [], DAY, { "5.16": { applicable: false } }).state, "out");
  assert.equal(stateOf(p, [...at(3), ...at(90)], DAY).state, "kept", "the newest evidence wins, whatever the order");
});

test("without anyone asking, promises come loose in the order of their cadence", () => {
  const n = (d) => looseAfter(ANNEX_A, d).length, of = (c) => ANNEX_A.filter((p) => p.cadence === c).length;
  assert.equal(n(31), 0);
  assert.equal(n(32), of("M"));
  assert.equal(n(93), of("M") + of("Q"));
  assert.equal(n(366), 93);
});

test("the ledger notices a changed, removed or reordered entry", async () => {
  let L = [];
  for (let i = 0; i < 5; i++) L = await append(L, { date: DAY, promise: "8.1", name: `f${i}`, size: i, sha256: await sha256("x" + i), by: "Mika", note: "" });
  assert.equal((await verify(L)).ok, true);
  const changed = structuredClone(L); changed[2].date = "2026-12-01";
  assert.deepEqual(await verify(changed), { ok: false, at: 3, why: "content" });
  assert.equal((await verify(L.filter((_, i) => i !== 1))).ok, false);
  assert.equal((await verify([L[1], L[0], ...L.slice(2)])).ok, false);
  const rehashed = structuredClone(L); rehashed[2].name = "forged"; rehashed[2].hash = (await append(L.slice(0, 2), rehashed[2]))[2].hash;
  assert.deepEqual(await verify(rehashed), { ok: false, at: 4, why: "link" }, "fixing one hash breaks the next link");
});

test("SHA-256 matches the published test vector", async () => {
  assert.equal(await sha256("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});

test("CSV reads quotes, line breaks and a BOM, and never writes a live formula", () => {
  assert.deepEqual(parseCSV('\uFEFFName,Note\r\n"Sato, A","says ""hi""\nthere"\r\n'), [{ name: "Sato, A", note: 'says "hi"\nthere' }]);
  const out = toCSV(["a"], [["=1+1"], ["-5"], ["+81"], ["@x"]]);
  assert.ok(out.includes("'=1+1") && out.includes("\n-5") && out.includes("'+81") && out.includes("'@x"));
});

test("the access review finds what a reviewer must find", () => {
  const r = reviewAccess(parseCSV(fill(PEOPLE_CSV, DAY)), parseCSV(fill(ACCOUNTS_CSV, DAY)), DAY);
  const k = (kind) => r.findings.filter((f) => f.kind === kind);
  assert.equal(k("leaver").length, 3);
  assert.equal(k("unknown").length, 1);
  assert.equal(k("nomfa").length, 2);
  assert.equal(k("shared").length, 1);
  assert.equal(k("dormant").length, 1);
  assert.equal(r.findings[0].level, 3, "the worst comes first");
  assert.ok(!r.findings.some((f) => f.email === "build@example.com"), "system accounts are not people");
  assert.equal(k("nomfa").find((f) => /admin/.test(f.role)).level, 3, "an administrator without MFA is serious");
});

test("risk goes down when promises are kept and back up when they come loose", () => {
  const risk = { id: "X", l: 4, i: 4, by: ["5.11", "5.16"] };
  const rows = (a, b) => [{ id: "5.11", state: a }, { id: "5.16", state: b }];
  assert.equal(residual(risk, rows("kept", "soon")).score, 8);
  assert.equal(residual(risk, rows("kept", "loose")).score, 12);
  assert.equal(residual(risk, rows("never", "loose")).score, 16);
  assert.deepEqual([band(16), band(12), band(4)], ["high", "mid", "low"]);
});

test("each owner gets one message, latest first, with no blank left in it", async () => {
  const rows = survey(PROMISES, await sampleLedger(DAY), DAY, {}), groups = todo(rows);
  assert.equal(new Set(groups.map((g) => g.owner)).size, groups.length);
  for (const g of groups) for (const lang of ["en", "ja"]) {
    const m = message(g, lang, { audit: "2027-02-16", from: "ISMS" });
    assert.ok(!/undefined|null|NaN/.test(m), m);
    assert.ok(m.includes(OWNERS[g.owner].who));
  }
});

test("the sample is a believable day: most promises kept, some due, a few expired", async () => {
  for (const day of [DAY, "2027-02-28", "2028-02-29"]) {
    const L = await sampleLedger(day), t = tally(survey(PROMISES, L, day, {}));
    assert.equal((await verify(L)).ok, true);
    assert.equal(t.never, 2);
    assert.equal(t.loose, 8);
    assert.ok(t.soon >= 11 && t.kept > 60, JSON.stringify(t));
  }
});

test("exports hold every control and risk", async () => {
  const rows = survey(PROMISES, await sampleLedger(DAY), DAY, { "7.6": { applicable: false, reason: "No secure area" } });
  for (const lang of ["en", "ja"]) {
    assert.equal(parseCSV(soaCSV(rows, { "7.6": { applicable: false, reason: "No secure area" } }, lang)).length, 97);
    assert.equal(parseCSV(riskCSV(RISKS, rows, lang)).length, RISKS.length);
  }
});

test("the audit pack opens with a normal unzip tool and its own checker finds tampering", async () => {
  const L = await sampleLedger(DAY), dir = mkdtempSync(join(tmpdir(), "pack-"));
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
  writeFileSync(join(dir, "p.zip"), zip({ "evidence-ledger.json": JSON.stringify(L), "verify.mjs": VERIFY, "日本語.txt": "約束" }, DAY));
  execFileSync("python3", ["-c", "import sys,zipfile; z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None; assert '日本語.txt' in z.namelist(); z.extractall(sys.argv[2])", join(dir, "p.zip"), dir]);
  assert.equal(spawnSync("node", [join(dir, "verify.mjs")]).status, 0);
  L[4].date = "2020-01-01"; writeFileSync(join(dir, "evidence-ledger.json"), JSON.stringify(L));
  assert.equal(spawnSync("node", [join(dir, "verify.mjs")]).status, 1);
});

test("calendar lines are folded to the length the format allows", () => {
  const c = calendar([{ id: "5.16", date: DAY, title: "人事名簿と照合したアカウント一覧, 長い題名。".repeat(4), text: "a;b" }], DAY);
  for (const l of c.split("\r\n")) assert.ok(new TextEncoder().encode(l).length <= 75);
  assert.ok(c.includes("DTEND;VALUE=DATE:20261224") && c.includes("a\\;b"));
});

test("a rehearsal never draws the same control twice", async () => {
  const rows = survey(PROMISES, await sampleLedger(DAY), DAY, {});
  const d = draw(rows, 97);
  assert.equal(new Set(d.map((r) => r.id)).size, 97);
  assert.deepEqual(new Set(d.map(verdict)), new Set(["ready", "stale", "missing"]));
});

test("27017: old evidence finds its new place, and what is still open is really new", () => {
  const { to, open } = move(OLD.map((o) => o.id));
  assert.deepEqual(open, BRAND_NEW);
  assert.deepEqual(to.get("8.20"), ["CLD.12.4.5", "CLD.13.1.4"]);
  assert.equal(deadline(), "2029-10-30");
  assert.ok(timeLeft(DAY) > 1000 && timeLeft("2031-01-01") === 0);
});
