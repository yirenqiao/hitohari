import { $, h, s, save, toast, dropzone } from "./ui.js";
import { t, getLang } from "./i18n.js";
import { store, row, file, refresh } from "./store.js";
import { PROMISES, ANNEX_A, OWNERS, CADENCE, THEMES, byId } from "./data/promises.js";
import { RISKS } from "./data/risks.js";
import { OLD, NEW, BRAND_NEW, STEPS, SOURCES } from "./data/cloud27017.js";
import { tally, stateOf } from "./core/freshness.js";
import { todo, message } from "./core/remind.js";
import { verify, sha256 } from "./core/ledger.js";
import { parseCSV, toCSV } from "./core/csv.js";
import { reviewAccess, ACCESS_PROMISES } from "./core/access.js";
import { residual, band } from "./core/risk.js";
import { soaCSV, riskCSV, reasonOf, words, VERIFY } from "./core/pack.js";
import { zip } from "./core/zip.js";
import { calendar } from "./core/ics.js";
import { COMPANY, PEOPLE_CSV, ACCOUNTS_CSV, fill, slug } from "./core/sample.js";
import { draw, verdict } from "./core/audit.js";
import { move, elapsed, timeLeft } from "./core/cloud.js";
import { cellPath } from "./stage/pattern-svg.js";

const TABS = ["today", "promises", "access", "risks", "cloud", "ledger", "audit"];
const L = () => getLang(), LOCALE = () => (L() === "ja" ? "ja-JP" : "en-GB");
const nice = (iso, o = { year: "numeric", month: "short", day: "numeric" }) => new Intl.DateTimeFormat(LOCALE(), { ...o, timeZone: "UTC" }).format(new Date(iso + "T00:00:00Z"));
export const niceDay = nice;
const list = (a) => new Intl.ListFormat(LOCALE(), { type: "conjunction" }).format(a);
const ui = { tab: "today", who: null, msgLang: null, open: null, filing: null, theme: "all", state: "all", find: "", people: null, accounts: null, review: null, said: null, cheat: null, more: 12, drawn: null, risk: null, ask: false };
let goTo = () => {};
export const onGo = (f) => (goTo = f);

const due = (r) => (r.state === "never" ? t("due.never") : r.left < -1 ? t("due.late", { n: -r.left }) : r.left === -1 ? t("due.late1") : r.left === 0 ? t("due.today") : r.left === 1 ? t("due.in1") : t("due.in", { n: r.left }));
const badge = (st) => h("span", { class: "state" + (st === "loose" || st === "never" ? " bad" : st === "soon" ? " warn" : st === "out" ? " mut" : "") }, h("i", { class: "th " + st }), t("st." + st));
export function legend(el, only27001) {
  const n = tally(only27001 ? store.rows.filter((r) => r.std === "27001") : store.rows);
  el.replaceChildren(...["kept", "soon", "loose", "never", "out"].filter((k) => n[k]).map((k) => h("li", {}, h("i", { class: "th " + k }), t("st." + k) + " ", h("b", {}, n[k]))));
}

// ---------- the small cloth ----------
function mini() {
  const cells = store.rows.map((r) => {
    const i = r.std === "27001" ? ANNEX_A.findIndex((p) => p.id === r.id) : 96 + NEW.indexOf(r.id), x = i % 12, y = Math.floor(i / 12) + (i >= 96 ? 0.35 : 0), fresh = store.fresh.includes(r.id);
    const go = () => openPromise(r.id);
    return s("g", { class: r.state + (fresh ? " fresh" : ""), transform: `translate(${x} ${y})`, role: "button", tabindex: -1, "aria-label": `${r.id} ${r[L()]} ${t("st." + r.state)}`, onclick: go },
      s("rect", { class: "bg", width: 1, height: 1 }), r.last?.date === store.day && r.last.note !== "sample" ? s("rect", { class: "patch", x: 0.02, y: 0.02, width: 0.96, height: 0.96 }) : "", s("path", { d: cellPath(r.theme) }), r.state === "loose" || r.state === "never" ? s("path", { class: "hole", d: "M.3.36 .42.27 .5.33 .63.25 .7.4 .8.5 .69.62 .66.75 .5.7 .37.76 .31.62 .2.53Z", }) : "", s("title", {}, `${r.id}  ${r[L()]}`));
  });
  $("#mini").replaceChildren(s("svg", { viewBox: "0 0 12 9.4", role: "group", "aria-label": t("t.promises") }, cells));
}

// ---------- filing evidence ----------
function filing(id, who) {
  const done = async (name, bytes) => { const [n] = await file([id], { name, bytes, by: who || OWNERS[byId.get(id).owner].who }); ui.filing = null; toast(t("ev.ok", { n, id })); render(); };
  return h("div", { class: "filebox" }, dropzone(t("ev.drop"), async (f) => done(f.name, await f.arrayBuffer())),
    h("p", {}, t("ev.keep")), h("button", { type: "button", class: "lnk", onclick: () => done(`${slug(byId.get(id).evidence.en)}_${store.day}.csv`, `sample evidence for ${id}, ${store.day}`) }, t("ev.sample")));
}
const fileButton = (id) => h("button", { type: "button", class: "btn pale", "aria-expanded": String(ui.filing === id), onclick: () => { ui.filing = ui.filing === id ? null : id; render(); } }, t("ev.add"));

// ---------- tabs ----------
const panels = {
  today() {
    const groups = todo(store.rows), n = tally(store.rows);
    if (!groups.length) { const next = store.rows.filter((r) => r.due && r.state !== "out").map((r) => r.due).sort()[0]; return [h("h3", {}, t("td.h0")), h("p", { class: "lead" }, t("td.done", { d: nice(next) }))]; }
    const g = groups.find((x) => x.owner === ui.who) || groups[0], w = OWNERS[g.owner].who, ml = ui.msgLang || L(), text = message(g, ml, { audit: store.audit });
    const copy = h("button", { type: "button", class: "btn", onclick: async () => { try { await navigator.clipboard.writeText(text); } catch { const r = document.createRange(); r.selectNodeContents(pre); const q = getSelection(); q.removeAllRanges(); q.addRange(r); document.execCommand("copy"); } copy.textContent = t("td.copied"); setTimeout(() => (copy.textContent = t("td.copy")), 1800); } }, t("td.copy"));
    const pre = h("pre", { lang: ml }, text);
    return [h("h3", {}, t("td.h1", { n: groups.length })), h("p", { class: "lead" }, t("td.p", { a: n.loose + n.never, b: n.soon })),
      h("div", { class: "two" },
        h("ul", { class: "who" }, groups.map((x) => h("li", {}, h("button", { type: "button", "aria-pressed": String(x === g), onclick: () => { ui.who = x.owner; ui.filing = null; render(); } }, h("b", {}, OWNERS[x.owner].who), h("em", { class: x.late ? "bad" : "warn" }, x.late ? t("td.late", { n: x.late }) : ""), h("span", {}, OWNERS[x.owner][L()]), h("em", { class: "warn" }, x.items.length - x.late ? t("td.soon", { n: x.items.length - x.late }) : ""))))),
        h("div", {},
          h("div", { class: "letter" }, h("header", {}, h("h4", {}, t("td.msg", { w })), h("span", { class: "seg", role: "group", "aria-label": t("td.in") }, ["en", "ja"].map((l) => h("button", { type: "button", lang: l, "aria-pressed": String(ml === l), onclick: () => { ui.msgLang = l; render(); } }, l === "en" ? "English" : "日本語")))), pre, copy),
          h("ul", { class: "need", "aria-label": t("td.need", { w }) }, g.items.map((r) => h("li", {}, h("div", { class: "row" }, h("div", {}, h("h4", {}, h("small", {}, r.id), r.evidence[L()]), h("span", { class: r.state === "soon" ? "warn" : "bad" }, due(r))), fileButton(r.id)), ui.filing === r.id ? filing(r.id, w) : null)))))];
  },

  promises() {
    const q = ui.find.trim().toLowerCase(), rows = store.rows.filter((r) => (ui.theme === "all" || (ui.theme === "c" ? r.std === "27017" : r.theme === ui.theme && r.std === "27001")) && (ui.state === "all" || r.state === ui.state) && (!q || [r.id, r.en, r.ja, r.evidence.en, r.evidence.ja, OWNERS[r.owner].en, OWNERS[r.owner].ja, OWNERS[r.owner].who].some((x) => x.toLowerCase().includes(q))));
    const chip = (k, v, label) => h("button", { type: "button", "aria-pressed": String(ui[k] === v), onclick: () => { ui[k] = v; render(); } }, label);
    const out = h("ul", { class: "plist" }, rows.map(promiseRow));
    const search = h("input", { type: "search", value: ui.find, placeholder: t("pr.find"), "aria-label": t("pr.find"), oninput: () => { ui.find = search.value; const at = search.selectionStart; render(); const e = $("#panel input[type=search]"); e.focus(); e.setSelectionRange(at, at); } });
    return [h("h3", {}, t("pr.h", { n: PROMISES.length })), h("p", { class: "lead" }, t("pr.p")),
      h("div", { class: "bar2" }, search, h("button", { type: "button", class: "lnk", onclick: () => save("statement-of-applicability.csv", soaCSV(store.rows, store.soa, L()), "text/csv") }, t("pr.csv")), h("button", { type: "button", class: "lnk", onclick: printSoA }, t("pr.print"))),
      h("div", { class: "bar2" }, h("div", { class: "chips" }, chip("theme", "all", t("pr.all")), Object.entries(THEMES).map(([k, v]) => chip("theme", k, `${v[L()]} ${v.n}`)), chip("theme", "c", `${t("m.27017")} 4`)), h("div", { class: "chips" }, chip("state", "all", t("pr.all")), ["loose", "never", "soon", "kept", "out"].filter((k) => store.rows.some((r) => r.state === k)).map((k) => chip("state", k, t("st." + k))))),
      rows.length ? out : h("p", {}, t("pr.none"))];
  },

  access() {
    const got = (k) => async (f) => { const d = parseCSV(await f.text()); if (!d.length || !("email" in d[0])) { ui.said = ["no", t("ac.bad")]; } else { ui[k] = { name: f.name, rows: d }; ui.said = null; ui.review = null; } render(); };
    const zone = (k, label, cols) => dropzone(label, got(k), { accept: ".csv,text/csv", name: label, body: [h("b", {}, label), h("small", {}, ui[k] ? `${ui[k].name}, ${t("ac.rows", { n: ui[k].rows.length })}` : t("ac.cols", { c: cols }))] });
    const out = [h("h3", {}, t("ac.h")), h("p", { class: "lead" }, t("ac.p")), h("div", { class: "drops" }, zone("people", t("ac.people"), "email, name, status, left_on"), zone("accounts", t("ac.accounts"), "service, email, role, mfa, last_login, type")),
      h("button", { type: "button", class: ui.review || (ui.people && ui.accounts) ? "lnk" : "btn pale", onclick: () => { ui.people = { name: "people.csv", rows: parseCSV(fill(PEOPLE_CSV, store.day)) }; ui.accounts = { name: "accounts.csv", rows: parseCSV(fill(ACCOUNTS_CSV, store.day)) }; ui.review = null; ui.said = null; render(); } }, t("ac.use"))];
    if (ui.said) out.push(h("p", { class: "said no" }, ui.said[1]));
    if (!ui.people || !ui.accounts) { out.push(h("p", { class: "mut" }, t("ac.empty"))); return out; }
    if (!ui.review) { ui.review = reviewAccess(ui.people.rows, ui.accounts.rows, store.day); ui.review.findings.forEach((f) => (f.do = { leaver: "remove", unknown: "remove", nomfa: "fix", shared: "split", dormant: "ask" }[f.kind])); ui.review.filed = false; }
    const v = ui.review, say = (f) => (f.kind === "leaver" && f.days !== null ? t("ac.leaverd", { who: f.name, n: f.days }) : t("ac." + f.kind, { who: f.name, n: f.days }));
    const opts = { leaver: ["remove", "ask", "keep"], unknown: ["remove", "ask", "keep"], nomfa: ["fix", "ask", "keep"], shared: ["split", "remove", "keep"], dormant: ["ask", "remove", "keep"] };
    out.push(h("p", { class: "said" }, t("ac.sum", { f: v.findings.length, m: Math.round(v.mfa * 100), a: v.admins })),
      h("ul", { class: "finds" }, v.findings.map((f) => h("li", {}, h("i", { class: "lv l" + f.level }), h("div", {}, h("h4", {}, say(f)), h("span", {}, [f.service, f.email, f.role].join(", "))), h("select", { "aria-label": t("ac.do"), disabled: v.filed, onchange: (e) => (f.do = e.target.value) }, opts[f.kind].map((o) => h("option", { value: o, selected: f.do === o }, t("do." + o))))))),
      v.filed ? h("p", { class: "said yes" }, t("ac.filed")) : h("button", { type: "button", class: "btn", onclick: async () => {
        const csv = toCSV(["date", "service", "account", "role", "finding", "decision"], v.findings.map((f) => [store.day, f.service, f.email, f.role, say(f), t("do." + f.do)])), name = `access-review_${store.day}.csv`;
        save(name, csv, "text/csv"); const [a, b] = await file(ACCESS_PROMISES, { name, bytes: csv, by: OWNERS.it.who, note: `${v.accounts} accounts, ${v.findings.length} findings` }); v.filed = true; toast(t("ev.oks", { a, b, n: ACCESS_PROMISES.length })); render();
      } }, t("ac.file")));
    return out;
  },

  risks() {
    const R = RISKS.map((k) => residual(k, store.rows)).sort((a, b) => b.score - a.score || b.before - a.before), C = { high: "#c8303c", mid: "#dba530", low: "#8fbccb" };
    const cells = []; for (let i = 1; i <= 5; i++) for (let l = 1; l <= 5; l++) cells.push(s("rect", { x: i - 1 + 0.03, y: 5 - l + 0.03, width: 0.94, height: 0.94, rx: 0.03, fill: C[band(l * i)], opacity: 0.28 }));
    const at = (k) => R.filter((o) => o.now === k.now && o.i === k.i), dots = R.map((k) => { const g = at(k), n = g.indexOf(k), [dx, dy] = g.length === 1 ? [0, 0] : g.length === 2 ? [[-0.23, 0], [0.23, 0]][n] : [[-0.23, -0.23], [0.23, -0.23], [-0.23, 0.23], [0.23, 0.23]][n % 4], x = k.i - 0.5 + dx, y = 5 - k.now + 0.5 + dy; return s("g", { class: "dot", onclick: () => { ui.risk = ui.risk === k.id ? null : k.id; render(); } }, s("circle", { cx: x, cy: y, r: ui.risk === k.id ? 0.25 : 0.2, fill: "#152c56" }), s("text", { x, y: y + 0.075 }, k.id.slice(1))); });
    return [h("h3", {}, t("rk.h")), h("p", { class: "lead" }, t("rk.p")), h("div", { class: "riskgrid" },
      h("div", { class: "heat" }, h("span", { class: "ax y" }, t("rk.l")), s("svg", { viewBox: "0 0 5 5", role: "img", "aria-label": t("rk.h") }, cells, dots), h("span", { class: "ax x" }, t("rk.i"))),
      h("div", {}, h("ul", { class: "risks" }, R.map((k) => h("li", { class: ui.risk === k.id ? "on" : "" }, h("b", {}, k.id), h("div", {}, h("h4", {}, k[L()]), h("p", {}, t("rk.held", { a: k.held, b: k.of }) + (L() === "ja" ? "。" : ". ") + t("rk.score", { a: k.before, b: k.score }) + (L() === "ja" ? "。" : ".")), k.loose.length ? h("p", { class: "ids" }, t("rk.gap"), k.loose.map((id) => h("button", { type: "button", class: "lnk", "aria-label": `${id} ${byId.get(id)[L()]}`, onclick: () => openPromise(id) }, id))) : null), h("span", { class: "lv " + { high: "bad", mid: "warn", low: "mut" }[band(k.score)] }, t("rk." + band(k.score)))))),
        h("p", { class: "acts" }, h("button", { type: "button", class: "lnk", onclick: () => save("risk-register.csv", riskCSV(RISKS, store.rows, L()), "text/csv") }, t("rk.csv")))))];
  },

  cloud() {
    const m = move(store.old), ids = [...new Set(OLD.flatMap((o) => o.to).concat(NEW))].sort((a, b) => a.split(".").reduce((x, y) => x * 100 + +y, 0) - b.split(".").reduce((x, y) => x * 100 + +y, 0));
    const left = h("ul", {}, OLD.map((o) => h("li", { "data-old": o.id, class: store.old.includes(o.id) ? "on" : "" }, h("label", {}, h("input", { type: "checkbox", checked: store.old.includes(o.id), onchange: (e) => { store.old = e.target.checked ? [...store.old, o.id] : store.old.filter((x) => x !== o.id); refresh(); render(); } }), h("span", {}, h("b", {}, o.id), o[L()])))));
    const right = h("ul", {}, ids.map((id) => { const p = byId.get(id), c = NEW.includes(id); return h("li", { "data-new": id, class: m.to.has(id) ? "on" : c ? "open" : "" }, h("div", {}, h("span", {}, h("b", {}, id, c ? h("em", { class: BRAND_NEW.includes(id) ? "n" : "" }, "  " + (BRAND_NEW.includes(id) ? t("cl.isnew") : t("cl.only"))) : null), p.evidence[L()]))); }));
    const svg = s("svg", {}), map = h("div", { class: "map" }, left, right, svg);
    const wires = () => { const b = map.getBoundingClientRect(); if (!b.width) return; svg.replaceChildren(...OLD.flatMap((o) => o.to.map((id) => { const a = map.querySelector(`[data-old="${o.id}"]`).getBoundingClientRect(), c = map.querySelector(`[data-new="${id}"]`).getBoundingClientRect(), x1 = a.right - b.left, y1 = a.top + a.height / 2 - b.top, x2 = c.left - b.left, y2 = c.top + c.height / 2 - b.top, k = (x2 - x1) * 0.5; return s("path", { class: store.old.includes(o.id) ? "on" : "", d: `M${x1} ${y1}C${x1 + k} ${y1} ${x2 - k} ${y2} ${x2} ${y2}` }); }))); };
    requestAnimationFrame(wires); ui.wires = wires;
    const months = Math.round(timeLeft(store.day) / 30.44), open = m.open;
    return [h("h3", {}, t("cl.h")), h("p", { class: "lead" }, t("cl.p")),
      h("div", { class: "time" }, h("div", {}, h("i", { style: "" })), h("p", {}, h("span", {}, nice("2026-10-31")), h("b", {}, t("cl.left", { n: months })), h("span", {}, nice("2029-10-31", { year: "numeric", month: "short" })))),
      h("div", { class: "map" }, h("h4", {}, t("cl.old")), h("span"), h("h4", {}, t("cl.new"))), h("p", { class: "small" }, t("cl.tip")), map,
      h("p", { class: "said" + (store.old.length ? "" : " mut") }, open.length ? t(store.old.length === OLD.length ? "cl.open" : "cl.open2", { x: list(open) }) : ""),
      h("h4", {}, t("cl.steps")), h("ol", { class: "steps8" }, STEPS.map((x) => h("li", { class: store.steps[x.id] ? "done" : "" }, h("label", {}, h("input", { type: "checkbox", checked: !!store.steps[x.id], onchange: (e) => { store.steps[x.id] = e.target.checked; refresh(); render(); } }), h("span", {}, x[L()]))))),
      h("h4", {}, t("cl.src")), h("ul", { class: "src small" }, SOURCES.map((x) => h("li", {}, h("a", { href: x.u, target: "_blank", rel: "noopener noreferrer" }, x.t)))), h("p", { class: "small" }, t("cl.note"))];
  },

  ledger() {
    const real = store.ledger, shown = ui.cheat || real, n = shown.length, from = Math.max(0, n - ui.more), bad = ui.said?.[2] ?? 0, view = shown.slice(from).reverse();
    const check = async (l = shown) => { const v = await verify(l); ui.said = v.ok ? ["yes", t("lg.ok", { n: v.count })] : ["no", t("lg.caught", { n: v.at }), v.at]; render(); };
    return [h("h3", {}, t("lg.h")), h("p", { class: "lead" }, t("lg.p")),
      h("div", { class: "bar2" }, h("button", { type: "button", class: "btn", onclick: () => check() }, t("lg.check")), ui.cheat ? h("button", { type: "button", class: "btn pale", onclick: () => { ui.cheat = null; ui.said = null; render(); } }, t("lg.undo")) : h("button", { type: "button", class: "btn pale", onclick: () => { const c = structuredClone(real), e = c[c.length - 5]; e.date = "2026-01-05"; ui.cheat = c; check(c); } }, t("lg.cheat")),
        h("label", { class: "lnk" }, h("span", {}, t("lg.match")), h("input", { type: "file", onchange: async (e) => { const f = e.target.files[0]; if (!f) return; const hash = await sha256(await f.arrayBuffer()), hit = real.find((x) => x.sha256 === hash); ui.said = hit ? ["yes", t("lg.hit", { n: hit.n, d: nice(hit.date) })] : ["no", t("lg.miss")]; render(); } }))),
      h("p", { class: "said " + (ui.said?.[0] || ""), role: "status" }, ui.said?.[1] || ""),
      h("ol", { class: "chain" }, view.map((e) => h("li", { class: bad && e.n === bad ? "bad" : bad && e.n > bad ? "after" : "" }, h("b", {}, e.n), h("span", {}, nice(e.date)), h("span", {}, `${e.promise}  ${e.name}`), h("code", {}, e.hash.slice(0, 12))))),
      from > 0 ? h("button", { type: "button", class: "lnk", onclick: () => { ui.more += 40; render(); } }, t("lg.more")) : null,
      h("h4", {}, t("lg.head")), h("p", { class: "small", style: null }, real[real.length - 1]?.hash.match(/.{1,8}/g).join(" ")), h("p", { class: "small" }, t("lg.limit"))];
  },

  audit() {
    const d = ui.drawn?.map(row), ok = d?.filter((r) => verdict(r) === "ready").length;
    return [h("h3", {}, t("au.h")), h("p", { class: "lead" }, t("au.p")), h("button", { type: "button", class: "btn", onclick: () => { ui.drawn = draw(store.rows, 5).map((r) => r.id); render(); } }, t(d ? "au.again" : "au.draw")),
      d ? h("ol", { class: "draw" }, d.map((r) => { const v = verdict(r); return h("li", { class: v }, h("h4", {}, `${r.id}  ${t("au.ask", { e: r.evidence[L()] })}`), h("p", {}, h("span", { class: v === "ready" ? "ok" : "no" }, t("au." + v)), r.last ? (L() === "ja" ? "。" : ". ") + t("au.show", { w: r.last.by, f: r.last.name, d: nice(r.last.date) }) + (L() === "ja" ? "。" : ".") : ""), v === "ready" ? null : h("button", { type: "button", class: "lnk", onclick: () => openPromise(r.id) }, t("ev.add"))); })) : null,
      d ? h("p", { class: "said " + (ok === d.length ? "yes" : "no") }, t("au.score", { a: ok, b: d.length })) : null,
      h("div", { class: "packs" }, h("h4", {}, t("au.pack")), h("p", {}, t("au.packp")), h("div", { class: "bar2" }, h("button", { type: "button", class: "btn", onclick: packZip }, t("au.zip")), h("button", { type: "button", class: "lnk", onclick: ics }, t("au.ics"))),
        h("label", {}, t("au.date") + " ", h("input", { type: "date", class: "txt", value: store.audit || "", min: store.day, onchange: (e) => { store.audit = e.target.value || null; refresh(); } })), h("p", { class: "small" }, t("au.dateh")))];
  },
};

function promiseRow(r) {
  const open = ui.open === r.id, li = h("li", { id: "p-" + r.id }, h("button", { type: "button", "aria-expanded": String(open), onclick: () => { ui.open = open ? null : r.id; ui.filing = null; render(); } }, h("b", {}, r.id), h("span", {}, r[L()]), badge(r.state)));
  if (!open) return li;
  const hist = store.ledger.filter((e) => e.promise === r.id).slice(-4).reverse(), risks = RISKS.filter((k) => k.by.includes(r.id)), out = r.state === "out";
  const set = (k, v) => { store.soa = { ...store.soa, [r.id]: { ...store.soa[r.id], [k]: v } }; refresh(); };
  li.append(h("div", { class: "detail" }, h("dl", {},
    h("dt", {}, t("pr.owner")), h("dd", {}, `${OWNERS[r.owner][L()]} (${OWNERS[r.owner].who})`), h("dt", {}, t("pr.ev")), h("dd", {}, r.evidence[L()]), h("dt", {}, t("pr.cad")), h("dd", {}, CADENCE[r.cadence][L()]),
    out ? null : [h("dt", {}, t("pr.next")), h("dd", { class: r.state === "soon" ? "warn" : r.state === "kept" ? "" : "bad" }, r.last ? `${nice(r.due)} (${due(r)})` : due(r))],
    risks.length ? [h("dt", {}, t("pr.risk")), h("dd", {}, risks.map((k) => h("div", {}, k[L()])))] : null,
    h("dt", {}, t("pr.hist")), h("dd", {}, hist.length ? hist.map((e) => h("div", {}, `${nice(e.date)}  ${e.name} `, h("span", { class: "hash" }, e.sha256.slice(0, 12)))) : t("due.never")),
    h("dt", {}, t("pr.app")), h("dd", {}, h("label", { class: "ck" }, h("input", { type: "checkbox", checked: !out, onchange: (e) => { set("applicable", e.target.checked); render(); } }), t("pr.app"))),
    h("dt", {}, t("pr.why")), h("dd", {}, h("input", { class: "txt", value: store.soa[r.id]?.reason || "", placeholder: t("pr.whyph"), "aria-label": t("pr.why"), onchange: (e) => set("reason", e.target.value) }))),
    out ? null : h("p", { class: "acts" }, fileButton(r.id)), ui.filing === r.id ? filing(r.id) : null));
  return li;
}

function printSoA() {
  const T = words(L()), rows = store.rows;
  $("#sheet").replaceChildren(h("h1", {}, L() === "ja" ? "適用宣言書" : "Statement of Applicability"), h("p", {}, `${COMPANY[L()]}  ${nice(store.day)}`),
    h("table", {}, h("thead", {}, h("tr", {}, [0, 2, 3, 4, 5, 7, 8, 10].map((i) => h("th", {}, T.soa[i])))), h("tbody", {}, rows.map((r) => h("tr", {}, [r.id, r[L()], r.state === "out" ? T.no : T.yes, reasonOf(r, store.soa, L()), OWNERS[r.owner][L()], r.evidence[L()], r.last?.date || "", T[r.state]].map((x) => h("td", {}, x)))))));
  document.body.classList.add("printing"); window.print(); document.body.classList.remove("printing");
}
function packZip() {
  const l = L(), groups = todo(store.rows), T = words(l);
  const open = toCSV(l === "ja" ? ["担当", "管理策", "証跡", "期限", "状態"] : ["Owner", "Control", "Evidence", "Due", "State"], groups.flatMap((g) => g.items.map((r) => [OWNERS[g.owner][l], r.id, r.evidence[l], r.last ? r.due : "", T[r.state]])));
  const read = l === "ja" ? `審査用の一式　${COMPANY.ja}　${store.day}\n\nstatement-of-applicability.csv　適用宣言書\nevidence-ledger.json　証跡の一覧（指紋つき）\nrisk-register.csv　リスク台帳\nopen-items.csv　未完了の一覧\nverify.mjs　証跡の一覧が書き換えられていないかを確かめるプログラム\n\n確かめ方（Node.js が必要です）\nnode verify.mjs\nnode verify.mjs 証跡のファイル名\n` : `Audit pack  ${COMPANY.en}  ${store.day}\n\nstatement-of-applicability.csv\nevidence-ledger.json   every piece of evidence with its fingerprint\nrisk-register.csv\nopen-items.csv         what is still missing, and who has been asked\nverify.mjs             checks that nobody edited the evidence list\n\nTo check it (needs Node.js):\nnode verify.mjs\nnode verify.mjs name-of-an-evidence-file\n`;
  save(`audit-pack_${store.day}.zip`, zip({ "README.txt": "\uFEFF" + read, "statement-of-applicability.csv": soaCSV(store.rows, store.soa, l), "evidence-ledger.json": JSON.stringify(store.ledger, null, 1), "risk-register.csv": riskCSV(RISKS, store.rows, l), "open-items.csv": open, "verify.mjs": VERIFY }, store.day), "application/zip");
}
function ics() {
  const l = L(), ev = store.rows.filter((r) => r.due && r.state !== "out").map((r) => ({ id: r.id, date: r.due < store.day ? store.day : r.due, title: `${r.id} ${r.evidence[l]} (${OWNERS[r.owner].who})`, text: r[l] }));
  if (store.audit) ev.push({ id: "audit", date: store.audit, title: t("au.date"), text: "" });
  save("isms-due-dates.ics", calendar(ev, store.day), "text/calendar");
}

export function openPromise(id) { Object.assign(ui, { tab: "promises", open: id, theme: "all", state: "all", find: "", filing: null }); render(); goTo("#p-" + CSS.escape(id)); }
export function openTab(k) { ui.tab = k; ui.said = null; render(); }

export function render() {
  const act = document.activeElement, keep = act && $("#panel").contains(act) ? [act.tagName, act.textContent] : null;
  $("#company").textContent = `${t("d.co", { c: COMPANY[L()] })}${L() === "ja" ? "　" : ", "}${nice(store.day, { weekday: "long", year: "numeric", month: "long", day: "numeric" })}`;
  const n = todo(store.rows).length;
  $("#tabs").replaceChildren(...TABS.map((k) => h("button", { type: "button", role: "tab", id: "tab-" + k, "aria-selected": String(ui.tab === k), "aria-controls": "panel", tabIndex: ui.tab === k ? 0 : -1, onclick: () => openTab(k), onkeydown: (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { openTab(TABS[(TABS.indexOf(ui.tab) + d + TABS.length) % TABS.length]); $("#tab-" + ui.tab).focus(); } } }, t("t." + k), k === "today" && n ? h("i", {}, n) : null)));
  const p = $("#panel"); p.setAttribute("aria-labelledby", "tab-" + ui.tab); p.replaceChildren(...panels[ui.tab]().flat().filter(Boolean));
  const bar = p.querySelector(".time i"); if (bar) bar.style.width = Math.max(1.5, elapsed(store.day) * 100) + "%";
  if (keep) [...p.querySelectorAll(keep[0].toLowerCase())].find((e) => e.textContent === keep[1])?.focus({ preventScroll: true });
  mini(); legend($("#legend")); store.fresh = [];
}
addEventListener("resize", () => ui.tab === "cloud" && ui.wires?.());
