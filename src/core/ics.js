import { addDays } from "./days.js";
const esc = (s) => s.replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n");
// Lines longer than 75 bytes must be folded (RFC 5545), and a Japanese character is three bytes.
const fold = (line) => {
  let out = "", n = 0;
  for (const ch of line) { const b = new TextEncoder().encode(ch).length; if (n + b > 74) { out += "\r\n "; n = 1; } out += ch; n += b; }
  return out;
};
export function calendar(events, stamp) {
  const s = stamp.replaceAll("-", "") + "T000000Z";
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//hitohari//EN",
    ...events.flatMap((e) => ["BEGIN:VEVENT", `UID:${e.id}-${e.date}@hitohari`, `DTSTAMP:${s}`, `DTSTART;VALUE=DATE:${e.date.replaceAll("-", "")}`,
      `DTEND;VALUE=DATE:${addDays(e.date, 1).replaceAll("-", "")}`, `SUMMARY:${esc(e.title)}`, `DESCRIPTION:${esc(e.text || "")}`, "END:VEVENT"]),
    "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}
