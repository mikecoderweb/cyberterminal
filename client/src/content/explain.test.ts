import assert from 'node:assert/strict';
import { test } from 'node:test';
import { explain, tokens } from './explain';
import { levels } from './recruit';
import { solutions } from './solutions';
import { systems } from '../systems';

test('quotes stay together and operators are separate parts', () => {
  assert.deepEqual(tokens('grep "a b" x.log | wc -l'), ['grep', '"a b"', 'x.log', '|', 'wc', '-l']);
});

test('combined flags are explained letter by letter', () => {
  const [, flag] = explain(['tar -czf logs.tar.gz logs'], { command: 'tar', what: { uz: 'a', en: 'b', ru: 'c' } });
  assert.equal(flag.part, '-czf');
  assert.match(flag.text.en, /Create.*gzip.*file name/);
});

test('every lesson has a breakdown of its answer in three languages', () => {
  for (const { id } of systems)
    for (const lesson of levels[id].lessons) {
      const parts = explain(solutions[id][lesson.id], lesson);
      assert.ok(parts.length, `${id} ${lesson.id}`);
      for (const p of parts) assert.ok(p.part && p.text.uz && p.text.en && p.text.ru, `${id} ${lesson.id} ${p.part}`);
    }
});
