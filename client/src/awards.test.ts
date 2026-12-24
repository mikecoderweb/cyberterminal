import assert from 'node:assert/strict';
import { test } from 'node:test';
import { awardsOf } from './awards';
import { keyOf, sectionsOf } from './game';

const keys = sectionsOf('git').flatMap((s) => s.entries.map((e) => keyOf('git', e.id)));
const at = (minute: number) => new Date(Date.UTC(2026, 11, 24, 10, minute)).toISOString();

test('awards: a track certificate is dated by the task that completed it', () => {
  const log = keys.map((key, i) => ({ key, at: at(i) }));
  const track = awardsOf(keys, {}, log).find((a) => a.kind === 'track' && a.id === 'git')!;
  assert.equal(track.at, at(keys.length - 1));
});

test('awards: nothing for an unfinished track, unknown date without a log', () => {
  assert.ok(!awardsOf(keys.slice(1), {}, []).some((a) => a.kind === 'track'));
  assert.equal(awardsOf(keys, {}, []).find((a) => a.kind === 'track')!.at, null);
});
