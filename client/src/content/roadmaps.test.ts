import assert from 'node:assert/strict';
import test from 'node:test';
import { systems } from '../systems';
import { certs } from './certs';
import { resources } from './resources';
import { roadmaps } from './roadmaps';

test('roadmaps: unique ids, known tracks and text in every language', () => {
  assert.equal(new Set(roadmaps.map((r) => r.id)).size, roadmaps.length);
  const known = new Set<string>(systems.map((s) => s.id));
  for (const { id, name, about, steps } of roadmaps) {
    assert.ok(steps.length >= 3, id);
    for (const text of [name, about, ...steps.flatMap((s) => [s.title, ...s.topics])]) assert.ok(text.uz && text.en && text.ru, id);
    // Uzbek va inglizça matnga kirill harfi adaşib kirmasin
    for (const text of steps.flatMap((s) => s.topics)) assert.doesNotMatch(text.uz + text.en, /[а-яё]/i, id);
    for (const track of steps.flatMap((s) => s.tracks)) assert.ok(known.has(track), `${id}: ${track}`);
  }
});

test('roadmaps: every certificate is described, and none is left unused', () => {
  const used = new Set(roadmaps.flatMap((r) => r.certs));
  assert.deepEqual([...used].filter((name) => !certs[name]), []);
  assert.deepEqual(Object.keys(certs).filter((name) => !used.has(name)), []);
  for (const { can } of Object.values(certs)) assert.ok(can.uz && can.en && can.ru);
});

test('roadmaps: every field has learning resources', () => {
  assert.deepEqual(Object.keys(resources), roadmaps.map((r) => r.id));
  for (const list of Object.values(resources)) assert.ok(list.length >= 2);
});
