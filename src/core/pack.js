import { toCSV } from "./csv.js";
import { CADENCE, OWNERS } from "../data/promises.js";
import { residual, band } from "./risk.js";

// Everything an auditor asks for first, in files that open anywhere.
const W = {
  en: { kept: "Kept", soon: "Due soon", loose: "Expired", never: "No evidence", out: "Not applicable", yes: "Yes", no: "No",
    soa: ["Control", "Standard", "What we promise", "Applicable", "Reason", "Owner", "Cadence", "Evidence", "Last evidence", "Next due", "State"],
    risks: ["ID", "Risk", "Likelihood", "Impact", "Score before", "Likelihood now", "Score now", "Level", "Promises", "Expired promises"], level: { high: "High", mid: "Medium", low: "Low" } },
  ja: { kept: "守れている", soon: "まもなく期限", loose: "期限切れ", never: "証跡なし", out: "適用外", yes: "適用", no: "適用外",
    soa: ["管理策", "規格", "約束", "適用", "理由", "担当", "周期", "証跡", "最新の証跡", "次の期限", "状態"],
    risks: ["ID", "リスク", "起こりやすさ", "影響", "対策前の点数", "いまの起こりやすさ", "いまの点数", "区分", "関係する約束", "期限切れの約束"], level: { high: "高", mid: "中", low: "低" } },
};
export const words = (lang) => W[lang];

export const reasonOf = (r, soa, lang) => soa[r.id]?.reason || (lang === "ja" ? "リスクへの対応と、認証の要求にもとづき採用" : "Chosen to treat identified risks and to meet certification requirements");

export function soaCSV(rows, soa, lang) {
  const t = W[lang];
  return toCSV(t.soa, rows.map((r) => [r.id, `ISO/IEC ${r.std === "27017" ? "27017:2026" : "27001:2022"}`, r[lang], r.state === "out" ? t.no : t.yes, reasonOf(r, soa, lang), OWNERS[r.owner][lang], CADENCE[r.cadence][lang], r.evidence[lang], r.last?.date ?? "", r.due ?? "", t[r.state]]));
}
export function riskCSV(risks, rows, lang) {
  const t = W[lang];
  return toCSV(t.risks, risks.map((k) => residual(k, rows)).map((k) => [k.id, k[lang], k.l, k.i, k.before, k.now, k.score, t.level[band(k.score)], k.by.join(" "), k.loose.join(" ")]));
}

// Travels inside the pack so that the auditor does not have to trust this website.
export const VERIFY = `// Run: node verify.mjs            checks that nobody changed the evidence list
//      node verify.mjs file.pdf   also checks one evidence file against it
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const sha = (d) => createHash("sha256").update(d).digest("hex");
const F = ["n","date","promise","name","size","sha256","by","note","prev"];
const list = JSON.parse(readFileSync(new URL("./evidence-ledger.json", import.meta.url), "utf8"));
let prev = "0".repeat(64), bad = 0;
list.forEach((e, i) => {
  if (e.n !== i + 1 || e.prev !== prev || sha(JSON.stringify(F.map((k) => e[k] ?? null))) !== e.hash) { console.log("CHANGED: entry", i + 1, e.name); bad++; }
  prev = e.hash;
});
console.log(bad ? bad + " entries do not match" : list.length + " entries, chain is intact. Head: " + prev);
if (process.argv[2]) {
  const h = sha(readFileSync(process.argv[2])), hit = list.filter((e) => e.sha256 === h);
  console.log(hit.length ? "File matches entry " + hit.map((e) => e.n).join(", ") : "File is not in the list, or it was changed");
}
process.exitCode = bad ? 1 : 0;
`;
