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
