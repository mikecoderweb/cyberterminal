import assert from 'node:assert/strict';
import { test } from 'node:test';
import { streakOf } from './streak';

test('streak counts consecutive days and survives until the day is over', () => {
  const now = new Date(2026, 11, 6, 12);
  const on = (...days: number[]) => days.map((d) => ({ at: new Date(2026, 11, d, 23, 50) }));
  assert.deepEqual(streakOf([], now), { streak: 0, doneToday: false });
  assert.deepEqual(streakOf(on(6, 6, 5, 4), now), { streak: 3, doneToday: true });
  assert.deepEqual(streakOf(on(5, 4), now), { streak: 2, doneToday: false });
  assert.deepEqual(streakOf(on(4, 3), now), { streak: 0, doneToday: false });
});
