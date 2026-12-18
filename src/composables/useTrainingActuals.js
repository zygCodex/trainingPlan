import { computed, ref } from "vue";
import { ACTUALS_KEY, actualKey, isActualRecord, previousActuals, formatTodayTraining, formatPreviousTraining } from "../utils/trainingActuals";

export function useTrainingActuals(date, day) {
  const entries = ref({});
  const unavailable = ref(false);
  function reload() {
    try {
      const data = JSON.parse(localStorage.getItem(ACTUALS_KEY) ?? "{}");
      if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error();
      entries.value = data;
      unavailable.value = false;
    } catch {
      entries.value = {};
      unavailable.value = true;
    }
  }
  reload();

  const history = computed(() => previousActuals(entries.value, date.value, day.value));
  function today(itemId, actionId) {
    const record = entries.value[actualKey(date.value, day.value, itemId, actionId)];
    return isActualRecord(record) ? record : null;
  }
  function save(itemId, actionId, value) {
    if (unavailable.value || !isActualRecord(value)) return false;
    const key = actualKey(date.value, day.value, itemId, actionId);
    try {
      // Read the current store before changing this one entry, so other tabs'
      // saved dates or exercises aren't replaced by a stale copy.
      const current = JSON.parse(localStorage.getItem(ACTUALS_KEY) ?? "{}");
      if (!current || typeof current !== "object" || Array.isArray(current)) return false;
      const next = { ...current, [key]: value };
      localStorage.setItem(ACTUALS_KEY, JSON.stringify(next));
      entries.value = next;
      return true;
    } catch {
      return false;
    }
  }
  const exportToday = (context) => formatTodayTraining(entries.value, date.value, context);
  const exportPrevious = (sessions, context) =>
    formatPreviousTraining(entries.value, date.value, day.value, sessions, context);
  return { exportPrevious, unavailable, reload, history, today, save, exportToday };
}
