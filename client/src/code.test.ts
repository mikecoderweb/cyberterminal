import assert from 'node:assert/strict';
import { test } from 'node:test';
import { copyable, parse, tokens } from './code';
import { docs } from './content/docs';

test('copy takes commands only, not explanations or terminal output', () => {
  assert.equal(copyable(parse('nmap 10.0.0.5\n\nPORT   STATE SERVICE\n22/tcp open  ssh')), 'nmap 10.0.0.5');
  assert.equal(copyable(parse('Zaif kod:\nbox.innerHTML = comment;')), 'box.innerHTML = comment;');
});

test('highlighting never changes the text', () => {
  for (const { example } of Object.values(docs))
    for (const line of example.split('\n')) assert.equal(tokens(line).map((t) => t.text).join(''), line);
});
