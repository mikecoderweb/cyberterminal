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

test('challenges do not block the next lesson; steps follow the shell', async () => {
  const { isUnlocked, nextTask, sectionsOf } = await import('./game');
  const { createShell, execute } = await import('./terminal/shell');
  const [basics, system] = sectionsOf('linux');
  const lessons = basics.entries.filter((e) => !('points' in e)).map((e) => e.id);
  assert.ok(isUnlocked('linux', system.entries[0].id, lessons));
  assert.ok(isUnlocked('linux', 'base', lessons));
  assert.ok(!isUnlocked('linux', 'cleanup', lessons));
  assert.ok(!isUnlocked('linux', system.entries[0].id, lessons.slice(0, -1)));
  assert.equal(nextTask('linux', lessons)?.id, 'base');
  assert.equal(nextTask('linux', [...lessons, system.entries[0].id])?.id, system.entries[1].id);

  for (const os of ['linux', 'macos', 'windows', 'powershell'] as const) {
    const base = sectionsOf(os)[0].entries.find((e) => e.id === 'base')!;
    assert.ok('steps' in base && base.steps, os);
    const shell = createShell(base.setup, os);
    // Unix'da oraliqda "papkaga kiriş" qadami ham bor
    const unix = os === 'linux' || os === 'macos';
    assert.deepEqual(base.steps.map((s) => s.done(shell)), unix ? [false, false, false] : [false, false], os);
    execute(shell, 'mkdir projects');
    assert.deepEqual(base.steps.map((s) => s.done(shell)), unix ? [true, false, false] : [true, false], os);
    if (unix) {
      execute(shell, 'cd projects');
      assert.deepEqual(base.steps.map((s) => s.done(shell)), [true, true, false], os);
    }
  }
});

test('challenge flags are open to newcomers without unlocking anything else', async () => {
  const { isUnlocked, openFlags, sectionsOf } = await import('./game');
  assert.equal(openFlags.size, 30);
  for (const entry of openFlags) {
    const [os, id] = entry.split(':') as [Parameters<typeof sectionsOf>[0], string];
    const ids = sectionsOf(os).flatMap((s) => s.entries.map((e) => e.id));
    const index = ids.indexOf(id);
    assert.ok(index >= 0 && isUnlocked(os, id, []), entry);
    const next = ids[index + 1];
    const key = os === 'linux' ? id : entry;
    if (next && !openFlags.has(`${os}:${next}`)) assert.ok(!isUnlocked(os, next, [key]), `${entry} -> ${next}`);
  }
});
