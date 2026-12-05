import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createShell, execute, promptText } from './shell';

const run = (shell: ReturnType<typeof createShell>, ...lines: string[]) => lines.map((l) => execute(shell, l)).at(-1)!;

test('nano keeps blank lines, warns on unsaved exit and respects permissions', () => {
  const s = createShell({});
  run(s, 'nano a.txt', 'one', '', 'two', '^O', '^X');
  assert.equal(run(s, 'cat a.txt').output, 'one\n\ntwo');
  assert.match(run(s, 'nano a.txt', 'three', '^X').output, /Unsaved/);
  run(s, '^X');
  assert.equal(s.session, undefined);
  assert.equal(run(s, 'cat a.txt').output, 'one\n\ntwo');
  assert.match(run(s, 'nano /etc/hosts', 'x', '^O').output, /Permission denied/);
  run(s, '^X', '^X');
  run(s, 'sudo nano /etc/hosts', '10.0.0.9 lab', '^O', '^X');
  assert.match(run(s, 'cat /etc/hosts').output, /lab/);
});

test('vim refuses :q with changes; :q! discards', () => {
  const s = createShell({});
  assert.match(run(s, 'vim b.txt', 'i', 'text', '<Esc>', ':q').output, /No write/);
  run(s, ':q!');
  assert.equal(s.session, undefined);
  assert.equal(run(s, 'cat b.txt').ok, false);
});

test('ssh is a separate machine and only the practice server exists', () => {
  const s = createShell({ 'local.txt': 'mine\n' });
  assert.match(run(s, 'ssh agent@google.com').output, /refused/);
  run(s, 'ssh agent@target.local');
  assert.match(promptText(s), /target/);
  assert.equal(run(s, 'cat local.txt').ok, false);
  assert.match(run(s, 'ssh agent@target.local').output, /one hop/);
  run(s, 'exit');
  assert.equal(run(s, 'cat local.txt').output, 'mine');
  run(s, 'scp local.txt agent@target.local:');
  assert.equal(run(s, 'ssh agent@target.local cat local.txt').output, 'mine');
  assert.deepEqual(s.history.filter((l) => l === 'exit'), []);
});
