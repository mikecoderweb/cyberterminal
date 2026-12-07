import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createShell, execute } from './shell';

const shell = (home = {}, os: 'linux' | 'bash' = 'bash') => createShell(home, os);
const out = (s: ReturnType<typeof shell>, line: string) => execute(s, line).output;

test('o\'zgaruvchilar: bir qatorda yaratish va o\'qish, export farqi', () => {
  const s = shell();
  assert.equal(out(s, 'name=Aziz; echo Hello $name'), 'Hello Aziz');
  assert.equal(out(s, 'printenv name'), '');
  out(s, 'export name');
  assert.equal(out(s, 'printenv name'), 'Aziz');
  out(s, 'unset name');
  assert.equal(out(s, 'echo "[$name]"'), '[]');
});

test('$(...) va $((...))', () => {
  const s = shell({ 'a.txt': '1\n', 'b.txt': '2\n', 'c.txt': '3\n' });
  assert.equal(out(s, 'count=$(ls | wc -l); echo $count').trim(), '3');
  assert.equal(out(s, 'price=15; total=$((price * 3 + 1)); echo $total'), '46');
  assert.equal(out(s, 'echo $((10 / 3)) $((10 % 3)) $(( (2 + 3) * 4 ))'), '3 1 20');
  assert.match(out(s, 'echo $((1/0))'), /division by 0/);
  assert.equal(out(s, 'echo "files: $(ls)"').replace(/\s+/g, ' '), 'files: a.txt b.txt c.txt');
});

test('$? va test', () => {
  const s = shell({ 'notes.txt': 'hello\n' });
  assert.equal(out(s, 'grep zzz notes.txt; echo $?'), '1');
  assert.equal(out(s, 'true; echo $?'), '0');
  assert.equal(out(s, '[ -f notes.txt ] && echo yes'), 'yes');
  assert.equal(out(s, '[ -d notes.txt ] || echo no'), 'no');
  assert.equal(out(s, 'n=7; [ $n -gt 5 ] && echo big'), 'big');
  assert.match(out(s, '[ -f notes.txt'), /missing/);
});

test('if / for / while bir qatorda', () => {
  const s = shell({ 'a.txt': '', 'b.txt': '' });
  assert.equal(out(s, 'if [ -f a.txt ]; then echo yes; else echo no; fi'), 'yes');
  assert.equal(out(s, 'if [ -f zzz ]; then echo yes; elif [ -f b.txt ]; then echo b; else echo no; fi'), 'b');
  assert.equal(out(s, 'for f in *.txt; do echo file $f; done'), 'file a.txt\nfile b.txt');
  assert.equal(out(s, 'sum=0; for i in $(seq 1 5); do sum=$((sum + i)); done; echo $sum'), '15');
  assert.equal(out(s, 'i=1; while [ $i -le 3 ]; do echo n$i; i=$((i+1)); done'), 'n1\nn2\nn3');
  assert.equal(out(s, 'for i in 1 2 3 4; do if [ $i -eq 3 ]; then break; fi; echo $i; done'), '1\n2');
  assert.equal(out(s, 'for i in 1 2 3; do if [ $i -eq 2 ]; then continue; fi; echo $i; done'), '1\n3');
});

test('tsikl natijasini faylga yo\'naltirish', () => {
  const s = shell({ a: '', b: '' });
  out(s, 'for f in 1 2; do echo row $f; done > rows.txt');
  assert.equal(out(s, 'cat rows.txt'), 'row 1\nrow 2');
  out(s, 'if true; then echo more; fi >> rows.txt');
  assert.equal(out(s, 'cat rows.txt'), 'row 1\nrow 2\nmore');
});

test('cheksiz tsikl to\'xtatiladi', () => {
  const s = shell();
  assert.match(out(s, 'while true; do echo x; done'), /too many/);
  // keyin terminal ishlashda davom etadi
  assert.equal(out(s, 'echo ok'), 'ok');
});

test('skript fayli: bash, ./, argumentlar, exit kodi va ajratilgan muhit', () => {
  const s = shell({
    'greet.sh': '#!/bin/bash\n# salom\nname=$1\necho "Hello, $name! ($# args)"\nexit 3\n',
    'set.sh': 'LEAK=1\ncd /tmp\n',
    'show.sh': 'echo "g=$GREETING"\n',
  });
  assert.equal(out(s, 'bash greet.sh Aziz'), 'Hello, Aziz! (1 args)');
  assert.equal(out(s, 'bash greet.sh Aziz; echo $?'), 'Hello, Aziz! (1 args)\n3');
  assert.match(out(s, './greet.sh'), /Permission denied/);
  out(s, 'chmod +x greet.sh');
  assert.equal(out(s, './greet.sh Bob'), 'Hello, Bob! (1 args)');
  out(s, 'bash set.sh');
  assert.equal(out(s, 'echo "[$LEAK]"'), '[]');
  assert.equal(out(s, 'pwd'), '/home/agent');
  out(s, 'source set.sh');
  assert.equal(out(s, 'echo "[$LEAK]"'), '[1]');
  out(s, 'cd ~');
  assert.equal(out(s, 'GREETING=hi'), '');
  assert.equal(out(s, 'bash show.sh'), 'g=');
  out(s, 'export GREETING');
  assert.equal(out(s, 'bash show.sh'), 'g=hi');
  assert.match(out(s, 'bash nope.sh'), /No such file/);
  assert.equal(out(s, "bash -c 'echo $0 $1' name arg"), 'name arg');
});

test('funksiyalar, return, local, shift', () => {
  const s = shell();
  assert.equal(out(s, 'greet() { echo "Hi $1"; }; greet Aziz'), 'Hi Aziz');
  assert.equal(out(s, 'add() { echo $(($1 + $2)); }; total=$(add 2 3); echo $total'), '5');
  assert.equal(out(s, 'x=1; f() { local x=2; echo in$x; }; f; echo out$x'), 'in2\nout1');
  assert.equal(out(s, 'check() { return 4; }; check; echo $?'), '4');
  assert.equal(out(s, 'both() { echo $1; shift; echo $1; }; both a b'), 'a\nb');
});

test('skript yaratish echo bilan va xatolar', () => {
  const s = shell();
  out(s, "echo 'for i in 1 2 3; do echo line $i; done' > loop.sh");
  assert.equal(out(s, 'bash loop.sh'), 'line 1\nline 2\nline 3');
  assert.equal(execute(s, 'if true; then echo x').more, true);
  assert.equal(execute(s, 'fi').output, 'x');
  assert.match(out(s, 'fi'), /unexpected token/);
  const rec = shell({ 'r.sh': 'bash r.sh\n' });
  assert.match(out(rec, 'bash r.sh'), /maximum nesting/);
});

test('Linux va macOS da ham ishlaydi, Windows ga tegmaydi', () => {
  assert.equal(out(shell({}, 'linux'), 'x=2; echo $((x*x))'), '4');
  const win = createShell({}, 'windows');
  assert.match(execute(win, 'echo %USERNAME%').output, /agent/);
});

test('ko\'p qatorli kiritish, case, read, ${var:-x}, ${#var} va [[ ]]', () => {
  const s = shell({ 'a.txt': '', 'b.txt': '' });
  assert.equal(execute(s, 'for i in 1 2').more, true);
  assert.equal(execute(s, 'do').more, true);
  assert.equal(execute(s, '  echo n$i').more, true);
  const last = execute(s, 'done');
  assert.equal(last.output, 'n1\nn2');
  assert.equal(last.command, 'for i in 1 2\ndo\n  echo n$i\ndone');
  assert.equal(s.history.at(-1), last.command);
  assert.equal(out(s, 'x=b; case $x in a) echo A;; b|c) echo BC;; *) echo other;; esac'), 'BC');
  assert.equal(out(s, 'case zzz in a*) echo A;; *) echo other;; esac'), 'other');
  assert.equal(execute(s, 'read name').output, '');
  assert.ok(s.session);
  assert.equal(execute(s, 'Aziz Karimov').ok, true);
  assert.equal(out(s, 'echo "[$name]"'), '[Aziz Karimov]');
  assert.equal(out(s, 'echo ${missing:-fallback} ${name:-x} ${#name}'), 'fallback Aziz Karimov 12');
  assert.equal(out(s, '[[ -f a.txt && -f b.txt ]] && echo both'), 'both');
  assert.equal(out(s, '[[ -f a.txt && -f nope ]] || echo notboth'), 'notboth');
  assert.equal(out(s, 'f=report.txt; [[ $f == *.txt ]] && echo text'), 'text');
  const piped = shell({ 'ask.sh': 'read -p "Name? " who\necho "Hi $who"\n' });
  assert.equal(out(piped, 'echo Aziz | bash ask.sh'), 'Hi Aziz');
  assert.equal(out(piped, 'bash ask.sh'), 'Hi ');
});

test('a loop can be piped into another command (done | grep)', () => {
  const s = createShell({}, 'linux');
  const out = execute(s, 'for i in 1 2 3 4; do echo item$i; done | grep 3');
  assert.equal(out.output.trim(), 'item3');
  assert.ok(out.ok);
  assert.equal(execute(s, 'for i in a b c; do echo $i; done | wc -l').output.trim(), '3');
  assert.equal(execute(s, 'ls -a').output.includes('.ct-pipe'), false);
  assert.equal(execute(s, 'if true; then echo yes; fi | grep -c yes').output.trim(), '1');
});
