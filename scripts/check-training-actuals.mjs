import assert from "node:assert/strict";
import { actualKey, formatActual, isActualRecord, isSessionDate, previousActuals } from "../src/utils/trainingActuals.js";

const chest = { weight: 7.5, sets: 3, amount: 12, unit: "reps" };
const shoulders = { weight: 0, sets: 4, amount: 20, unit: "seconds" };
const history = {
  [actualKey("2026-12-02", 1, "slot", "original")]: chest,
  [actualKey("2026-12-01", 1, "slot", "original")]: { ...chest, weight: null },
  [actualKey("2026-12-02", 4, "slot", "original")]: shoulders,
  [actualKey("2026-12-02", 1, "slot", "variant")]: shoulders,
  [actualKey("2026-12-03", 1, "slot", "original")]: shoulders,
};
const earlier = previousActuals(history, "2026-12-03", 1);
assert.deepEqual(earlier["slot/original"], [
  { ...chest, date: "2026-12-02" },
  { ...chest, date: "2026-12-01", weight: null },
]);
assert.deepEqual(earlier["slot/variant"], [{ ...shoulders, date: "2026-12-02" }]);
assert.deepEqual(previousActuals(history, "2026-12-03", 4)["slot/original"], [{ ...shoulders, date: "2026-12-02" }]);
assert.equal(formatActual(chest), "7.5 kg · 3 组 × 12 次");
assert.equal(formatActual(shoulders), "0 kg · 4 组 × 20 秒");
assert.equal(formatActual({ ...chest, weight: null }), "3 组 × 12 次");
assert.ok(isActualRecord(chest) && isActualRecord(shoulders));
for (const change of [{ weight: -1 }, { weight: "7.5" }, { sets: 0 }, { amount: 2.5 }, { unit: "days" }]) {
  assert.ok(!isActualRecord({ ...chest, ...change }));
}
assert.ok(isSessionDate("2024-02-29"));
assert.ok(!isSessionDate("2026-02-30"));
console.log("Training actuals passed: dates, training-day and variant isolation, newest-first history and value validation.");
