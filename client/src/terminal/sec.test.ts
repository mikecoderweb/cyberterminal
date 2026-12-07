import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { createShell, execute } from './shell';
import { md5, sha256 } from './sec';

const run = (shell: ReturnType<typeof createShell>, line: string) => execute(shell, line).output.trim();

test('md5 and sha256 match node:crypto', () => {
  for (const text of ['', 'a', 'hello', 'The quick brown fox jumps over the lazy dog', 'x'.repeat(55), 'x'.repeat(56), 'x'.repeat(64), 'x'.repeat(200), 'Salom, dunyo! ö ğ ş']) {
    assert.equal(md5(text), createHash('md5').update(text).digest('hex'), `md5 ${text.length}`);
    assert.equal(sha256(text), createHash('sha256').update(text).digest('hex'), `sha256 ${text.length}`);
  }
});

test('sha256sum, md5sum, pipe, tr and base64', () => {
  const s = createShell({ 'a.txt': 'hello\n' }, 'crypto');
  assert.equal(run(s, 'sha256sum a.txt'), `${createHash('sha256').update('hello\n').digest('hex')}  a.txt`);
  assert.equal(run(s, 'echo hello | md5sum'), `${createHash('md5').update('hello\n').digest('hex')}  -`);
  assert.equal(run(s, "echo Uryyb | tr 'A-Za-z' 'N-ZA-Mn-za-m'"), 'Hello');
  assert.equal(run(s, 'echo SGVsbG8= | base64 -d'), 'Hello');
  assert.match(run(s, 'sha256sum nope.txt'), /No such file/);
});

test('pwcheck and crack', () => {
  const s = createShell({ 'h.txt': `ann:${md5('letmein')}\nbob:${md5('zq!9Vx#2mL')}\ncarl:ab:${md5('abdragon')}\n`, 'w.txt': 'password\nletmein\ndragon\n' }, 'crypto');
  assert.match(run(s, 'pwcheck 123456'), /Strength: weak/);
  assert.match(run(s, 'pwcheck correct-horse-Battery-9!'), /Strength: strong/);
  assert.equal(run(s, 'crack h.txt w.txt'), 'ann:letmein\nbob: not found\ncarl:dragon');
});

test('training web app: recon, XSS, SQL injection, IDOR and headers', () => {
  const s = createShell({}, 'web');
  assert.match(run(s, 'curl http://shop.local/robots.txt'), /Disallow: \/admin-backup/);
  assert.match(run(s, 'curl http://shop.local/admin-backup'), /CT\{r0b0ts_l34k\}/);
  assert.match(run(s, 'curl "http://shop.local/search?q=<b>x</b>"'), /Results for: <b>x<\/b>/);
  assert.match(run(s, 'curl "http://safe.local/search?q=<b>x</b>"'), /&lt;b&gt;x&lt;\/b&gt;/);
  assert.match(run(s, "curl \"http://shop.local/login?user=admin'--&pass=x\""), /Secret: CT\{sql_1nj3ct_0wn3d\}/);
  assert.match(run(s, "curl \"http://shop.local/login?user=x&pass=' OR '1'='1\""), /Welcome, admin/);
  assert.match(run(s, "curl \"http://shop.local/login?user=ann'&pass=x\""), /SQL syntax error/);
  assert.doesNotMatch(run(s, "curl \"http://safe.local/login?user=admin'--&pass=x\""), /Secret/);
  assert.match(run(s, 'curl -H "Authorization: Bearer ann" http://shop.local/api/orders/7'), /CT\{1d0r_f0und\}/);
  assert.match(run(s, 'curl -H "Authorization: Bearer ann" http://safe.local/api/orders/7'), /forbidden/);
  assert.match(run(s, 'curl http://shop.local/api/orders/1'), /missing token/);
  assert.doesNotMatch(run(s, 'curl -I http://shop.local/'), /Content-Security-Policy/);
  assert.match(run(s, 'curl -I http://safe.local/'), /Content-Security-Policy/);
  assert.match(run(s, 'curl http://nowhere.example/'), /Could not resolve host/);
});

test('soc firewall: iptables and ufw block an address', () => {
  const s = createShell({}, 'soc');
  assert.match(run(s, 'iptables -A INPUT -s 1.2.3.4 -j DROP'), /Permission denied/);
  run(s, 'sudo iptables -A INPUT -s 1.2.3.4 -j DROP');
  assert.ok(s.firewall.rules.includes('1.2.3.4 DENY'));
  assert.match(run(s, 'sudo iptables -L'), /DROP\s+all\s+--\s+1\.2\.3\.4/);
  run(s, 'sudo ufw deny from 5.6.7.8');
  assert.ok(s.firewall.rules.includes('5.6.7.8 DENY'));
  run(s, 'sudo ufw limit 22/tcp');
  assert.ok(s.firewall.rules.includes('22/tcp LIMIT'));
});

test('forensics: file, xxd, strings, exiftool', () => {
  const s = createShell({ 'a.jpg': 'MZ\x90\x00 evil\x00\x00key=CT{x}\x01', 'p.png': '\x89PNG\r\nEXIF:Author=Mallory\nEXIF:GPS=41.3,69.2\n', 't.txt': 'plain\n' }, 'forensics');
  assert.equal(run(s, 'file a.jpg'), 'a.jpg: PE32 executable (Windows)');
  assert.match(run(s, 'file p.png t.txt'), /p\.png: PNG image data\nt\.txt: ASCII text/);
  assert.match(run(s, 'xxd a.jpg'), /^00000000: 4d5a 9000/);
  assert.match(run(s, 'strings a.jpg | grep CT'), /key=CT\{x\}/);
  assert.match(run(s, 'exiftool p.png'), /Author\s+: Mallory/);
  assert.match(run(s, 'file nope'), /No such file/);
});
