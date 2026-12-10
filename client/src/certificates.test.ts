import assert from 'node:assert/strict';
import test from 'node:test';
import { certificateGoals } from './certificates';
import { sectionsOf } from './game';

test('certificates: a newcomer sees nothing earned and one goal of each kind', () => {
  const { earned, next } = certificateGoals({ done: [], hints: {} });
  assert.equal(earned.length, 0);
  assert.deepEqual(next.map((i) => i.kind), ['rank', 'track', 'career']);
});

test('certificates: a finished track is earned and the next goal moves on', () => {
  const done = sectionsOf('netbasics').flatMap((s) => s.entries.map((e) => `netbasics:${e.id}`));
  const { earned, next } = certificateGoals({ done, hints: {} });
  assert.ok(earned.some((i) => i.kind === 'track' && i.id === 'netbasics'));
  assert.ok(!next.some((i) => i.kind === 'track' && i.id === 'netbasics'));
});
