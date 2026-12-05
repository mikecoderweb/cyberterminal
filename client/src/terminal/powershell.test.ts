import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { sha256 } from './sha256';
import { createShell, execute, promptText } from './shell';

test('sha256 matches node', () => {
  for (const text of ['', 'abc', 'MZ build 7\n', 'x'.repeat(55), 'x'.repeat(56), 'x'.repeat(200), 'salom — привет'])
    assert.equal(sha256(text), createHash('sha256').update(text).digest('hex'), String(text.length));
});

test('powershell: case-insensitive cmdlets, aliases, $env and quotes', () => {
  const s = createShell({}, 'powershell');
  const run = (line: string) => execute(s, line);
  assert.equal(promptText(s), 'PS C:\\Users\\agent> ');
  assert.equal(run('write-output $env:USERNAME').output, 'agent');
  assert.equal(run("echo '$env:USERNAME'").output, '$env:USERNAME');
  run("SET-CONTENT 'my file.txt' -Value 'a b'");
  assert.equal(run('cat "my file.txt"').output, 'a b');
  assert.equal(run('Get-Nothing').ok, false);
  assert.equal(run('Stop-Process -Id 4').ok, false);
  assert.equal(run('Select-String -Pattern (a+)+$ -Path "my file.txt"').ok, false);
});
