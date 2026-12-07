import assert from 'node:assert/strict';
import { test } from 'node:test';
import { keyPair, sshFolder } from './ssh';
import { createShell, execute } from './shell';

const [priv, pub] = keyPair('deploy');
const lab = () => createShell(sshFolder({
  servers: [
    { name: 'web', ip: '10.1.0.5', user: 'deploy', keys: [pub.trim()], files: { '~/flag.txt': 'CT{ssh_ok}\n' } },
    { name: 'old', ip: '10.1.0.6', user: 'agent', keys: [], passwordLogin: true, port: 2222 },
  ],
  loose: ['~/.ssh/loose_key'],
}, { '.ssh': { deploy_key: priv, 'deploy_key.pub': pub, loose_key: priv } }), 'ssh');
const out = (s: ReturnType<typeof lab>, line: string) => execute(s, line).output;

test('keygen creates a 600 private and 644 public key, never overwrites', () => {
  const s = lab();
  assert.match(out(s, 'ssh-keygen -t ed25519 -C me@laptop'), /Your public key has been saved in \/home\/agent\/\.ssh\/id_ed25519\.pub/);
  assert.match(out(s, 'ls -l ~/.ssh'), /-rw-------.*id_ed25519\n/);
  assert.match(out(s, 'cat ~/.ssh/id_ed25519.pub'), /^ssh-ed25519 AAAA\S+ me@laptop$/);
  assert.match(out(s, 'ssh-keygen -lf ~/.ssh/id_ed25519.pub'), /^256 SHA256:\S+ me@laptop \(ED25519\)$/);
  assert.equal(execute(s, 'ssh-keygen -t ed25519').ok, false);
});

test('first connection asks about the host key, then logs in with the right key', () => {
  const s = lab();
  chmod600(s);
  const ask = out(s, 'ssh -i ~/.ssh/deploy_key deploy@10.1.0.5');
  assert.match(ask, /Are you sure you want to continue connecting/);
  assert.match(out(s, 'yes'), /Permanently added/);
  assert.ok(s.session);
  assert.equal(out(s, 'whoami'), 'deploy');
  assert.equal(out(s, 'cat flag.txt'), 'CT{ssh_ok}');
  assert.match(out(s, 'exit'), /logout/);
  assert.equal(s.session, undefined);
  assert.equal(out(s, 'ssh -i ~/.ssh/deploy_key deploy@web cat flag.txt'), 'CT{ssh_ok}');
  assert.match(out(s, 'cat ~/.ssh/known_hosts'), /^10\.1\.0\.5 ssh-ed25519/);
});

function chmod600(s: ReturnType<typeof lab>) {
  execute(s, 'chmod 600 ~/.ssh/deploy_key');
}

test('loose key is refused until chmod 600; wrong user, port and unknown host fail', () => {
  const s = lab();
  execute(s, 'ssh -i ~/.ssh/loose_key deploy@10.1.0.5');
  execute(s, 'yes');
  const refused = out(s, 'ssh -i ~/.ssh/loose_key deploy@10.1.0.5 ls');
  assert.match(refused, /UNPROTECTED PRIVATE KEY FILE/);
  assert.match(refused, /Permission denied \(publickey\)/);
  execute(s, 'chmod 600 ~/.ssh/loose_key');
  assert.equal(out(s, 'ssh -i ~/.ssh/loose_key deploy@10.1.0.5 ls').includes('flag.txt'), true);
  assert.match(out(s, 'ssh -i ~/.ssh/loose_key root@10.1.0.5 ls'), /Permission denied/);
  assert.match(out(s, 'ssh -p 2222 deploy@10.1.0.5 ls'), /Connection refused/);
  assert.match(out(s, 'ssh deploy@nowhere ls'), /Could not resolve hostname/);
});

test('ssh-copy-id, config alias, scp', () => {
  const s = lab();
  execute(s, 'ssh-keygen -t ed25519 -f ~/.ssh/mykey');
  execute(s, 'ssh -i ~/.ssh/mykey -p 2222 agent@10.1.0.6 ls');
  assert.match(out(s, 'yes'), /Permission denied/);
  assert.match(out(s, 'ssh-copy-id -i ~/.ssh/mykey.pub agent@10.1.0.6'), /Number of key\(s\) added: 1/);
  assert.match(out(s, 'ssh-copy-id -i ~/.ssh/mykey.pub agent@10.1.0.6'), /already exist/);
  execute(s, 'echo "Host old" > ~/.ssh/config');
  execute(s, 'echo "  HostName 10.1.0.6" >> ~/.ssh/config');
  execute(s, 'echo "  User agent" >> ~/.ssh/config');
  execute(s, 'echo "  Port 2222" >> ~/.ssh/config');
  execute(s, 'echo "  IdentityFile ~/.ssh/mykey" >> ~/.ssh/config');
  assert.match(out(s, 'ssh old ls'), /welcome\.txt/);
  execute(s, 'echo hi > note.txt');
  assert.match(out(s, 'scp note.txt old:'), /100%/);
  assert.equal(out(s, 'ssh old cat note.txt'), 'hi');
  execute(s, 'scp old:welcome.txt got.txt');
  assert.equal(out(s, 'cat got.txt'), 'Welcome to old');
});
