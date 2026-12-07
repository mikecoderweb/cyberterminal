import { done, fail, type Command, type Reply, type Shell } from './core';
import { dir, file, getNode, resolvePath, type DirNode, type Tree } from './fs';
import { createShell, execute } from './shell';

/**
 * SSH simulyatori. Serverlar uy papkasidagi `.ssh-lab` faylida (JSON): manzil, port, foydalanuvchi,
 * ruxsat etilgan kalitlar va server fayllari. Kalitlar oddiy fayllar: ssh-keygen ularni yaratadi.
 */
export type Server = {
  name: string; ip: string; port?: number; user: string;
  keys: string[]; // authorized_keys: ochiq kalit matnlari (ssh-ed25519 AAAA...)
  files?: Record<string, string>; // '~/flag.txt' kabi yo'llar
  passwordLogin?: boolean; // ssh-copy-id ishlaydi
};
export type SshLab = { servers: Server[]; loose?: string[] };

const STATE = '.ssh-lab';
export const sshFolder = (lab: SshLab, files: Tree = {}): Tree => ({ ...files, [STATE]: JSON.stringify(lab) });

const hash = (text: string, length: number) => {
  let out = '';
  for (let round = 0; out.length < length; round++) {
    let h = 2166136261 ^ (round * 7919);
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    out += (h >>> 0).toString(36);
  }
  return out.slice(0, length);
};
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const b64 = (seed: string, length: number) => [...hash(seed, length)].map((c) => B64[(c.charCodeAt(0) * 7 + length) % 64]).join('');

const HEAD = '-----BEGIN OPENSSH PRIVATE KEY-----';
const TAIL = '-----END OPENSSH PRIVATE KEY-----';
const privateOf = (seed: string) => `${HEAD}\n${[0, 1, 2].map((i) => b64(`${seed}${i}`, 64)).join('\n')}\n${TAIL}\n`;
/** Ochiq kalit bo'lagi shaxsiy kalit matnidan olinadi: shu tufayli juftlik doim mos keladi */
const pubBody = (priv: string) => `AAAAC3NzaC1lZDI1NTE5AAAAI${b64(priv, 43)}`;
export const publicOf = (priv: string, comment: string) => `ssh-ed25519 ${pubBody(priv)}${comment ? ` ${comment}` : ''}`;
const fingerprint = (pub: string) => `SHA256:${b64(pub.split(' ')[1] ?? pub, 43)}`;

/** Mashq uchun tayyor kalit juftligi: [shaxsiy matn, ochiq matn] */
export const keyPair = (seed: string, comment = 'agent@cyber'): [string, string] => {
  const priv = privateOf(seed);
  return [priv, `${publicOf(priv, comment)}\n`];
};

const loadLab = (shell: Shell): SshLab => {
  const node = getNode(shell.root, `${shell.home}/${STATE}`);
  if (node?.type === 'file') {
    try {
      return JSON.parse(node.content) as SshLab;
    } catch {
      /* buzilgan */
    }
  }
  return { servers: [] };
};
export const labOf = loadLab;
const saveLab = (shell: Shell, lab: SshLab) => {
  const node = getNode(shell.root, `${shell.home}/${STATE}`);
  if (node?.type === 'file') node.content = JSON.stringify(lab);
};

const abs = (shell: Shell, path: string) => resolvePath(shell.cwd, path, shell.home);

function mkdirs(shell: Shell, path: string, mode = 0o755): DirNode {
  let node = shell.root;
  for (const part of path.split('/').filter(Boolean)) {
    let next = node.children.get(part);
    if (next?.type !== 'dir') {
      next = dir();
      next.mode = mode;
      node.children.set(part, next);
    }
    node = next;
  }
  return node;
}
function put(shell: Shell, path: string, content: string, mode: number) {
  const slash = path.lastIndexOf('/');
  const parent = mkdirs(shell, path.slice(0, slash) || '/', path.includes('/.ssh/') ? 0o700 : 0o755);
  parent.children.set(path.slice(slash + 1), file(content, mode));
}
const readFile = (shell: Shell, path: string) => {
  const node = getNode(shell.root, path);
  return node?.type === 'file' ? node : undefined;
};

// ---------- ssh-keygen ----------

function keygen(shell: Shell, args: string[]): Reply {
  let type = 'ed25519';
  let path: string | undefined;
  let comment = 'agent@cyber';
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-t') type = args[++i];
    else if (args[i] === '-f') path = args[++i];
    else if (args[i] === '-C') comment = args[++i];
    else if (args[i] === '-N') i++;
  }
  const cluster = args.findIndex((a) => /^-[a-zA-Z]*l[a-zA-Z]*$/.test(a));
  if (cluster >= 0) {
    const target = args[cluster + 1];
    const node = target ? readFile(shell, abs(shell, target)) : undefined;
    if (!node) return fail(`${target ?? ''}: No such file or directory`);
    const line = node.content.trim();
    if (!line.startsWith('ssh-')) return fail(`${target} is not a public key file.`);
    return done(`256 ${fingerprint(line)} ${line.split(' ')[2] ?? 'no comment'} (ED25519)`);
  }
  if (!['ed25519', 'rsa', 'ecdsa'].includes(type)) return fail(`unknown key type ${type}`);
  const target = abs(shell, path ?? `${shell.home}/.ssh/id_${type}`);
  if (getNode(shell.root, target)) return fail(`${target} already exists.\nOverwrite (y/n)? (the simulator never overwrites keys: pick another name with -f)`);
  const priv = privateOf(`${target}${comment}${type}`);
  put(shell, target, priv, 0o600);
  const pub = publicOf(priv, comment);
  put(shell, `${target}.pub`, `${pub}\n`, 0o644);
  return done([
    `Generating public/private ${type} key pair.`,
    `Your identification has been saved in ${target}`,
    `Your public key has been saved in ${target}.pub`,
    'The key fingerprint is:',
    `${fingerprint(pub)} ${comment}`,
  ].join('\n'));
}

// ---------- ulanish ----------

type Target = { user: string; host: string; port: number; identities: string[] };

/** ~/.ssh/config dagi Host bloklarini o'qiydi */
function fromConfig(shell: Shell, alias: string): Partial<{ host: string; user: string; port: number; identity: string }> | undefined {
  const node = readFile(shell, `${shell.home}/.ssh/config`);
  if (!node) return undefined;
  let current = false;
  let found = false;
  const out: Partial<{ host: string; user: string; port: number; identity: string }> = {};
  for (const raw of node.content.split('\n')) {
    const [key, ...rest] = raw.trim().split(/\s+/);
    const value = rest.join(' ');
    if (!key) continue;
    if (key.toLowerCase() === 'host') {
      current = value.split(/\s+/).includes(alias);
      found ||= current;
    } else if (current) {
      const k = key.toLowerCase();
      if (k === 'hostname') out.host = value;
      else if (k === 'user') out.user = value;
      else if (k === 'port') out.port = Number(value);
      else if (k === 'identityfile') out.identity = value;
    }
  }
  return found ? out : undefined;
}

function parseTarget(shell: Shell, args: string[]): { target?: Target; rest: string[]; error?: string } {
  const identities: string[] = [];
  let port: number | undefined;
  const plain: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-i') identities.push(args[++i]);
    else if (args[i] === '-p') port = Number(args[++i]);
    else if (args[i] === '-o' || args[i] === '-l') i++;
    else if (args[i].startsWith('-')) continue;
    else plain.push(args[i]);
  }
  const [spec, ...rest] = plain;
  if (!spec) return { rest, error: 'usage: ssh [-i identity] [-p port] [user@]host [command]' };
  let user = spec.includes('@') ? spec.slice(0, spec.indexOf('@')) : undefined;
  let host = spec.includes('@') ? spec.slice(spec.indexOf('@') + 1) : spec;
  const config = fromConfig(shell, host);
  if (config) {
    host = config.host ?? host;
    user ??= config.user;
    port ??= config.port;
    if (config.identity) identities.push(config.identity);
  }
  return { target: { user: user ?? 'agent', host, port: port ?? 22, identities }, rest };
}

const tooOpen = (shell: Shell, lab: SshLab, path: string) => {
  const node = readFile(shell, path)!;
  if (node.mode === 0o644) return (lab.loose ?? []).some((p) => abs(shell, p) === path);
  return (node.mode & 0o077) !== 0;
};

type Auth = { ok: true; server: Server } | { ok: false; message: string };

function authenticate(shell: Shell, target: Target, lab: SshLab): Auth {
  const server = lab.servers.find((s) => s.name === target.host || s.ip === target.host);
  if (!server) return { ok: false, message: `ssh: Could not resolve hostname ${target.host}: Name or service not known` };
  if ((server.port ?? 22) !== target.port) return { ok: false, message: `ssh: connect to host ${target.host} port ${target.port}: Connection refused` };
  const candidates = target.identities.length
    ? target.identities.map((p) => abs(shell, p))
    : ['id_ed25519', 'id_rsa', 'id_ecdsa'].map((n) => `${shell.home}/.ssh/${n}`).filter((p) => readFile(shell, p));
  const warnings: string[] = [];
  let usable = false;
  for (const path of candidates) {
    const node = readFile(shell, path);
    if (!node) {
      if (target.identities.length) warnings.push(`Warning: Identity file ${path} not accessible: No such file or directory.`);
      continue;
    }
    if (tooOpen(shell, lab, path)) {
      warnings.push(`@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@\n@         WARNING: UNPROTECTED PRIVATE KEY FILE!          @\n@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@\nPermissions ${(node.mode & 0o777).toString(8).padStart(4, '0')} for '${path}' are too open.\nIt is required that your private key files are NOT accessible by others.\nThis private key will be ignored.`);
      continue;
    }
    const body = pubBody(node.content);
    if (server.user !== target.user) continue;
    if (server.keys.some((k) => k.split(' ')[1] === body)) {
      usable = true;
      break;
    }
  }
  if (!usable) return { ok: false, message: `${warnings.join('\n')}${warnings.length ? '\n' : ''}${target.user}@${target.host}: Permission denied (publickey).` };
  return { ok: true, server };
}

const fingerOf = (server: Server) => `SHA256:${b64(server.ip + server.name, 43)}`;
const knownPath = (shell: Shell) => `${shell.home}/.ssh/known_hosts`;
const isKnown = (shell: Shell, server: Server) => !!readFile(shell, knownPath(shell))?.content.split('\n').some((l) => l.startsWith(`${server.ip} `) || l.startsWith(`${server.name} `));
const learn = (shell: Shell, server: Server) => {
  const old = readFile(shell, knownPath(shell))?.content ?? '';
  put(shell, knownPath(shell), `${old}${server.ip} ssh-ed25519 ${b64(server.ip, 68)}\n`, 0o644);
};

function remote(server: Server, user: string): Shell {
  const inner = createShell({}, 'linux');
  inner.cwd = '/home/agent';
  for (const [path, content] of Object.entries({ [`~/welcome.txt`]: `Welcome to ${server.name}\n`, '~/.ssh/authorized_keys': `${server.keys.join('\n')}\n`, ...(server.files ?? {}) })) {
    const full = path.replace(/^~/, '/home/agent');
    put(inner, full, content, 0o644);
  }
  void user;
  return inner;
}

function remoteLine(inner: Shell, server: Server, line: string): Reply {
  const word = line.trim().split(/\s+/)[0];
  if (word === 'hostname') return done(server.name);
  if (word === 'whoami') return done(server.user);
  const result = execute(inner, line);
  return { out: result.output || undefined, ok: result.ok, clear: result.clear };
}

function sshCmd(shell: Shell, args: string[]): Reply {
  const lab = loadLab(shell);
  const { target, rest, error } = parseTarget(shell, args);
  if (error || !target) return fail(error!);
  const command = rest.join(' ');
  const connect = (): Reply => {
    const auth = authenticate(shell, target, lab);
    if (!auth.ok) return { err: auth.message, ok: false, code: 255 };
    const { server } = auth;
    const inner = remote(server, target.user);
    if (command) return remoteLine(inner, server, command);
    shell.session = {
      prompt: () => `${server.user}@${server.name}:${inner.cwd === '/home/agent' ? '~' : inner.cwd}$ `,
      input: (line) => {
        const text = line.trim();
        if (text === 'exit' || text === 'logout' || text === '\x04') {
          shell.session = undefined;
          return done('logout\nConnection to ' + server.name + ' closed.');
        }
        return remoteLine(inner, server, text);
      },
    };
    return done(`Welcome to ${server.name} (Ubuntu 22.04.4 LTS)\nLast login: Sat Dec  6 21:45:02 2026 from 10.0.0.2`);
  };
  const server = lab.servers.find((s) => s.name === target.host || s.ip === target.host);
  if (server && (server.port ?? 22) === target.port && !isKnown(shell, server)) {
    const question = `The authenticity of host '${target.host} (${server.ip})' can't be established.\nED25519 key fingerprint is ${fingerOf(server)}.\nThis key is not known by any other names.\nAre you sure you want to continue connecting (yes/no/[fingerprint])?`;
    shell.session = {
      prompt: () => '',
      input: (line) => {
        shell.session = undefined;
        if (line.trim() !== 'yes') return { err: 'Host key verification failed.', ok: false, code: 255 };
        learn(shell, server);
        const reply = connect();
        return { ...reply, out: [`Warning: Permanently added '${target.host}' (ED25519) to the list of known hosts.`, reply.out].filter(Boolean).join('\n') };
      },
    };
    return done(question);
  }
  return connect();
}

function copyId(shell: Shell, args: string[]): Reply {
  const lab = loadLab(shell);
  let keyPath = `${shell.home}/.ssh/id_ed25519.pub`;
  const plain: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-i') keyPath = abs(shell, args[++i]);
    else if (args[i] === '-p') i++;
    else if (!args[i].startsWith('-')) plain.push(args[i]);
  }
  const spec = plain[0];
  if (!spec) return fail('usage: ssh-copy-id [-i identity_file] [user@]hostname');
  const key = readFile(shell, keyPath);
  if (!key) return fail(`/usr/bin/ssh-copy-id: ERROR: No identities found`);
  const user = spec.includes('@') ? spec.slice(0, spec.indexOf('@')) : 'agent';
  const host = spec.includes('@') ? spec.slice(spec.indexOf('@') + 1) : spec;
  const server = lab.servers.find((s) => s.name === host || s.ip === host);
  if (!server) return fail(`ssh: Could not resolve hostname ${host}: Name or service not known`);
  if (!server.passwordLogin || server.user !== user) return fail(`${user}@${host}: Permission denied (publickey).`);
  const line = key.content.trim();
  if (server.keys.some((k) => k.split(' ')[1] === line.split(' ')[1])) return done(`/usr/bin/ssh-copy-id: INFO: All keys were skipped because they already exist on the remote system.`);
  server.keys.push(line);
  saveLab(shell, lab);
  return done(`Number of key(s) added: 1\n\nNow try logging into the machine, with:   "ssh '${user}@${host}'"\nand check to make sure that only the key(s) you wanted were added.`);
}

function scp(shell: Shell, args: string[]): Reply {
  const lab = loadLab(shell);
  const identities: string[] = [];
  let port: number | undefined;
  const plain: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-i') identities.push(args[++i]);
    else if (args[i] === '-P') port = Number(args[++i]);
    else if (!args[i].startsWith('-')) plain.push(args[i]);
  }
  if (plain.length !== 2) return fail('usage: scp [-i identity] [-P port] source target');
  const [from, to] = plain;
  const remoteSpec = [from, to].find((p) => p.includes(':'));
  if (!remoteSpec) return fail('scp: one side must be user@host:path');
  const [who, remotePath] = [remoteSpec.slice(0, remoteSpec.indexOf(':')), remoteSpec.slice(remoteSpec.indexOf(':') + 1)];
  const parsed = parseTarget(shell, [...(identities.length ? ['-i', identities[0]] : []), ...(port ? ['-p', String(port)] : []), who]);
  if (!parsed.target) return fail('scp: bad target');
  const auth = authenticate(shell, parsed.target, lab);
  if (!auth.ok) return { err: auth.message.replace(/^ssh:/, 'scp:'), ok: false, code: 1 };
  const inner = remote(auth.server, parsed.target.user);
  const upload = remoteSpec === to;
  if (upload) {
    const source = readFile(shell, abs(shell, from));
    if (!source) return fail(`scp: ${from}: No such file or directory`);
    const name = remotePath || from.split('/').pop()!;
    (auth.server.files ??= {})[`~/${name.replace(/^~\//, '')}`] = source.content;
    saveLab(shell, lab);
    return done(`${from.split('/').pop()}                                  100%  ${source.content.length}     1.2KB/s   00:00`);
  }
  const full = remotePath.replace(/^~/, '/home/agent').startsWith('/') ? remotePath.replace(/^~/, '/home/agent') : `/home/agent/${remotePath}`;
  const node = readFile(inner, full);
  if (!node) return fail(`scp: ${remotePath}: No such file or directory`);
  let dest = abs(shell, to);
  const existing = getNode(shell.root, dest);
  if (existing?.type === 'dir') dest = `${dest}/${full.split('/').pop()}`;
  put(shell, dest, node.content, 0o644);
  return done(`${full.split('/').pop()}                                  100%  ${node.content.length}     1.2KB/s   00:00`);
}

export const ssh: Record<string, Command> = {
  ssh: { help: 'remote shell: ssh [-i key] [-p port] user@host [command]', run: ({ shell, args }) => sshCmd(shell, args) },
  'ssh-keygen': { help: 'make a key pair: ssh-keygen -t ed25519 [-f file] [-C comment]', run: ({ shell, args }) => keygen(shell, args) },
  'ssh-copy-id': { help: 'install your public key on a server', run: ({ shell, args }) => copyId(shell, args) },
  scp: { help: 'copy files over ssh: scp file user@host:path', run: ({ shell, args }) => scp(shell, args) },
};
