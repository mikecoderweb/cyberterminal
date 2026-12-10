import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getNode } from './fs';
import { complete, createShell, execute, type OS, type Shell } from './shell';

const setup = (os: OS = 'linux') => createShell({ docs: { 'a.txt': 'salom\n' }, '.hidden': 'x' }, os);
const run = (shell: Shell, line: string) => execute(shell, line);
const out = (shell: Shell, line: string) => run(shell, line).output.replace(/\x1b\[[\d;]*m/g, '');

test('pwd, cd and ls', () => {
  const shell = setup();
  assert.equal(out(shell, 'pwd'), '/home/agent');
  assert.equal(out(shell, 'ls'), 'docs');
  assert.match(out(shell, 'ls -la'), /\.hidden/);
  run(shell, 'cd docs');
  assert.equal(shell.cwd, '/home/agent/docs');
  run(shell, 'cd ..');
  assert.equal(shell.cwd, '/home/agent');
  assert.equal(run(shell, 'cd nope').ok, false);
  assert.equal(run(shell, 'cat docs/a.txt/').ok, false);
  assert.match(out(shell, 'ls -z'), /invalid option/);
});

test('create, copy, move, remove', () => {
  const shell = setup();
  assert.equal(run(shell, 'mkdir lab').ok, true);
  assert.equal(run(shell, 'mkdir lab').ok, false);
  run(shell, 'mkdir -p a/b/c');
  run(shell, 'touch lab/n.txt');
  run(shell, 'cp docs/a.txt lab/copy.txt');
  assert.equal(out(shell, 'cat lab/copy.txt'), 'salom');
  run(shell, 'mv lab/copy.txt lab/new.txt');
  assert.equal(getNode(shell.root, '/home/agent/lab/copy.txt'), undefined);
  assert.equal(run(shell, 'cp docs d2').ok, false);
  assert.equal(run(shell, 'cp -r docs d2').ok, true);
  assert.equal(run(shell, 'rm lab').ok, false);
  assert.equal(run(shell, 'rm -r lab').ok, true);
});

test('dangerous operations are refused', () => {
  const shell = setup();
  assert.equal(run(shell, 'mv docs docs/inner').ok, false);
  assert.equal(run(shell, 'mv docs/a.txt docs/a.txt').ok, false);
  assert.equal(run(shell, 'mv docs/a.txt missing/').ok, false);
  assert.equal(run(shell, 'rm -rf /').ok, false);
  run(shell, 'cd docs');
  assert.equal(run(shell, 'rm -r ~/docs').ok, false);
  assert.equal(out(shell, 'cat a.txt'), 'salom');
});

test('quotes, redirects and unknown input', () => {
  const shell = setup();
  run(shell, 'echo "a > b" > f.txt');
  run(shell, 'echo -n x >> f.txt');
  assert.equal(out(shell, 'cat f.txt'), 'a > b\nx');
  // Ochiq qo'shtirnoq: terminal davomini kutadi, Ctrl-C bekor qiladi
  assert.equal(run(shell, 'echo "open').more, true);
  assert.ok(shell.session?.continuation);
  assert.equal(run(shell, '\x03').ok, false);
  assert.equal(shell.session, undefined);
  assert.equal(out(shell, 'constructor'), 'bash: constructor: command not found');
  assert.equal(run(shell, 'man toString').ok, false);
  assert.equal(run(shell, 'mkdir __proto__').ok, true);
  assert.equal(run(shell, '| ls').ok, false);
});

test('pipes, chaining, globs and variables', () => {
  const shell = setup();
  assert.equal(out(shell, 'cat /var/log/auth.log | grep Failed | wc -l'), '2');
  assert.equal(out(shell, 'grep -c root /var/log/auth.log'), '2');
  assert.equal(out(shell, 'cd nope && echo no; echo yes'), 'bash: cd: nope: No such file or directory'.replace('bash: ', '') + '\nyes');
  assert.equal(out(shell, 'cd docs || echo no'), '');
  assert.equal(out(shell, 'echo *.txt'), 'a.txt');
  assert.equal(out(shell, "echo '*.txt' $USER"), '*.txt agent');
  assert.equal(out(shell, 'find ~ -name "*.txt"'), '/home/agent/docs/a.txt');
  assert.equal(out(shell, 'echo hi | base64'), 'aGkK');
  assert.equal(out(shell, 'echo aGkK | base64 -d'), 'hi');
});

test('permissions and processes', () => {
  const shell = setup();
  run(shell, 'chmod 000 docs/a.txt');
  assert.match(out(shell, 'cat docs/a.txt'), /Permission denied/);
  run(shell, 'chmod u+r docs/a.txt');
  assert.match(out(shell, 'ls -l docs'), /-r--------/);
  assert.match(out(shell, 'ps aux | grep xmrig'), /1337/);
  assert.equal(run(shell, 'kill -9 1337').ok, true);
  assert.equal(run(shell, 'ps aux | grep xmrig').ok, false);
});

test('macOS flavour', () => {
  const shell = setup('macos');
  assert.equal(out(shell, 'pwd'), '/Users/agent');
  assert.equal(out(shell, 'apt update'), 'zsh: command not found: apt');
  run(shell, 'echo secret | pbcopy');
  assert.equal(out(shell, 'pbpaste'), 'secret');
});

test('Windows CMD', () => {
  const shell = setup('windows');
  assert.equal(out(shell, 'cd'), 'C:\\Users\\agent');
  assert.match(out(shell, 'ls'), /not recognized/);
  assert.match(out(shell, 'DIR'), /<DIR> +docs/);
  run(shell, 'CD Docs');
  assert.equal(shell.cwd, '/Users/agent/docs');
  run(shell, 'cd..');
  assert.equal(out(shell, 'type docs\\a.txt'), 'salom');
  run(shell, 'md lab\\deep');
  run(shell, 'copy docs\\a.txt lab\\b.txt');
  run(shell, 'ren lab\\b.txt c.txt');
  assert.equal(out(shell, 'type C:\\Users\\agent\\lab\\c.txt'), 'salom');
  assert.equal(run(shell, 'rd lab').ok, false);
  assert.equal(run(shell, 'rd /s /q lab').ok, true);
  run(shell, 'attrib +h docs');
  assert.doesNotMatch(out(shell, 'dir'), /docs/);
  assert.match(out(shell, 'dir /a'), /docs/);
  assert.match(out(shell, 'echo %USERNAME%'), /agent/);
  assert.match(out(shell, 'tasklist | findstr miner'), /1337/);
  assert.equal(run(shell, 'taskkill /PID 1337 /F').ok, true);
  assert.equal(run(shell, 'rd /s /q C:\\').ok, false);
});

test('tab completion', () => {
  const shell = setup();
  assert.equal(complete(shell, 'mkd'), 'mkdir ');
  assert.equal(complete(shell, 'cd do'), 'cd docs/');
  assert.equal(complete(shell, 'cat docs/a'), 'cat docs/a.txt ');
  assert.equal(complete(setup('windows'), 'type DOCS\\a'), 'type DOCS\\a.txt ');
});

test('root-only actions need sudo', () => {
  const shell = setup();
  for (const line of ['cat /etc/shadow', 'echo x >> /etc/passwd', 'rm /etc/hosts', 'touch /etc/new', 'chmod 777 /etc/shadow', 'useradd eve', 'ufw enable', 'cp /etc/shadow s'])
    assert.equal(run(shell, line).ok, false, line);
  assert.equal(run(shell, 'sudo useradd eve').ok, true);
  assert.match(out(shell, 'cat /etc/passwd'), /^eve:/m);
  assert.equal(run(shell, 'sudo userdel eve').ok, true);
  assert.doesNotMatch(out(shell, 'cat /etc/passwd'), /eve/);
});

test('links and setuid', () => {
  const shell = setup();
  run(shell, 'ln -s docs/a.txt s');
  run(shell, 'ln docs/a.txt h');
  run(shell, 'echo more >> s');
  assert.equal(out(shell, 'cat h'), 'salom\nmore');
  assert.match(out(shell, 'ls -l'), /s -> docs\/a\.txt/);
  run(shell, 'rm s');
  assert.equal(out(shell, 'cat docs/a.txt'), 'salom\nmore');
  run(shell, 'ln -s loop loop');
  assert.equal(run(shell, 'cat loop').ok, false);
  run(shell, 'chmod u+s h');
  assert.match(out(shell, 'ls -l h'), /-rwS/);
});

test('clear and cls clean the screen in every terminal, in any letter case', () => {
  for (const os of ['linux', 'macos', 'windows', 'powershell'] as const)
    for (const line of ['clear', 'cls', 'Clear', ' CLS ']) assert.equal(execute(createShell({}, os), line).clear, true, `${os} ${line}`);
});
