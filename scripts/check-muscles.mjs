import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { actionMuscles, muscleGroups, muscleNotes } from '../src/data/muscles.js';
const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const data = read('../src/data/training.json');
const supplements = read('../src/data/supplemental-alternatives.json');
const actions = [...data.warmups, ...data.exercises, ...supplements.actions];
const actionIds = new Set(actions.map(a => a.id));
const groups = new Set(muscleGroups.map(m => m.id));
assert.equal(groups.size, muscleGroups.length, 'Muscle IDs must be unique');
assert.deepEqual(new Set(Object.keys(actionMuscles)), actionIds, 'Every action must have an explicit mapping, without stale IDs');
for (const action of actions) {
  const { primary, secondary } = actionMuscles[action.id];
  assert.ok(primary.length > 0, `${action.id} must have a primary region`);
  const all = [...primary, ...secondary];
  assert.equal(new Set(all).size, all.length, `${action.id} has duplicate or overlapping targets`);
  for (const id of all) assert.ok(groups.has(id), `${action.id} references unknown muscle ${id}`);
}
for (const id of Object.keys(muscleNotes)) assert.ok(actionIds.has(id), `Unknown annotation ${id}`);
assert.deepEqual(actionMuscles.E002.primary, ['chest']);
assert.ok(actionMuscles.E002.secondary.includes('triceps'));
assert.ok(actionMuscles.E015.primary.includes('hamstrings'));
assert.deepEqual(actionMuscles.E054.primary, ['soleus']);
console.log(`Muscle annotations passed: ${actions.length} actions, ${groups.size} regions, valid IDs and disjoint primary/secondary targets.`);
