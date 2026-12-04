import { CORE_STAGE } from "../data/coreExtras.js";

export const ACTUALS_KEY = "lianjiu.actuals.v1";

export function isSessionDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T12:00:00Z");
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

export function actualKey(date, day, itemId, actionId) {
  return [date, day, itemId, actionId].join("/");
}

export function isActualRecord(value) {
  return !!value && typeof value === "object" && !Array.isArray(value)
    && (value.weight === null || (Number.isFinite(value.weight) && value.weight >= 0))
    && Number.isSafeInteger(value.sets) && value.sets > 0
    && Number.isSafeInteger(value.amount) && value.amount > 0
    && (value.unit === "reps" || value.unit === "seconds");
}

export function formatActual({ weight, sets, amount, unit }) {
  return [weight === null ? null : weight + " kg", sets + " 组 × " + amount + (unit === "seconds" ? " 秒" : " 次")].filter(Boolean).join(" · ");
}

export function previousActuals(records, date, day) {
  const result = Object.create(null);
  for (const [key, value] of Object.entries(records)) {
    const [savedDate, savedDay, item, action] = key.split("/");
    if (savedDate >= date || savedDay !== String(day) || !isActualRecord(value)) continue;
    (result[item + "/" + action] ||= []).push({ ...value, date: savedDate });
  }
  for (const rows of Object.values(result)) rows.sort((a, b) => b.date.localeCompare(a.date));
  return result;
}

// Export actual entries for one local date, not plan prescriptions or draft input.
export function formatTodayTraining(records, date, { days, plan, actions, recoveryDone = false }) {
  const grouped = new Map();
  const slots = new Map(plan.map((item, order) => [item.day + "/" + item.id, { item, order }]));
  for (const [key, value] of Object.entries(records)) {
    const [savedDate, day, itemId, actionId, extra] = key.split("/");
    if (savedDate !== date || extra !== undefined || !isActualRecord(value)) continue;
    const slot = slots.get(day + "/" + itemId);
    const name = slot?.item.stage === CORE_STAGE
      ? (slot.item.actionId === actionId ? slot.item.name : null)
      : actions[actionId]?.name;
    if (!slot || !name) continue;
    const entries = grouped.get(day) ?? [];
    entries.push({ ...slot, name, value });
    grouped.set(day, entries);
  }
  const sections = [];
  for (const { id, name } of days) {
    const entries = grouped.get(String(id)) ?? [];
    if (!entries.length && !(id === 5 && recoveryDone)) continue;
    entries.sort((a, b) => a.order - b.order);
    const lines = [name];
    if (id === 5 && recoveryDone) lines.push("- 已完成");
    let coreHeading = false;
    for (const { item, name, value } of entries) {
      if (item.stage === CORE_STAGE && !coreHeading) {
        lines.push("", CORE_STAGE);
        coreHeading = true;
      }
      lines.push(`- ${name}${item.stage === "热身" ? "（热身）" : ""}：${formatActual(value)}`);
    }
    sections.push(lines.join("\n"));
  }
  return sections.length ? [date + " 今日训练记录", ...sections].join("\n\n") : "";
}
