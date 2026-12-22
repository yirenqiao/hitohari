import { $, h, save, toast } from "./ui.js";
import { t, setLang, getLang } from "./i18n.js";
import { store, start, reset, onChange, exportDesk, importDesk, row } from "./store.js";
import { render, openPromise, openTab, onGo, legend } from "./desk.js";
import { ANNEX_A, THEMES, byId } from "./data/promises.js";
import { greet } from "./greet.js";

const qs = new URLSearchParams(location.search), remember = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
setLang(qs.get("lang") || remember("hitohari.lang") || (navigator.language || "en").slice(0, 2));
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
let story = null, P = 0, texts = () => {};

function words() {
  document.documentElement.lang = getLang(); document.title = t("title");
  for (const e of document.querySelectorAll("[data-t]")) e.textContent = t(e.dataset.t);
  for (const b of document.querySelectorAll("[data-lang]")) b.setAttribute("aria-pressed", String(b.dataset.lang === getLang()));
  const per = { M: 12, Q: 4, H: 2, Y: 1 }, a = byId.get("5.16");
  $("#themes").replaceChildren(...Object.values(THEMES).map((v) => h("li", {}, h("b", {}, v.n), v[getLang()])));
  $("#one").textContent = t("s2.q", { p: a[getLang()] }); $("#onep").textContent = t("s2.p", { n: ANNEX_A.reduce((x, p) => x + per[p.cadence], 0) });
  $("#note").textContent = t("s5.note");
  $("#limits").replaceChildren(...t("ab.l").split("|").map((x) => h("li", {}, x)));
  measure(); texts(true);
}
function measure() { for (const e of document.querySelectorAll(".tag")) e.style.setProperty("--h", e.offsetHeight + "px"); }

// ---------- moving about ----------
const travel = (top) => { // short trips scroll; long ones cut, so that nobody has to watch the whole story fly by
  if (calm || Math.abs(top - scrollY) < innerHeight * 2.5) scrollTo({ top, behavior: calm ? "auto" : "smooth" });
  else if (document.startViewTransition) document.startViewTransition(() => scrollTo({ top, behavior: "instant" })); else scrollTo({ top, behavior: "instant" });
};
const jump = (sel) => { const e = $(sel); if (!e) return; const y = e.getBoundingClientRect().top + scrollY - (sel === "#desk" ? 0 : 90); travel(y); if (sel === "#desk") e.focus({ preventScroll: true }); };
onGo((sel) => requestAnimationFrame(() => jump(sel)));
document.addEventListener("click", (e) => { const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); const id = a.getAttribute("href"); id === "#top" ? travel(0) : id === "#s1" ? travel($("#s1").offsetTop + innerHeight * 0.1) : jump(id); });
for (const b of document.querySelectorAll("[data-lang]")) b.addEventListener("click", () => { const keep = $("#desk").getBoundingClientRect().top; setLang(b.dataset.lang); remember("hitohari.lang", b.dataset.lang); words(); render(); if (keep < innerHeight * 0.5) scrollBy({ top: $("#desk").getBoundingClientRect().top - keep, behavior: "instant" }); });

// ---------- saving and opening ----------
$("#save").addEventListener("click", () => save(`desk_${store.day}.json`, exportDesk(), "application/json"));
$("#load").addEventListener("change", async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; try { const v = await importDesk(await f.text()); render(); toast(v.ok ? t("loaded") : t("tampered", { n: v.at })); } catch { toast(t("badfile")); } });
$("#reset").addEventListener("click", () => {
  $(".ask")?.remove(); const box = h("div", { class: "ask", role: "alertdialog", "aria-label": t("d.reset") }, h("span", {}, t("restart")), h("button", { type: "button", class: "btn", onclick: async () => { box.remove(); await reset(); openTab("today"); $("#reset").focus(); } }, t("yes")), h("button", { type: "button", class: "lnk", onclick: () => { box.remove(); $("#reset").focus(); } }, t("no")));
  $(".deskbody").before(box); box.querySelector("button").focus();
});

// ---------- the cloth ----------
const steps = [...document.querySelectorAll(".step")];
function place() { // scroll position -> place in the story, 0 to 7
  const y = scrollY + innerHeight * 0.75, first = steps[0].offsetHeight;
  if (scrollY < first - innerHeight * 0.75) return (0.5 * scrollY) / (first - innerHeight * 0.75);
  for (let i = 1; i < 7; i++) { const e = steps[i]; if (y < e.offsetTop + e.offsetHeight) return i - 0.5 + (y - e.offsetTop) / e.offsetHeight; }
  const e = steps[7]; return 6.5 + 0.5 * Math.min(1, (y - e.offsetTop) / (e.offsetHeight - innerHeight * 0.75));
}
function states() { return Object.fromEntries(store.rows.map((r) => [r.id, r.state])); }

async function cloth() {
  const canvas = $("#cloth"), stage = $(".stage"), { Story, dayAt } = await import("./stage/story.js");
  const small = Math.min(innerWidth, innerHeight) < 600; story = new Story(canvas, { lite: small, still: calm }); story.setToday(states());
  let dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.75), seen = true, last = 0, slow = 0, n = 0, before = 0, floor = false, hot = null;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { last = 0; requestAnimationFrame(loop); } }).observe(stage);
  const tip = $("#tip"), tags = new Map();
  let shown = "";
  texts = (force) => {
    const c = story.counts(), key = [c.day, c.loose, c.mended, getLang(), Math.floor(P * 60)].join(); if (key === shown && !force) return; shown = key;
    const S = Math.max(0, Math.min(1, (P - 0.5) / 0.95)) * 93; let sum = 0; [...$("#themes").children].forEach((li, i) => { const v = Object.values(THEMES)[i]; li.classList.toggle("on", S > sum); li.firstChild.textContent = Math.round(Math.max(0, Math.min(v.n, S - sum))) || (S > sum ? 1 : 0); sum += v.n; });
    $("#day").textContent = t("s3.day", { d: c.day }); $("#dayn").textContent = t("s3.n", { n: c.loose }); $("#mended").textContent = c.mended ? t("s5.n", { n: c.mended }) : "";
  };
  const rel = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  let mouse = null, was = "";
  const over = (e) => { const p = rel(e); story.pointer = e.pointerType === "mouse" || e.buttons ? p : null; mouse = { p, x: e.clientX, y: e.clientY }; look(); };
  const look = () => { // what is under the pointer now? The cloth moves, so this is asked again on every frame
    if (!mouse) return;
    const c = P > 6.6 ? story.pick(...mouse.p) : P > 4.55 && P < 5.5 ? story.tearAt(...mouse.p) : -1, key = [c, mouse.x, mouse.y, P > 6.6].join();
    if (key === was) return; was = key; story.hover = c; hot = P > 6.6 && c >= 0 ? { c, x: mouse.x, y: mouse.y } : null; canvas.classList.toggle("hot", c >= 0); showTip();
  };
  const showTip = () => { tip.hidden = !hot; if (!hot) return; const r = row(ANNEX_A[hot.c].id); tip.replaceChildren(h("b", {}, r.id), r[getLang()], " ", h("i", {}, t("st." + r.state))); const w = tip.offsetWidth, hh = tip.offsetHeight; tip.style.transform = `translate(${Math.min(innerWidth - w - 8, hot.x + 16)}px,${hot.y + hh + 24 > innerHeight ? hot.y - hh - 12 : hot.y + 18}px)`; };
  stage.addEventListener("pointermove", over); stage.addEventListener("pointerleave", () => { story.pointer = mouse = hot = null; story.hover = -1; was = ""; canvas.classList.remove("hot"); showTip(); });
  stage.addEventListener("click", (e) => { over(e); if (story.hover < 0) return; if (P > 6.6) openPromise(ANNEX_A[story.hover].id); else story.mendCell(story.hover); });

  function loop(now) {
    if (!seen || document.hidden) return; requestAnimationFrame(loop);
    const dt = last ? (now - last) / 1000 : 1 / 60; last = now; P = place();
    story.frame(dt, P, canvas.clientWidth, canvas.clientHeight, dpr); texts(); look();
    const live = new Set();
    for (const l of story.labels) { if (!l.on) continue; live.add(l.id); let e = tags.get(l.id); if (!e) { e = h("span", {}, l.risk[getLang()]); $("#stones").append(e); tags.set(l.id, e); e.w = e.offsetWidth; } const right = l.x + l.r + 10 + e.w > innerWidth - 8; const x = right ? l.x - l.r - 10 - e.w : l.x + l.r + 10, small = x < 8; e.style.transform = `translate(${small ? Math.max(8, Math.min(innerWidth - e.w - 8, l.x - e.w / 2)) : x}px,${small ? l.y - l.r - 34 : l.y - 14}px)`; e.style.opacity = P > 5.6 && innerWidth < 700 ? 0 : 1; }
    for (const [k, e] of tags) if (!live.has(k)) { e.remove(); tags.delete(k); }
    // keep it smooth: lower the resolution once or twice, and undo it when that did not help
    if (dt < 0.2 && ++n > 45) { slow += dt; if (n === 105) { const ms = (slow / 60) * 1000; if (!floor && ms > 21 && dpr > 0.8) { if (before && ms > before * 0.88) { dpr = Math.min(devicePixelRatio || 1, 1.75); floor = true; } else { before = ms; dpr *= 0.78; } } n = 0; slow = 0; } }
  }
  document.addEventListener("visibilitychange", () => { last = 0; requestAnimationFrame(loop); });
  onChange(() => story.setToday(states()));
  window.__story = story; document.body.dataset.ready = "1";
}

addEventListener("scroll", () => { const d = $("#desk").getBoundingClientRect().top < 60; $(".bar").classList.toggle("solid", d); $('.bar [href="#desk"]').classList.toggle("on", d && $("#about").getBoundingClientRect().top > 200); }, { passive: true });
addEventListener("resize", measure);
const sizes = new ResizeObserver(measure); for (const e of document.querySelectorAll(".tag")) sizes.observe(e);
document.fonts?.ready.then(measure);
onChange(() => legend($("#legend7"), true));
await start(); words(); render(); greet(qs.get("for")).then(measure);
cloth().catch((e) => { console.info(e.message); $("#nogl").hidden = false; document.body.classList.add("flat"); measure(); });
