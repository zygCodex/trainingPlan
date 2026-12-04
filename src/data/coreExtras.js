// Optional log slots, separate from the source training plan and progress count.
export const CORE_STAGE = "额外项 · 腹肌";
const exercises = [
  { id: "core-hanging-leg-raise", name: "悬垂举腿" },
  { id: "core-reverse-hyperextension", name: "反向山羊挺身" },
  { id: "core-cable-crunch", name: "龙门架卷腹" },
];

export const coreSlots = [1, 2, 3, 4, 5].flatMap((day) =>
  exercises.map(({ id, name }) => ({ day, id, actionId: id, stage: CORE_STAGE, name })),
);
export const getCoreSlot = (day, id) => coreSlots.find((slot) => slot.day === day && slot.id === id);
