import assert from "node:assert/strict";
import { actualKey, formatPreviousTraining, formatActual, formatTodayTraining, isActualRecord, isSessionDate, previousActuals } from "../src/utils/trainingActuals.js";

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

const context = {
  days: [{ id: 1, name: "胸部" }, { id: 4, name: "肩与手臂" }, { id: 5, name: "主动恢复" }],
  plan: [{ day: 1, id: "slot", stage: "热身" }, { day: 4, id: "slot", stage: "正式训练" }],
  actions: { original: { name: "原动作" }, variant: { name: "替代动作" } },
};
assert.equal(formatTodayTraining(history, "2026-12-02", context),
  "2026-12-02 今日训练记录\n\n胸部\n- 原动作（热身）：7.5 kg · 3 组 × 12 次\n- 替代动作（热身）：0 kg · 4 组 × 20 秒\n\n肩与手臂\n- 原动作：0 kg · 4 组 × 20 秒");
assert.equal(formatTodayTraining(history, "2026-12-04", context), "");
assert.equal(formatTodayTraining({}, "2026-12-04", { ...context, recoveryDone: true }),
  "2026-12-04 今日训练记录\n\n主动恢复\n- 已完成");
console.log("Training copy passed: selected date only, all logged training days, logged variants and recovery.");

const { CORE_STAGE, coreSlots, getCoreSlot } = await import("../src/data/coreExtras.js");
assert.equal(coreSlots.length, 15);
for (const id of [1, 2, 3, 4, 5]) assert.equal(coreSlots.filter((entry) => entry.day === id).length, 3);
assert.equal(getCoreSlot(5, "invalid"), undefined);
const crunch = getCoreSlot(1, "core-cable-crunch");
const reverse = getCoreSlot(5, "core-reverse-hyperextension");
const fullContext = { ...context, plan: [...context.plan, ...coreSlots], recoveryDone: true };
const coreRows = {
  [actualKey("2026-12-02", 1, "slot", "original")]: chest,
  [actualKey("2026-12-02", 1, crunch.id, crunch.actionId)]: { weight: 35, sets: 4, amount: 20, unit: "reps" },
  [actualKey("2026-12-02", 5, reverse.id, reverse.actionId)]: shoulders,
  [actualKey("2026-12-02", 5, reverse.id, "original")]: chest,
};
assert.equal(formatTodayTraining(coreRows, "2026-12-02", fullContext), [
  "2026-12-02 今日训练记录", "", "胸部", "- 原动作（热身）：7.5 kg · 3 组 × 12 次", "",
  CORE_STAGE, "- 龙门架卷腹：35 kg · 4 组 × 20 次", "", "主动恢复", "- 已完成", "",
  CORE_STAGE, "- 反向山羊挺身：0 kg · 4 组 × 20 秒",
].join("\n"));
console.log("Core extras passed: five separate training days, today's export and recovery coexist.");

const previous = formatPreviousTraining(history, "2026-12-03", 1, {}, context);
assert.equal(previous, "2026-12-02 训练记录\n\n胸部\n- 原动作（热身）：7.5 kg · 3 组 × 12 次\n- 替代动作（热身）：0 kg · 4 组 × 20 秒");
assert.equal(formatPreviousTraining(history, "2026-12-02", 4, {}, context), "");
assert.match(formatPreviousTraining(coreRows, "2026-12-09", 1, {}, fullContext), /龙门架卷腹/);
const sessions = { "2026-12-04": { records: { 5: { recovery: true } } } };
assert.equal(formatPreviousTraining(coreRows, "2026-12-09", 5, sessions, fullContext),
  "2026-12-04 训练记录\n\n主动恢复\n- 已完成");
