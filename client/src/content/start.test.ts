import assert from 'node:assert/strict';
import { test } from 'node:test';
import { systems } from '../systems';
import { goals, levelsOfSkill, startPlan } from './start';

test('every answer pair gives a path of real tracks without repeats', () => {
  for (const { id: skill } of levelsOfSkill)
    for (const { id: goal } of goals) {
      const plan = startPlan(skill, goal);
      assert.ok(plan.length >= 3, `${skill} ${goal}`);
      assert.equal(new Set(plan).size, plan.length);
      for (const track of plan) assert.ok(systems.some((s) => s.id === track), track);
      if (skill === 'new') assert.equal(plan[0], 'linux');
      if (skill === 'good') assert.ok(!plan.includes('linux'));
    }
});
