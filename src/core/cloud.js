import { OLD, NEW, TRANSITION } from "../data/cloud27017.js";
import { addYears, addDays, daysBetween } from "./days.js";

export const deadline = () => addDays(addYears(TRANSITION.from, TRANSITION.years), -1);
export const timeLeft = (day) => Math.max(0, daysBetween(day, deadline()));
export const elapsed = (day) => Math.min(1, Math.max(0, daysBetween(TRANSITION.from, day) / daysBetween(TRANSITION.from, deadline())));

// Given evidence filed under the 2015 numbers, where does it belong in 2026?
export function move(oldIds) {
  const to = new Map();
  for (const o of OLD) if (oldIds.includes(o.id)) for (const t of o.to) to.set(t, [...(to.get(t) || []), o.id]);
  return { to, open: NEW.filter((n) => !to.has(n)) };
}
