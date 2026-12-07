import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createShell } from './shell';
import { runPython } from './python';

const run = (src: string, files: Record<string, string> = {}) => {
  const shell = createShell(files, 'linux');
  return runPython(shell, src, 'script.py');
};
const out = (src: string, files?: Record<string, string>) => {
  const r = run(src, files);
  assert.equal(r.error, undefined, r.error);
  return r.out.trimEnd();
};

test('python: print, arithmetic, floats and strings', () => {
  assert.equal(out('print(1 + 2 * 3)'), '7');
  assert.equal(out('print(7 / 2, 7 // 2, 7 % 3, 2 ** 10)'), '3.5 3 1 1024');
  assert.equal(out('print(4 / 2)'), '2.0');
  assert.equal(out('print("a" + "b", "x" * 3)'), 'ab xxx');
  assert.equal(out('name = "ann"\nprint(f"hi {name.upper()}! {2 + 3} {3.14159:.2f}")'), 'hi ANN! 5 3.14');
});

test('python: control flow, functions and comprehensions', () => {
  const src = `
def fizz(n):
    if n % 15 == 0:
        return "FizzBuzz"
    elif n % 3 == 0:
        return "Fizz"
    return str(n)

for i in range(1, 6):
    print(fizz(i))
total = 0
while total < 10:
    total += 4
print(total, [x * x for x in range(5) if x % 2 == 0])
`;
  assert.equal(out(src), '1\n2\nFizz\n4\n5\n12 [0, 4, 16]');
});

test('python: lists, dicts, tuples, slicing and sorting', () => {
  const src = `
d = {"a": 1, "b": 2}
d["c"] = 3
for k, v in d.items():
    print(k, v)
xs = [3, 1, 2]
xs.append(0)
print(sorted(xs), xs[1:3], xs[-1], len(d), "b" in d)
words = ["bb", "a", "ccc"]
print(sorted(words, key=len, reverse=True))
a, b = 1, 2
print(a, b, (1, 2), [1, "x"])
`;
  assert.equal(out(src), "a 1\nb 2\nc 3\n[0, 1, 2, 3] [1, 2] 0 3 True\n['ccc', 'bb', 'a']\n1 2 (1, 2) [1, 'x']");
});

test('python: files, hashlib, base64 and try/except', () => {
  assert.equal(out('with open("log.txt") as f:\n    for line in f.read().splitlines():\n        print(line.split()[0])', { 'log.txt': '10.0.0.1 ok\n10.0.0.2 fail\n' }), '10.0.0.1\n10.0.0.2');
  assert.equal(out('import hashlib\nprint(hashlib.sha256("hello".encode()).hexdigest())'), '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824');
  assert.equal(out('import base64\nprint(base64.b64decode("Q1R7cHl9").decode())'), 'CT{py}');
  assert.equal(out('try:\n    print(1 / 0)\nexcept ZeroDivisionError:\n    print("nope")'), 'nope');
  assert.equal(out('with open("out.txt", "w") as f:\n    f.write("saved\\n")\nprint(open("out.txt").read())'), 'saved');
});

test('python: errors look like Python errors', () => {
  assert.match(run('print(missing)').error!, /NameError: name 'missing' is not defined/);
  assert.match(run('print("a" + 1)').error!, /TypeError/);
  assert.match(run('x = [1]\nprint(x[5])').error!, /IndexError/);
  assert.match(run('print(1 +)').error!, /SyntaxError/);
  assert.match(run('open("nope.txt")').error!, /FileNotFoundError/);
  assert.match(run('while True:\n    pass').error!, /too many steps/);
});
