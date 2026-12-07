import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createShell, execute } from './shell';

const sh = () => createShell({ 'log.txt': 'ERROR disk full\nINFO started\nerror: retry 3\nuser bob@mail.uz paid 120\nuser ann@site.org paid 45\ncall +998 90 123 45 67\n', 'w.txt': 'cat\nconcat\ncat dog\n' }, 'regex');
const out = (s: ReturnType<typeof sh>, line: string) => execute(s, line).output;

test('grep: BRE, ERE, classes, -o, -w, -x, -i, -c, -v', () => {
  const s = sh();
  assert.equal(out(s, "grep '^ERROR' log.txt"), 'ERROR disk full');
  assert.equal(out(s, "grep -i 'error' log.txt"), 'ERROR disk full\nerror: retry 3');
  assert.equal(out(s, "grep -c 'user' log.txt"), '2');
  assert.equal(out(s, "grep 'r.try' log.txt"), 'error: retry 3');
  assert.equal(out(s, "grep 'retry [0-9]' log.txt"), 'error: retry 3');
  assert.equal(out(s, "grep -E 'paid [0-9]+$' log.txt").split('\n').length, 2);
  assert.equal(out(s, "grep 'a+' w.txt"), '');
  assert.equal(out(s, "grep 'a\\+t' w.txt").split('\n').length, 3);
  assert.equal(out(s, "grep -E 'INFO|ERROR' log.txt"), 'ERROR disk full\nINFO started');
  assert.equal(out(s, "grep -oE '[a-z]+@[a-z.]+' log.txt"), 'bob@mail.uz\nann@site.org');
  assert.equal(out(s, "grep -w 'cat' w.txt"), 'cat\ncat dog');
  assert.equal(out(s, "grep -x 'cat' w.txt"), 'cat');
  assert.equal(out(s, "grep -oP '\\d+$' log.txt"), '3\n120\n45\n67');
  assert.equal(out(s, "grep -E '^[[:upper:]]+ ' log.txt"), 'ERROR disk full\nINFO started');
  assert.equal(out(s, "grep -vE 'user|call' log.txt").split('\n').length, 3);
  assert.equal(execute(s, 'grep nothing log.txt').ok, false);
  assert.match(execute(s, "grep -E '(a' log.txt").output, /Unmatched/);
  assert.match(execute(s, "grep -E '(a+)+$' log.txt").output, /too complex/);
});

test('sed: substitute with groups, delete, print, in place', () => {
  const s = sh();
  assert.equal(out(s, "sed -E 's/([a-z]+)@([a-z.]+)/\\2 (\\1)/' log.txt").includes('mail.uz (bob)'), true);
  assert.equal(out(s, "echo hello | sed 's/l/L/g'"), 'heLLo');
  assert.equal(out(s, "echo hello | sed 's/l/L/'"), 'heLlo');
  assert.equal(out(s, "echo abc | sed 's/b/[&]/'"), 'a[b]c');
  assert.equal(out(s, "sed '/^INFO/d' w.txt").split('\n').length, 3);
  assert.equal(out(s, "sed -n '/cat/p' w.txt"), 'cat\nconcat\ncat dog');
  assert.equal(out(s, "sed -n '2p' w.txt"), 'concat');
  execute(s, "sed -i -E 's/[0-9]+/N/g' log.txt");
  assert.match(out(s, 'cat log.txt'), /paid N\n/);
});
