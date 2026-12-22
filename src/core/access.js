import { daysBetween, isDate } from "./days.js";

// Compares the HR list with an account export and says what a reviewer would say.
//   people  : email, name, status (active / left), left_on
//   accounts: service, email, role, mfa (yes / no), last_login, type (person / shared / system)
export const DORMANT = 90;
const low = (s) => (s || "").toLowerCase();
const yes = (s) => /^(y|yes|true|1|on|enabled|有効|はい)$/i.test(s || "");

export function reviewAccess(people, accounts, day) {
  const who = new Map(people.map((p) => [low(p.email), p]));
  const out = [];
  const add = (kind, level, a, extra = {}) => out.push({ kind, level, service: a.service, email: a.email, role: a.role, ...extra });
  for (const a of accounts) {
    const type = low(a.type) || "person", p = who.get(low(a.email)), admin = /admin|owner/i.test(a.role || "");
    if (type === "shared") { add("shared", 2, a); continue; }
    if (type === "system") continue;
    if (!p) { add("unknown", 3, a); continue; }
    if (low(p.status) === "left") { add("leaver", 3, a, { name: p.name, days: isDate(p.left_on) ? Math.max(0, daysBetween(p.left_on, day)) : null }); continue; }
    if (!yes(a.mfa)) add("nomfa", admin ? 3 : 2, a, { name: p.name });
    if (isDate(a.last_login) && daysBetween(a.last_login, day) > DORMANT) add("dormant", 1, a, { name: p.name, days: daysBetween(a.last_login, day) });
  }
  out.sort((x, y) => y.level - x.level || x.service.localeCompare(y.service));
  const real = accounts.filter((a) => (low(a.type) || "person") === "person");
  return {
    findings: out,
    accounts: accounts.length,
    people: people.length,
    mfa: real.length ? real.filter((a) => yes(a.mfa)).length / real.length : 1,
    admins: accounts.filter((a) => /admin|owner/i.test(a.role || "")).length,
  };
}
// Which promises one access review gives evidence for.
export const ACCESS_PROMISES = ["5.16", "5.18", "8.2", "8.5"];
