import { PROMISES, CADENCE, OWNERS } from "../data/promises.js";
import { addDays } from "./days.js";
import { append, sha256 } from "./ledger.js";

// A fictional company, rebuilt around today's date so that the desk always looks like a normal working day.
export const COMPANY = { en: "Example Cloud Inc.", ja: "株式会社サンプルクラウド" };

const LATE = { "5.16": 4, "5.18": 4, "8.5": 2, "8.2": 9, "5.22": 12, "8.13": 6, "6.5": 3, "7.7": 5, "5.39": null, "8.36": null };
const SOON = { "8.1": 2, "7.2": 3, "6.3": 6, "5.9": 9, "8.8": 1, "8.24": 11, "5.35": 24, "5.27": 8, "8.29": 12, "5.7": 5, "6.8": 4 };
export const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const rand = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

export async function sampleLedger(day) {
  const r = rand(93), plan = [];
  for (const p of PROMISES) {
    const c = CADENCE[p.cadence].days;
    if (LATE[p.id] === null) continue;
    const age = p.id in LATE ? c + LATE[p.id] : p.id in SOON ? c - SOON[p.id] : Math.floor(c * (0.08 + r() * 0.55));
    plan.push([p, addDays(day, -age)]);
    if (p.cadence === "M") plan.push([p, addDays(day, -age - 30)]);
  }
  plan.sort((a, b) => (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0));
  let L = [];
  for (const [p, date] of plan) {
    const name = `${slug(p.evidence.en)}_${date}.${p.cadence === "M" ? "csv" : "pdf"}`;
    L = await append(L, { date, promise: p.id, name, size: 4000 + Math.floor(r() * 90000), sha256: await sha256("sample:" + name), by: OWNERS[p.owner].who, note: "sample" });
  }
  return L;
}

export const PEOPLE_CSV = `email,name,status,left_on
haruka@example.com,Haruka,active,
tomas@example.com,Tomas,active,
mika@example.com,Mika,active,
yuto@example.com,Yuto,active,
ayaka@example.com,Ayaka,active,
daniel@example.com,Daniel,active,
priya@example.com,Priya,active,
ren@example.com,Ren,active,
sora@example.com,Sora,active,
emil@example.com,Emil,left,{-26}
nao@example.com,Nao,left,{-9}
`;
export const ACCOUNTS_CSV = `service,email,role,mfa,last_login,type
Mail,haruka@example.com,member,yes,{-1},person
Mail,tomas@example.com,admin,yes,{0},person
Mail,mika@example.com,admin,yes,{0},person
Mail,yuto@example.com,member,yes,{-2},person
Mail,ayaka@example.com,member,yes,{-1},person
Mail,daniel@example.com,member,yes,{-1},person
Mail,priya@example.com,member,yes,{0},person
Mail,ren@example.com,member,no,{-3},person
Mail,sora@example.com,member,yes,{-1},person
Code hosting,daniel@example.com,admin,yes,{0},person
Code hosting,priya@example.com,admin,no,{-1},person
Code hosting,emil@example.com,member,yes,{-29},person
Code hosting,build@example.com,member,no,{0},system
Cloud console,daniel@example.com,owner,yes,{-1},person
Cloud console,emil@example.com,admin,yes,{-12},person
Cloud console,ops-team@example.com,admin,no,{-4},shared
CRM,ayaka@example.com,member,yes,{-130},person
CRM,sora@example.com,member,yes,{-2},person
CRM,k.trial@example.net,member,no,{-61},person
CRM,nao@example.com,member,yes,{-10},person
`;
export const fill = (csv, day) => csv.replace(/\{(-?\d+)\}/g, (_, n) => addDays(day, +n));
