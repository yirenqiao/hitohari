// A few helpers instead of a framework.
export const $ = (s, r = document) => r.querySelector(s);
export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "class") e.className = v;
    else if (k in e && k !== "list" && k !== "role" && !k.startsWith("aria")) e[k] = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...kids.flat(9).filter((x) => x !== null && x !== undefined && x !== false));
  return e;
}
const NS = "http://www.w3.org/2000/svg";
export function s(tag, props = {}, ...kids) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(props)) if (v !== null && v !== undefined) k.startsWith("on") ? e.addEventListener(k.slice(2), v) : e.setAttribute(k, v);
  e.append(...kids.flat(9)); return e;
}
export function save(name, data, type = "text/plain") {
  const u = URL.createObjectURL(new Blob([data], { type })), a = h("a", { href: u, download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
}
let timer;
export function toast(text) { const e = $("#toast"); e.textContent = text; e.classList.add("on"); clearTimeout(timer); timer = setTimeout(() => e.classList.remove("on"), 4200); }
export function dropzone(label, onFile, extra = {}) {
  const input = h("input", { type: "file", accept: extra.accept, "aria-label": extra.name || label, onchange: () => input.files[0] && onFile(input.files[0]) });
  const z = h("label", { class: "drop", ondragover: (e) => { e.preventDefault(); z.classList.add("over"); }, ondragleave: () => z.classList.remove("over"), ondrop: (e) => { e.preventDefault(); z.classList.remove("over"); e.dataTransfer.files[0] && onFile(e.dataTransfer.files[0]); } }, extra.body || label, input);
  return z;
}
