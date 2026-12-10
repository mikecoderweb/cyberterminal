import assert from 'node:assert/strict';
import test from 'node:test';
import { teamFor, teamQuestions } from './teamQuiz';
import { teams } from './teams';

test('team quiz: complete in all languages, one team per answer', () => {
  for (const { q, answers } of teamQuestions) {
    assert.equal(answers.length, 4);
    assert.equal(new Set(answers.map((a) => a.team)).size, 4, q.en);
    for (const lang of ['uz', 'en', 'ru'] as const) assert.ok(q[lang] && answers.every((a) => a.text[lang]), q.en);
  }
});

test('team quiz: every offered team can win', () => {
  for (const team of new Set(teamQuestions.flatMap((q) => q.answers.map((a) => a.team)))) {
    assert.ok(teams.some((t) => t.id === team));
    const picked = teamQuestions.map((q) => (q.answers.find((a) => a.team === team) ?? q.answers[0]).team);
    assert.equal(teamFor(picked), team);
  }
});
