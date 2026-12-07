import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createShell, execute } from './shell';

const run = (shell: ReturnType<typeof createShell>, ...lines: string[]) => lines.map((l) => execute(shell, l)).at(-1)!;

test('git needs a repository, and init/add/commit/log/status work end to end', () => {
  const s = createShell({}, 'git');
  assert.match(run(s, 'git status').output, /not a git repository/);
  run(s, 'git init');
  run(s, 'echo hi > a.txt');
  assert.match(run(s, 'git status').output, /Untracked files:[\s\S]*a\.txt/);
  assert.equal(run(s, 'git commit -m x').ok, false);
  run(s, 'git add a.txt');
  assert.match(run(s, 'git status').output, /new file:\s+a\.txt/);
  assert.match(run(s, 'git commit -m "first one"').output, /root-commit.*first one/);
  assert.match(run(s, 'git status').output, /working tree clean/);
  assert.match(run(s, 'git log --oneline').output, /\(HEAD -> main\) first one/);
  run(s, 'echo more >> a.txt');
  assert.match(run(s, 'git diff').output, /\+more/);
  assert.match(run(s, 'git commit -am second').output, /second/);
  assert.equal(run(s, 'git log --oneline').output.split('\n').length, 2);
});

test('branches switch files, fast-forward and conflicting merges behave like git', () => {
  const s = createShell({}, 'git');
  run(s, 'git init', 'echo base > f.txt', 'git add .', 'git commit -m base');
  run(s, 'git switch -c topic', 'echo topic > f.txt', 'echo extra > g.txt', 'git add .', 'git commit -m topic');
  run(s, 'git switch main');
  assert.equal(run(s, 'cat f.txt').output, 'base');
  assert.equal(run(s, 'cat g.txt').ok, false);
  assert.match(run(s, 'git merge topic').output, /Fast-forward/);
  assert.equal(run(s, 'cat f.txt').output, 'topic');

  run(s, 'git switch -c a', 'echo A > f.txt', 'git commit -am a', 'git switch main', 'echo B > f.txt', 'git commit -am b');
  const merged = run(s, 'git merge a');
  assert.equal(merged.ok, false);
  assert.match(merged.output, /CONFLICT/);
  assert.match(run(s, 'cat f.txt').output, /<<<<<<< HEAD\nB\n=======\nA\n>>>>>>> a/);
  assert.match(run(s, 'git commit -m nope').output, /unmerged/);
  run(s, 'echo AB > f.txt', 'git add f.txt');
  assert.match(run(s, 'git commit -m merged').output, /merged/);
  assert.match(run(s, 'git log').output, /Merge:/);
});

test('switching with local changes is refused and unknown subcommands fail', () => {
  const s = createShell({}, 'git');
  run(s, 'git init', 'echo 1 > f.txt', 'git add .', 'git commit -m one', 'git switch -c other', 'echo 2 > f.txt', 'git commit -am two', 'git switch main', 'echo dirty > f.txt');
  assert.match(run(s, 'git switch other').output, /would be overwritten/);
  assert.match(run(s, 'git frobnicate').output, /not a git command/);
});
