import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sectionsOf } from '../game';
import { docs } from './docs';
import { levels } from './recruit';

test('every guide belongs to a real topic, section or lesson', () => {
  for (const key of Object.keys(docs)) {
    const [os, id] = key.includes('/') ? key.split('/') : ['appsec', key];
    const level = levels[os as keyof typeof levels];
    const known = os === 'appsec' || os === 'owasp' ? level.lessons.some((l) => l.id === id) : sectionsOf(os as 'linux').some((s) => s.id === id);
    assert.ok(known, key);
  }
});
