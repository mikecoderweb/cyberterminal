import assert from 'node:assert/strict';
import { test } from 'node:test';
import { badgesOf, countOf, rankOf, sectionsOf, xpOf } from './game';

const earned = (done: string[]) => badgesOf({ done, hints: {} }).filter((b) => b.earned).map((b) => b.id);

test('xp counts lessons and challenges, hints reduce it', () => {
  assert.equal(xpOf({ done: [], hints: {} }), 0);
  assert.equal(xpOf({ done: ['pwd', 'macos:pwd', 'base'], hints: { base: 1 } }), 20 + 20 + 75);
  assert.equal(xpOf({ done: ['unknown'], hints: {} }), 0);
});

test('ranks have thresholds', () => {
  assert.equal(rankOf(0).id, 'recruit');
  assert.equal(rankOf(99).id, 'recruit');
  assert.equal(rankOf(100).id, 'operator');
  assert.equal(rankOf(200).percent, 50);
  assert.equal(rankOf(99999).next, undefined);
});

test('badges and section counts', () => {
  assert.deepEqual(earned([]), []);
  assert.deepEqual(earned(['pwd']), ['first']);
  const basics = sectionsOf('linux')[0].entries.map((e) => e.id);
  assert.ok(earned(basics).includes('section'));
  assert.ok(earned(['hunt']).includes('flag'));
  assert.ok(!earned(['pwd', 'macos:pwd', 'windows:cd']).includes('all'));
  assert.ok(earned(['pwd', 'macos:pwd', 'windows:cd', 'powershell:location']).includes('all'));
  assert.equal(countOf({ done: ['pwd'], hints: {} }, 'macos').done, 0);
});

test('track, career and xp badges', async () => {
  const { keyOf } = await import('./game');
  const wifiIds = sectionsOf('wifi').flatMap((s) => s.entries.map((e) => e.id));
  const wifiDone = wifiIds.map((id) => keyOf('wifi', id));
  assert.ok(!earned(wifiDone.slice(0, -1)).includes('track'));
  assert.ok(earned(wifiDone).includes('track'));
  assert.ok(!earned(wifiDone).includes('fiveTracks'));
  assert.ok(!earned(wifiDone).includes('career'));
  assert.ok(!earned([]).includes('xp500'));
});

test('tasks unlock one after another', async () => {
  const { isUnlocked, sectionsOf } = await import('./game');
  const [first, second, third] = sectionsOf('windows').flatMap((s) => s.entries.map((e) => e.id));
  assert.ok(isUnlocked('windows', first, []));
  assert.ok(!isUnlocked('windows', second, []));
  assert.ok(isUnlocked('windows', second, [`windows:${first}`]));
  assert.ok(!isUnlocked('windows', third, [`windows:${first}`]));
  assert.ok(isUnlocked('windows', third, [`windows:${third}`]));
  assert.ok(!isUnlocked('windows', 'nope', []));
});
