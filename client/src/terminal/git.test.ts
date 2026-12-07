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

const repoWith = (files: Record<string, string>, ...lines: string[]) => {
  const s = createShell(files, 'git');
  for (const line of ['git init', 'git add .', 'git commit -m base', ...lines]) execute(s, line);
  return s;
};
const out = (s: ReturnType<typeof createShell>, line: string) => execute(s, line).output;

test('.gitignore hides files from status and add', () => {
  const s = repoWith({ 'a.txt': '1\n' }, 'echo debug > debug.log', 'echo "*.log" > .gitignore');
  const status = out(s, 'git status');
  assert.ok(!status.includes('debug.log') && status.includes('.gitignore'));
  assert.match(out(s, 'git add debug.log'), /ignored/);
  run(s, 'git add .');
  assert.ok(!out(s, 'git status').includes('debug.log'));
});

test('stash saves and restores changes; tag names commits', () => {
  const s = repoWith({ 'a.txt': '1\n' }, 'echo 2 >> a.txt');
  assert.match(out(s, 'git stash'), /Saved working directory/);
  assert.equal(out(s, 'cat a.txt'), '1');
  assert.match(out(s, 'git stash list'), /stash@\{0\}: WIP on main/);
  assert.match(out(s, 'git stash pop'), /modified:\s+a\.txt/);
  assert.equal(out(s, 'cat a.txt'), '1\n2');
  assert.equal(out(s, 'git stash list'), '');
  assert.match(out(s, 'git stash pop'), /No stash entries/);
  run(s, 'git commit -am two');
  run(s, 'git tag v1.0');
  assert.equal(out(s, 'git tag'), 'v1.0');
  assert.match(out(s, 'git log --oneline'), /\(HEAD -> main, tag: v1\.0\) two/);
  assert.match(out(s, 'git tag v1.0'), /already exists/);
});

test('revert and cherry-pick create new commits', () => {
  const s = repoWith({ 'a.txt': '1\n' }, 'echo 2 > a.txt', 'git commit -am change');
  assert.match(out(s, 'git revert HEAD'), /Revert "change"/);
  assert.equal(out(s, 'cat a.txt'), '1');
  run(s, 'git switch -c feature', 'echo logo > logo.txt', 'git add .', 'git commit -m "Add logo"');
  run(s, 'git switch main');
  assert.match(out(s, 'git cherry-pick feature'), /Add logo/);
  assert.equal(out(s, 'cat logo.txt'), 'logo');
  assert.match(out(s, 'git cherry-pick feature'), /already in your history/);
});

test('rebase replays commits linearly', () => {
  const s = repoWith({ 'a.txt': '1\n' }, 'git switch -c feature', 'echo f > f.txt', 'git add .', 'git commit -m feat', 'git switch main', 'echo m > m.txt', 'git add .', 'git commit -m main-work', 'git switch feature');
  assert.match(out(s, 'git rebase main'), /Successfully rebased/);
  const log = out(s, 'git log --oneline').split('\n');
  assert.equal(log.length, 3);
  assert.match(log[0], /feat/);
  assert.match(log[1], /main-work/);
  assert.equal(out(s, 'ls').split(/\s+/).sort().join(' '), 'a.txt f.txt m.txt');
});

test('clone, remote, push, fetch and pull against the simulated server', () => {
  const s = createShell({}, 'git');
  assert.match(out(s, 'git clone https://github.com/cyberterminal/nope.git'), /not found/);
  assert.match(out(s, 'git clone https://github.com/cyberterminal/demo.git'), /Cloning into 'demo'/);
  run(s, 'cd demo');
  assert.equal(out(s, 'ls').split(/\s+/).sort().join(' '), 'README.md config.txt login.txt');
  assert.match(out(s, 'git status'), /up to date with 'origin\/main'/);
  assert.match(out(s, 'git remote -v'), /origin\thttps:\/\/github.com\/cyberterminal\/demo.git \(push\)/);
  run(s, 'echo x > new.txt', 'git add .', 'git commit -m "Add new"');
  assert.match(out(s, 'git status'), /ahead of 'origin\/main' by 1 commit/);
  assert.match(out(s, 'git push'), /main -> main/);
  assert.match(out(s, 'git status'), /up to date/);
  assert.equal(out(s, 'git push'), 'Everything up-to-date');
  assert.equal(out(s, 'git pull'), 'Already up to date.');
});

test('push is rejected when the server is ahead; pull then push fixes it', () => {
  const s = createShell(gitFolderForTest(), 'git');
  assert.match(out(s, 'git status'), /ahead of 'origin\/main' by 1 commit/);
  const rejected = execute(s, 'git push');
  assert.equal(rejected.ok, false);
  assert.match(rejected.output, /rejected.*fetch first/);
  assert.match(out(s, 'git pull'), /Merge made|Fast-forward/);
  assert.match(out(s, 'git push'), /main -> main/);
  assert.match(out(s, 'git log --oneline'), /Merge branch 'origin\/main'/);
  assert.equal(out(s, 'cat remote.txt'), 'from teammate');
});

test('fetch brings the server state without touching files; first push to a new remote', () => {
  const s = createShell(gitFolderForTest(), 'git');
  assert.match(out(s, 'git fetch'), /origin\/main/);
  assert.match(out(s, 'git status'), /diverged/);
  assert.equal(out(s, 'ls').includes('remote.txt'), false);
  const fresh = repoWith({ 'a.txt': '1\n' }, 'git remote add origin https://example.com/me/app.git');
  assert.match(out(fresh, 'git push -u origin main'), /new branch.*main -> main[\s\S]*set up to track/);
  assert.match(out(createShell({}, 'git'), 'git push'), /fatal: not a git repository/);
  assert.match(out(repoWith({ 'a.txt': '1\n' }), 'git push'), /No configured push destination/);
});

import { gitFolder } from './git';
function gitFolderForTest() {
  return gitFolder({
    history: [{ message: 'base', files: { 'a.txt': '1\n' } }, { message: 'mine', files: { 'a.txt': '1\n', 'mine.txt': 'm\n' } }],
    remote: { pushed: 0, ahead: [{ message: 'teammate', files: { 'a.txt': '1\n', 'remote.txt': 'from teammate' } }] },
  });
}
