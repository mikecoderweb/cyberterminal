import assert from 'node:assert/strict';
import test from 'node:test';
import { ROUND, questions, shuffle } from './quiz';

test('quiz: every question is complete in all languages and has a valid answer', () => {
  assert.ok(questions.length >= ROUND);
  assert.equal(new Set(questions.map((q) => q.id)).size, questions.length);
  for (const q of questions) {
    for (const lang of ['uz', 'en', 'ru'] as const) {
      assert.ok(q.q[lang].length > 5, `${q.id} ${lang}`);
      for (const option of q.options) assert.ok(typeof option === 'string' ? option.length : option[lang].length, `${q.id} option ${lang}`);
    }
    assert.equal(q.options.length, 4, q.id);
    assert.ok(q.answer >= 0 && q.answer < 4, q.id);
  }
});

test('quiz: shuffle keeps every item', () => {
  const list = [1, 2, 3, 4, 5, 6];
  assert.deepEqual(shuffle(list).sort(), list);
});
