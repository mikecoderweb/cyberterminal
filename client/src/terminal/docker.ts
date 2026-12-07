import { MAX_TEXT, done, fail, type Command, type Reply, type Shell } from './core';
import { dir, file, getNode, type DirNode, type Tree } from './fs';
import { createShell, execute } from './shell';

/**
 * Docker simulyatori. Holat (image'lar, konteynerlar, tarmoq, hajmlar) uy papkasidagi
 * `.docker/state` faylida (JSON): mashqning boshlang'ich holati va server tekshiruvi oddiy fayllar bilan ishlaydi.
 * Konteyner ichidagi buyruqlar alohida kichik Linux qobig'ida bajariladi.
 */
export type Image = { requires?: string[]; repo: string; tag: string; id: string; size: string; seq: number; kind: Kind; port?: number; files: Record<string, string>; cmd?: string; env: string[]; base: string };
export type Container = {
  id: string; name: string; image: string; command: string; status: 'running' | 'exited'; code: number;
  ports: string[]; env: string[]; volumes: string[]; logs: string[]; seq: number; network?: string; project?: string;
};
export type State = { seq: number; images: Image[]; containers: Container[]; volumes: string[]; networks: string[] };
type Kind = 'hello' | 'tool' | 'daemon';

const STATE = '.docker/state';

type Entry = { size: string; kind: Kind; port?: number; os?: string; web?: string; logs?: string[]; command?: string };
const WELCOME = '<!DOCTYPE html>\n<html>\n<head><title>Welcome to nginx!</title></head>\n<body>\n<h1>Welcome to nginx!</h1>\n<p>If you see this page, the nginx web server is successfully installed and working.</p>\n</body>\n</html>';
const HELLO = '\nHello from Docker!\nThis message shows that your installation appears to be working correctly.\n\nTo generate this message, Docker took the following steps:\n 1. The Docker client contacted the Docker daemon.\n 2. The Docker daemon pulled the "hello-world" image from the Docker Hub.\n 3. The Docker daemon created a new container from that image.\n 4. The Docker daemon streamed that output to the Docker client, which sent it to your terminal.';

/** Docker Hub'da bor deb hisoblanadigan image'lar */
const HUB: Record<string, Entry> = {
  'hello-world': { size: '13.3kB', kind: 'hello', command: '/hello' },
  alpine: { size: '8.83MB', kind: 'tool', os: 'NAME="Alpine Linux"\nVERSION_ID=3.20.1\nPRETTY_NAME="Alpine Linux v3.20"\n', command: '/bin/sh' },
  ubuntu: { size: '78.1MB', kind: 'tool', os: 'PRETTY_NAME="Ubuntu 22.04.4 LTS"\nNAME="Ubuntu"\nVERSION_ID="22.04"\n', command: '/bin/bash' },
  busybox: { size: '4.26MB', kind: 'tool', os: 'PRETTY_NAME="BusyBox v1.36"\n', command: 'sh' },
  python: { size: '1.02GB', kind: 'tool', os: 'PRETTY_NAME="Debian GNU/Linux 12 (bookworm)"\n', command: 'python3' },
  node: { size: '1.1GB', kind: 'tool', os: 'PRETTY_NAME="Debian GNU/Linux 12 (bookworm)"\n', command: 'docker-entrypoint.s…' },
  nginx: { size: '192MB', kind: 'daemon', port: 80, os: 'PRETTY_NAME="Debian GNU/Linux 12 (bookworm)"\n', web: WELCOME, command: '/docker-entrypoint.…', logs: ['/docker-entrypoint.sh: Configuration complete; ready for start up', 'nginx: worker process started'] },
  redis: { size: '117MB', kind: 'daemon', port: 6379, os: 'PRETTY_NAME="Debian GNU/Linux 12 (bookworm)"\n', command: 'docker-entrypoint.s…', logs: ['* Ready to accept connections tcp'] },
  mysql: { size: '586MB', kind: 'daemon', port: 3306, os: 'PRETTY_NAME="Oracle Linux Server 9"\n', command: 'docker-entrypoint.s…', logs: ['[Server] /usr/sbin/mysqld: ready for connections. Port: 3306'] },
};

const hash = (text: string, length = 12) => {
  let out = '';
  for (let round = 0; out.length < length; round++) {
    let h = 2166136261 ^ round;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    out += (h >>> 0).toString(16).padStart(8, '0');
  }
  return out.slice(0, length);
};

const NAMES = ['quirky_turing', 'happy_hopper', 'brave_curie', 'eager_knuth', 'jolly_lovelace', 'sleepy_ritchie', 'witty_torvalds', 'calm_hamilton', 'bold_kay', 'nifty_perlman'];

export const emptyState = (): State => ({ seq: 0, images: [], containers: [], volumes: [], networks: ['bridge', 'host', 'none'] });

export type DockerSpec = {
  images?: { requires?: string[]; name: string; local?: boolean; files?: Record<string, string>; cmd?: string; env?: string[]; kind?: Kind; port?: number; web?: string; logs?: string[] }[];
  containers?: { project?: string; name: string; image: string; running?: boolean; code?: number; ports?: string[]; env?: string[]; logs?: string[] }[];
  volumes?: string[];
  networks?: string[];
};

/** Mashq uchun tayyor Docker holati: papka tarkibi (`.docker` ichida) */
export function dockerFolder(spec: DockerSpec, files: Tree = {}): Tree {
  const state = emptyState();
  for (const image of spec.images ?? []) addImage(state, image.name, image);
  for (const container of spec.containers ?? []) {
    const image = findImage(state, container.image) ?? addImage(state, container.image);
    const entry = HUB[image.repo];
    state.containers.push({
      id: hash(`c${++state.seq}${container.name}`), name: container.name, image: `${image.repo}:${image.tag}`,
      command: image.cmd ?? entry?.command ?? '/bin/sh', status: container.running === false ? 'exited' : 'running', code: container.code ?? 0,
      ports: container.ports ?? [], env: container.env ?? [], volumes: [], logs: container.logs ?? entry?.logs ?? [], seq: state.seq, project: container.project,
    });
  }
  state.volumes.push(...(spec.volumes ?? []));
  state.networks.push(...(spec.networks ?? []));
  return { ...files, '.docker': { state: JSON.stringify(state) } };
}

// ---------- holat ----------

const load = (shell: Shell): State => {
  const node = getNode(shell.root, `${shell.home}/${STATE}`);
  if (node?.type === 'file') {
    try {
      return JSON.parse(node.content) as State;
    } catch {
      /* buzilgan holat */
    }
  }
  return emptyState();
};
const save = (shell: Shell, state: State) => {
  let folder = getNode(shell.root, `${shell.home}/.docker`);
  if (folder?.type !== 'dir') {
    folder = dir();
    (getNode(shell.root, shell.home) as DirNode).children.set('.docker', folder);
    folder.hidden = true;
  }
  (folder as DirNode).children.set('state', file(JSON.stringify(state)));
};
export const stateOf = load;

const refOf = (text: string) => {
  const [repo, tag = 'latest'] = text.split(/:(?=[^/]*$)/);
  return { repo, tag };
};
const findImage = (state: State, ref: string): Image | undefined => {
  const { repo, tag } = refOf(ref);
  return state.images.find((i) => i.repo === repo && i.tag === tag) ?? state.images.find((i) => i.id.startsWith(ref) && ref.length >= 4);
};
const hub = (repo: string): Entry | undefined => (Object.hasOwn(HUB, repo) ? HUB[repo] : undefined);

function addImage(state: State, name: string, extra: NonNullable<DockerSpec['images']>[number] | Partial<Image> = {}): Image {
  const { repo, tag } = refOf(name);
  const entry = hub(repo);
  const image: Image = {
    repo, tag, id: hash(`img:${repo}:${tag}`), size: (extra as Partial<Image>).size ?? entry?.size ?? '120MB', seq: ++state.seq,
    requires: (extra as Partial<Image>).requires, kind: extra.kind ?? entry?.kind ?? 'tool', port: extra.port ?? entry?.port, files: (extra as Partial<Image>).files ?? {},
    cmd: extra.cmd, env: (extra as Partial<Image>).env ?? [], base: (extra as Partial<Image>).base ?? repo,
  };
  const web = (extra as { web?: string }).web;
  if (web) image.files['/usr/share/nginx/html/index.html'] = web;
  const logs = (extra as { logs?: string[] }).logs;
  if (logs) image.files['/var/log/image.log'] = logs.join('\n');
  state.images.push(image);
  return image;
}

const fullId = (c: Container) => hash(`full${c.id}`, 64).replace(/^.{12}/, c.id);
const find = (state: State, ref: string) => state.containers.find((c) => c.name === ref || c.id.startsWith(ref) && ref.length >= 3);
const ago = (seq: number, now: number) => (now - seq <= 1 ? 'Less than a second ago' : `${(now - seq) * 2} minutes ago`);
const table = (head: string[], rows: string[][]) => {
  const widths = head.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)) + 3);
  return [head, ...rows].map((row) => row.map((cell, i) => (i === row.length - 1 ? cell : cell.padEnd(widths[i]))).join('')).join('\n');
};
const portText = (c: Container, state: State) => {
  const exposed = findImage(state, c.image)?.port;
  if (c.status !== 'running') return '';
  if (c.ports.length) return c.ports.map((p) => { const [h, k] = p.split(':'); return `0.0.0.0:${h}->${k}/tcp`; }).join(', ');
  return exposed ? `${exposed}/tcp` : '';
};
const statusText = (c: Container) => (c.status === 'running' ? 'Up 2 minutes' : `Exited (${c.code}) 1 minute ago`);

// ---------- konteyner ichidagi qobiq ----------

/** Konteyner uchun kichik Linux qobig'i: image fayllari + muhit o'zgaruvchilari */
function innerShell(state: State, c: Container): Shell {
  const inner = createShell({}, 'linux');
  const image = findImage(state, c.image);
  const base = image ? hub(image.base) : undefined;
  inner.cwd = '/';
  inner.env = { HOSTNAME: c.id, PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin', HOME: '/root', ...Object.fromEntries([...(image?.env ?? []), ...c.env].map((e) => [e.slice(0, e.indexOf('=')), e.slice(e.indexOf('=') + 1)])) };
  const files: Record<string, string> = { '/etc/os-release': base?.os ?? 'PRETTY_NAME="Linux"\n', ...(base?.web ? { '/usr/share/nginx/html/index.html': base.web } : {}), ...(image?.files ?? {}) };
  for (const [path, content] of Object.entries(files)) {
    const parts = path.split('/').filter(Boolean);
    let node = inner.root;
    for (const part of parts.slice(0, -1)) {
      let next = node.children.get(part);
      if (next?.type !== 'dir') node.children.set(part, (next = dir()));
      node = next;
    }
    node.children.set(parts[parts.length - 1], { ...file(content, path.endsWith('.sh') ? 0o755 : 0o644), owner: undefined });
  }
  return inner;
}

function innerRun(state: State, c: Container, line: string): Reply {
  const inner = innerShell(state, c);
  const word = line.trim().split(/\s+/)[0];
  if (word === 'whoami') return done('root');
  if (word === 'hostname') return done(c.id);
  if (word === 'id') return done('uid=0(root) gid=0(root) groups=0(root)');
  const result = execute(inner, line);
  return { out: result.output || undefined, ok: result.ok, code: result.ok ? 0 : 127 };
}

function shellSession(shell: Shell, state: State, c: Container): Reply {
  const inner = innerShell(state, c);
  const image = findImage(state, c.image);
  const alpine = image && ['alpine', 'busybox'].includes(image.base);
  shell.session = {
    prompt: () => (alpine ? `${inner.cwd === '/' ? '/' : inner.cwd} # ` : `root@${c.id}:${inner.cwd}# `),
    input: (line) => {
      const text = line.trim();
      if (text === 'exit' || text === '\x04') {
        shell.session = undefined;
        return done();
      }
      const word = text.split(/\s+/)[0];
      if (word === 'whoami') return done('root');
      if (word === 'hostname') return done(c.id);
      const result = execute(inner, text);
      return { out: result.output || undefined, ok: result.ok, clear: result.clear };
    },
  };
  return done();
}

// ---------- buyruqlar ----------

const PULL_DENIED = (name: string) => `Error response from daemon: pull access denied for ${name}, repository does not exist or may require 'docker login': denied: requested access to the resource is denied`;

function pull(state: State, name: string): { image?: Image; out: string; err?: string } {
  const { repo, tag } = refOf(name);
  const existing = findImage(state, name);
  if (existing) return { image: existing, out: `${tag}: Pulling from library/${repo}\nDigest: sha256:${hash(repo, 64)}\nStatus: Image is up to date for ${repo}:${tag}` };
  const entry = hub(repo);
  if (!entry || !/^[\w.-]+$/.test(tag)) return { err: PULL_DENIED(name), out: '' };
  const image = addImage(state, `${repo}:${tag}`);
  return { image, out: `${tag}: Pulling from library/${repo}\nDigest: sha256:${hash(repo, 64)}\nStatus: Downloaded newer image for ${repo}:${tag}\ndocker.io/library/${repo}:${tag}` };
}

type RunOptions = { detach: boolean; interactive: boolean; remove: boolean; name?: string; ports: string[]; env: string[]; volumes: string[]; network?: string; rest: string[]; project?: string };

function parseRun(args: string[]): RunOptions | string {
  const o: RunOptions = { detach: false, interactive: false, remove: false, ports: [], env: [], volumes: [], rest: [] };
  let i = 0;
  for (; i < args.length; i++) {
    const a = args[i];
    if (!a.startsWith('-')) break;
    if (a === '-d' || a === '--detach') o.detach = true;
    else if (a === '--rm') o.remove = true;
    else if (/^-[it]+$/.test(a)) o.interactive ||= a.includes('i') || a.includes('t');
    else if (a === '--name') o.name = args[++i];
    else if (a.startsWith('--name=')) o.name = a.slice(7);
    else if (a === '-p' || a === '--publish') o.ports.push(args[++i]);
    else if (a === '-e' || a === '--env') o.env.push(args[++i]);
    else if (a === '-v' || a === '--volume') o.volumes.push(args[++i]);
    else if (a === '--network') o.network = args[++i];
    else return `unknown flag: ${a}\nSee 'docker run --help'.`;
  }
  o.rest = args.slice(i);
  if (o.ports.some((p) => !/^(\d+:)?\d+$/.test(p ?? ''))) return `invalid containerPort: ${o.ports.find((p) => !/^(\d+:)?\d+$/.test(p ?? ''))}`;
  if (o.env.some((e) => !e || !/^\w+(=.*)?$/.test(e))) return 'invalid env';
  return o;
}

function createContainer(shell: Shell, state: State, image: Image, o: RunOptions, interactiveOk: boolean): { out?: string; err?: string; ok: boolean; container?: Container } {
  const entry = hub(image.base);
  const name = o.name ?? NAMES[state.seq % NAMES.length];
  if (o.name && !/^[a-zA-Z0-9][\w.-]+$/.test(o.name)) return { err: `docker: Error response from daemon: Invalid container name (${o.name}), only [a-zA-Z0-9][a-zA-Z0-9_.-] are allowed`, ok: false };
  const clash = state.containers.find((c) => c.name === name);
  if (clash) return { err: `docker: Error response from daemon: Conflict. The container name "/${name}" is already in use by container "${fullId(clash)}". You have to remove (or rename) that container to be able to reuse that name.`, ok: false };
  const ports = o.ports.map((p) => (p.includes(':') ? p : `${p}:${p}`));
  for (const p of ports) {
    const host = p.split(':')[0];
    if (state.containers.some((c) => c.status === 'running' && c.ports.some((q) => q.split(':')[0] === host)))
      return { err: `docker: Error response from daemon: driver failed programming external connectivity on endpoint ${name}: Bind for 0.0.0.0:${host} failed: port is already allocated.`, ok: false };
  }
  const command = o.rest.join(' ');
  const container: Container = {
    id: hash(`c${++state.seq}${name}`), name, image: `${image.repo}:${image.tag}`, command: command || image.cmd || entry?.command || '/bin/sh',
    status: 'exited', code: 0, ports, env: [...image.env, ...o.env], volumes: o.volumes, logs: [], seq: state.seq, network: o.network, project: o.project,
  };
  let out: string | undefined;
  let ok = true;
  if (image.kind === 'hello') {
    container.logs = HELLO.split('\n');
    out = HELLO;
  } else if (image.kind === 'daemon' && !command && image.requires?.some((name) => !container.env.some((e) => e.startsWith(`${name}=`)))) {
    const missing = image.requires.find((name) => !container.env.some((e) => e.startsWith(`${name}=`)))!;
    container.code = 1;
    container.logs = ['starting service...', `fatal: missing required environment variable ${missing}`];
  } else if (image.kind === 'daemon' && !command) {
    const needsPassword = image.base === 'mysql' && !container.env.some((e) => e.startsWith('MYSQL_ROOT_PASSWORD=') || e.startsWith('MYSQL_ALLOW_EMPTY_PASSWORD='));
    if (needsPassword) {
      container.status = 'exited';
      container.code = 1;
      container.logs = ['[Entrypoint] MySQL Docker Image 8.0', '2026-12-07 [ERROR] [Entrypoint]: Database is uninitialized and password option is not specified', '    You need to specify one of the following as an environment variable:', '    - MYSQL_ROOT_PASSWORD', '    - MYSQL_ALLOW_EMPTY_PASSWORD', '    - MYSQL_RANDOM_ROOT_PASSWORD'];
    } else {
      container.status = 'running';
      container.logs = [...(entry?.logs ?? []), ...(image.files['/var/log/image.log'] ? image.files['/var/log/image.log'].split('\n') : [])];
    }
  } else if (command && /^(sleep|tail -f|ping)\b/.test(command)) {
    container.status = 'running';
  } else if (command) {
    const reply = innerRun(state, container, command);
    container.code = reply.ok === false ? (reply.code ?? 1) : 0;
    out = reply.out;
    container.logs = reply.out ? reply.out.split('\n') : [];
    ok = reply.ok !== false;
    if (!ok && !reply.out) out = `docker: Error response from daemon: failed to create task for container: exec: "${command.split(' ')[0]}": executable file not found in $PATH`;
  } else if (image.kind === 'tool' && image.cmd) {
    const reply = innerRun(state, container, image.cmd);
    container.logs = reply.out ? reply.out.split('\n') : [];
    out = reply.out;
    container.code = reply.ok === false ? 1 : 0;
  } else if (image.kind === 'daemon') {
    container.status = 'running';
  }
  if (o.interactive && interactiveOk && !command && image.kind !== 'daemon' && image.kind !== 'hello') container.status = 'running';
  if (o.remove && container.status === 'exited') return { out: o.detach ? undefined : out, ok, container: undefined };
  state.containers.push(container);
  void shell;
  return { out: o.detach ? fullId(container) : out, ok, container };
}

function runCmd(shell: Shell, args: string[]): Reply {
  const o = parseRun(args);
  if (typeof o === 'string') return fail(`docker: ${o}`);
  const ref = o.rest.shift();
  if (o.interactive && /^(sh|bash|ash|\/bin\/sh|\/bin\/bash)$/.test(o.rest.join(' '))) o.rest = [];
  if (!ref) return fail('docker: "docker run" requires at least 1 argument.\nSee \'docker run --help\'.');
  const state = load(shell);
  const lines: string[] = [];
  let image = findImage(state, ref);
  if (!image) {
    const { repo, tag } = refOf(ref);
    const result = pull(state, ref);
    if (result.err) return fail(`Unable to find image '${repo}:${tag}' locally\ndocker: ${result.err}`);
    image = result.image!;
    lines.push(`Unable to find image '${repo}:${tag}' locally`, result.out);
  }
  const made = createContainer(shell, state, image, o, true);
  if (made.err) return { err: made.err, ok: false };
  if (made.out) lines.push(made.out);
  save(shell, state);
  if (o.interactive && made.container && !o.detach && !o.rest.length) {
    const reply = shellSession(shell, state, made.container);
    const container = made.container;
    const original = shell.session!.input;
    shell.session!.input = (line) => {
      const result = original(line);
      if (!shell.session) {
        const fresh = load(shell);
        const mine = fresh.containers.find((c) => c.id === container.id);
        if (mine) mine.status = 'exited';
        fresh.containers = o.remove ? fresh.containers.filter((c) => c.id !== container.id) : fresh.containers;
        save(shell, fresh);
      }
      return result;
    };
    return { ...reply, out: lines.join('\n') || undefined };
  }
  return { out: lines.join('\n') || undefined, ok: made.ok, code: made.ok ? 0 : 1 };
}

function psCmd(shell: Shell, args: string[]): Reply {
  const state = load(shell);
  const all = args.some((a) => /^-[a-z]*a/.test(a) && !a.startsWith('--')) || args.includes('--all');
  const quiet = args.some((a) => /^-[a-z]*q/.test(a));
  const list = state.containers.filter((c) => all || c.status === 'running').sort((a, b) => b.seq - a.seq);
  if (quiet) return done(list.map((c) => c.id).join('\n'));
  const cut = (text: string) => `"${text.length > 20 ? text.slice(0, 19) + '…' : text}"`;
  return done(table(['CONTAINER ID', 'IMAGE', 'COMMAND', 'CREATED', 'STATUS', 'PORTS', 'NAMES'], list.map((c) => [c.id, c.image.replace(':latest', ''), cut(c.command), ago(c.seq, state.seq), statusText(c), portText(c, state), c.name])));
}

function imagesCmd(shell: Shell): Reply {
  const state = load(shell);
  return done(table(['REPOSITORY', 'TAG', 'IMAGE ID', 'CREATED', 'SIZE'], [...state.images].sort((a, b) => b.seq - a.seq).map((i) => [i.repo, i.tag, i.id, ago(i.seq, state.seq), i.size])));
}

function each(state: State, refs: string[], action: (c: Container) => string | undefined, label: string): Reply {
  if (!refs.length) return fail(`"docker ${label}" requires at least 1 argument.\nSee 'docker ${label} --help'.`);
  const out: string[] = [];
  const errors: string[] = [];
  for (const ref of refs) {
    const container = find(state, ref);
    if (!container) errors.push(`Error response from daemon: No such container: ${ref}`);
    else {
      const problem = action(container);
      if (problem) errors.push(problem);
      else out.push(ref);
    }
  }
  return { out: out.join('\n') || undefined, err: errors.join('\n') || undefined, ok: !errors.length };
}

const stopCmd = (shell: Shell, args: string[]): Reply => {
  const state = load(shell);
  const reply = each(state, args.filter((a) => !a.startsWith('-') && !/^\d+$/.test(a)), (c) => {
    c.status = 'exited';
    c.code = 137;
    return undefined;
  }, 'stop');
  save(shell, state);
  return reply;
};

function startCmd(shell: Shell, args: string[], restart = false): Reply {
  const state = load(shell);
  const reply = each(state, args.filter((a) => !a.startsWith('-')), (c) => {
    const image = findImage(state, c.image);
    if (c.status === 'exited' && c.code !== 0 && image?.base === 'mysql' && !c.env.some((e) => e.startsWith('MYSQL_ROOT_PASSWORD='))) {
      return `Error response from daemon: ${c.name} exited immediately: the container is missing MYSQL_ROOT_PASSWORD (recreate it with -e)`;
    }
    for (const p of c.ports) {
      const host = p.split(':')[0];
      if (c.status !== 'running' && state.containers.some((o) => o !== c && o.status === 'running' && o.ports.some((q) => q.split(':')[0] === host)))
        return `Error response from daemon: driver failed programming external connectivity on endpoint ${c.name}: Bind for 0.0.0.0:${host} failed: port is already allocated.`;
    }
    const missing = image?.requires?.find((name) => !c.env.some((e) => e.startsWith(`${name}=`)));
    if (missing) return `Error response from daemon: ${c.name} exited immediately: missing required environment variable ${missing} (recreate the container with -e)`;
    c.status = 'running';
    c.code = 0;
    return undefined;
  }, restart ? 'restart' : 'start');
  save(shell, state);
  return reply;
}

function rmCmd(shell: Shell, args: string[]): Reply {
  const state = load(shell);
  const force = args.some((a) => /^-[a-z]*f/.test(a) || a === '--force');
  const reply = each(state, args.filter((a) => !a.startsWith('-')), (c) => {
    if (c.status === 'running' && !force) return `Error response from daemon: cannot remove container "/${c.name}": container is running: stop the container before removing or force remove`;
    state.containers = state.containers.filter((o) => o !== c);
    return undefined;
  }, 'rm');
  save(shell, state);
  return reply;
}

function rmiCmd(shell: Shell, args: string[]): Reply {
  const state = load(shell);
  const force = args.some((a) => /^-[a-z]*f/.test(a) || a === '--force');
  const refs = args.filter((a) => !a.startsWith('-'));
  if (!refs.length) return fail('"docker rmi" requires at least 1 argument.\nSee \'docker rmi --help\'.');
  const out: string[] = [];
  const errors: string[] = [];
  for (const ref of refs) {
    const image = findImage(state, ref);
    if (!image) {
      errors.push(`Error response from daemon: No such image: ${ref}`);
      continue;
    }
    const users = state.containers.filter((c) => c.image === `${image.repo}:${image.tag}`);
    if (users.length && !force) {
      errors.push(`Error response from daemon: conflict: unable to remove repository reference "${ref}" (must force) - container ${users[0].id} is using its image`);
      continue;
    }
    state.containers = state.containers.filter((c) => !users.includes(c));
    state.images = state.images.filter((i) => i !== image);
    out.push(`Untagged: ${image.repo}:${image.tag}`, `Deleted: sha256:${hash(image.id, 64)}`);
  }
  save(shell, state);
  return { out: out.join('\n') || undefined, err: errors.join('\n') || undefined, ok: !errors.length };
}

function logsCmd(shell: Shell, args: string[]): Reply {
  const state = load(shell);
  const ref = args.filter((a) => !a.startsWith('-') && !/^\d+$/.test(a))[0];
  if (!ref) return fail('"docker logs" requires exactly 1 argument.\nSee \'docker logs --help\'.');
  const container = find(state, ref);
  if (!container) return fail(`Error response from daemon: No such container: ${ref}`);
  const tail = args.indexOf('--tail') >= 0 ? Number(args[args.indexOf('--tail') + 1]) : undefined;
  const lines = tail !== undefined && Number.isFinite(tail) ? container.logs.slice(-tail) : container.logs;
  return done(lines.join('\n') || undefined);
}

function execCmd(shell: Shell, args: string[]): Reply {
  const state = load(shell);
  const interactive = args.some((a) => /^-[it]+$/.test(a));
  const flags: string[] = [];
  let i = 0;
  for (; i < args.length && args[i].startsWith('-'); i++) {
    flags.push(args[i]);
    if (args[i] === '-e' || args[i] === '-w' || args[i] === '-u') i++;
  }
  const ref = args[i];
  const command = args.slice(i + 1).join(' ');
  if (!ref || !command) return fail('"docker exec" requires at least 2 arguments.\nSee \'docker exec --help\'.');
  const container = find(state, ref);
  if (!container) return fail(`Error response from daemon: No such container: ${ref}`);
  if (container.status !== 'running') return fail(`Error response from daemon: container ${fullId(container)} is not running`);
  if (/^(sh|bash|\/bin\/sh|\/bin\/bash)$/.test(command) && interactive) return shellSession(shell, state, container);
  const reply = innerRun(state, container, command);
  if (reply.ok === false && !reply.out) return { err: `OCI runtime exec failed: exec failed: unable to start container process: exec: "${command.split(' ')[0]}": executable file not found in $PATH: unknown`, ok: false, code: 126 };
  return reply;
}

function inspectCmd(shell: Shell, args: string[]): Reply {
  const state = load(shell);
  const refs = args.filter((a) => !a.startsWith('-'));
  if (!refs.length) return fail('"docker inspect" requires at least 1 argument.\nSee \'docker inspect --help\'.');
  const out: unknown[] = [];
  const errors: string[] = [];
  for (const ref of refs) {
    const c = find(state, ref);
    const image = c ? undefined : findImage(state, ref);
    if (c) {
      out.push({
        Id: fullId(c), Name: `/${c.name}`, State: { Status: c.status, Running: c.status === 'running', ExitCode: c.code },
        Config: { Image: c.image, Env: c.env, Cmd: c.command.split(' ') },
        NetworkSettings: { Ports: Object.fromEntries(c.ports.map((p) => [`${p.split(':')[1]}/tcp`, [{ HostIp: '0.0.0.0', HostPort: p.split(':')[0] }]])) },
        Mounts: c.volumes.map((v) => ({ Source: v.split(':')[0], Destination: v.split(':')[1] })),
      });
    } else if (image) out.push({ Id: `sha256:${hash(image.id, 64)}`, RepoTags: [`${image.repo}:${image.tag}`], Size: image.size });
    else errors.push(`Error: No such object: ${ref}`);
  }
  return { out: out.length ? JSON.stringify(out, null, 4) : undefined, err: errors.join('\n') || undefined, ok: !errors.length };
}

/** Dockerfile'dan image yasaydi */
function buildCmd(shell: Shell, args: string[]): Reply {
  const state = load(shell);
  let tag: string | undefined;
  let context = '.';
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-t' || args[i] === '--tag') tag = args[++i];
    else if (!args[i].startsWith('-')) context = args[i];
  }
  const base = getNode(shell.root, context === '.' ? shell.cwd : context.startsWith('/') ? context : `${shell.cwd}/${context}`);
  const dockerfile = base?.type === 'dir' ? base.children.get('Dockerfile') : undefined;
  if (dockerfile?.type !== 'file') return fail('ERROR: failed to solve: failed to read dockerfile: open Dockerfile: no such file or directory');
  const steps = dockerfile.content.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  if (!steps.length || !/^FROM\s/i.test(steps[0])) return fail('ERROR: failed to solve: dockerfile parse error: file with no instructions');
  const from = steps[0].split(/\s+/)[1];
  let parent = findImage(state, from);
  if (!parent) {
    const { repo, tag: t } = refOf(from);
    if (!hub(repo)) return fail(`ERROR: failed to solve: ${from}: failed to resolve source metadata for docker.io/library/${repo}:${t}: pull access denied, repository does not exist or may require authorization`);
    parent = pull(state, from).image!;
  }
  const files: Record<string, string> = { ...parent.files };
  const env = [...parent.env];
  let cmd = parent.cmd;
  let workdir = '/';
  const lines: string[] = [];
  const total = steps.length;
  for (const [n, step] of steps.entries()) {
    const [instruction, ...rest] = step.split(/\s+/);
    const body = rest.join(' ');
    const at = (word: string) => ` => [${n + 1}/${total}] ${word}`;
    switch (instruction.toUpperCase()) {
      case 'FROM':
        lines.push(at(`FROM docker.io/library/${from.includes(':') ? from : `${from}:latest`}`));
        break;
      case 'WORKDIR':
        workdir = body.startsWith('/') ? body : `${workdir.replace(/\/$/, '')}/${body}`;
        lines.push(at(`WORKDIR ${workdir}`));
        break;
      case 'COPY':
      case 'ADD': {
        const [src, dst = '.'] = rest;
        const node = src && base?.type === 'dir' ? base.children.get(src) : undefined;
        if (node?.type !== 'file') return fail(`ERROR: failed to solve: failed to compute cache key: "/${src ?? ''}" not found: not found`);
        const target = dst === '.' || dst.endsWith('/') ? `${dst === '.' ? workdir : dst}/${src}`.replace(/\/+/g, '/') : dst.startsWith('/') ? dst : `${workdir}/${dst}`.replace(/\/+/g, '/');
        files[target] = node.content;
        lines.push(at(`COPY ${src} ${dst}`));
        break;
      }
      case 'RUN':
        lines.push(at(`RUN ${body}`));
        if (/^chmod \+x /.test(body)) files[body.split(/\s+/)[2].startsWith('/') ? body.split(/\s+/)[2] : `${workdir}/${body.split(/\s+/)[2]}`.replace(/\/+/g, '/')] ??= '';
        break;
      case 'ENV':
        env.push(body.includes('=') ? body : body.replace(/\s+/, '='));
        lines.push(at(`ENV ${body}`));
        break;
      case 'EXPOSE':
        lines.push(at(`EXPOSE ${body}`));
        break;
      case 'CMD':
      case 'ENTRYPOINT': {
        let text = body;
        if (text.startsWith('[')) {
          try {
            text = (JSON.parse(text) as string[]).join(' ');
          } catch {
            return fail('ERROR: failed to solve: dockerfile parse error: CMD must be valid JSON');
          }
        }
        cmd = text;
        lines.push(at(`CMD ${body}`));
        break;
      }
      default:
        return fail(`ERROR: failed to solve: dockerfile parse error on line ${n + 1}: unknown instruction: ${instruction}`);
    }
  }
  const name = tag ?? parent.repo;
  const { repo, tag: t } = refOf(name);
  state.images = state.images.filter((i) => !(i.repo === repo && i.tag === t));
  const image = addImage(state, `${repo}:${t}`, { size: parent.size, files, env, kind: parent.kind === 'daemon' ? 'daemon' : 'tool', base: parent.base, port: parent.port, cmd });
  save(shell, state);
  return done([`[+] Building 1.4s (${total + 1}/${total + 1}) FINISHED`, ...lines, ' => exporting to image', ` => => naming to docker.io/library/${image.repo}:${image.tag}`].join('\n'));
}

/** docker-compose.yml: services -> image, ports, environment */
function composeServices(text: string): Record<string, { image?: string; ports: string[]; env: string[]; container_name?: string }> | string {
  const services: Record<string, { image?: string; ports: string[]; env: string[]; container_name?: string }> = {};
  let inServices = false;
  let current: string | undefined;
  let list: 'ports' | 'environment' | undefined;
  for (const raw of text.split('\n')) {
    if (!raw.trim() || raw.trim().startsWith('#')) continue;
    const indent = raw.length - raw.trimStart().length;
    const line = raw.trim();
    if (indent === 0) {
      inServices = line === 'services:';
      current = undefined;
    } else if (inServices && indent === 2 && line.endsWith(':')) {
      current = line.slice(0, -1);
      services[current] = { ports: [], env: [] };
      list = undefined;
    } else if (current && indent >= 4) {
      const service = services[current];
      if (line.startsWith('- ')) {
        const value = line.slice(2).trim().replace(/^["']|["']$/g, '');
        if (list === 'ports') service.ports.push(value);
        else if (list === 'environment') service.env.push(value);
      } else {
        const [key, ...rest] = line.split(':');
        const value = rest.join(':').trim().replace(/^["']|["']$/g, '');
        list = undefined;
        if (key === 'image') service.image = value;
        else if (key === 'container_name') service.container_name = value;
        else if (key === 'ports' || key === 'environment') {
          list = key;
          if (indent > 4 && key === 'environment') list = 'environment';
        } else if (indent > 4 && services[current]) service.env.push(`${key}=${value}`);
        if (key !== 'ports' && key !== 'environment' && indent <= 4) list = undefined;
      }
    }
  }
  return Object.keys(services).length ? services : 'no service selected';
}

function composeCmd(shell: Shell, args: string[]): Reply {
  const [sub] = args;
  const state = load(shell);
  const cwd = getNode(shell.root, shell.cwd);
  const source = cwd?.type === 'dir' ? (cwd.children.get('docker-compose.yml') ?? cwd.children.get('compose.yaml') ?? cwd.children.get('compose.yml') ?? cwd.children.get('docker-compose.yaml')) : undefined;
  if (!sub) return fail('Usage:  docker compose [OPTIONS] COMMAND');
  if (source?.type !== 'file') return fail('no configuration file provided: not found');
  const services = composeServices(source.content);
  if (typeof services === 'string') return fail(services);
  const project = (shell.cwd.split('/').pop() || 'app').toLowerCase();
  const mine = state.containers.filter((c) => c.project === project);
  if (sub === 'ps') return done(table(['NAME', 'IMAGE', 'COMMAND', 'SERVICE', 'STATUS', 'PORTS'], mine.map((c) => [c.name, c.image, `"${c.command.slice(0, 18)}"`, c.name.replace(`${project}-`, '').replace(/-1$/, ''), statusText(c), portText(c, state)])));
  if (sub === 'down') {
    const lines = ['[+] Running ' + `${mine.length + 1}/${mine.length + 1}`, ...mine.map((c) => ` ✔ Container ${c.name}  Removed`), ` ✔ Network ${project}_default  Removed`];
    state.containers = state.containers.filter((c) => c.project !== project);
    state.networks = state.networks.filter((n) => n !== `${project}_default`);
    save(shell, state);
    return done(lines.join('\n'));
  }
  if (sub !== 'up') return fail(`docker: 'compose ${sub}' is not supported here`);
  const lines: string[] = [];
  if (!state.networks.includes(`${project}_default`)) state.networks.push(`${project}_default`);
  lines.push(` ✔ Network ${project}_default  Created`);
  for (const [name, service] of Object.entries(services)) {
    const containerName = service.container_name ?? `${project}-${name}-1`;
    if (state.containers.some((c) => c.name === containerName)) {
      const existing = state.containers.find((c) => c.name === containerName)!;
      existing.status = 'running';
      lines.push(` ✔ Container ${containerName}  Running`);
      continue;
    }
    if (!service.image) return fail(`service "${name}" has neither an image nor a build context specified: invalid compose project`);
    let image = findImage(state, service.image);
    if (!image) {
      const result = pull(state, service.image);
      if (result.err) return fail(`Error response from daemon: ${result.err.replace('Error response from daemon: ', '')}`);
      image = result.image!;
    }
    const made = createContainer(shell, state, image, { detach: true, interactive: false, remove: false, name: containerName, ports: service.ports.map((p) => p.replace(/\/\w+$/, '')), env: service.env, volumes: [], rest: [], project }, false);
    if (made.err) return fail(made.err.replace(/^docker: /, ''));
    lines.push(` ✔ Container ${containerName}  Started`);
  }
  save(shell, state);
  return done([`[+] Running ${lines.length}/${lines.length}`, ...lines].join('\n'));
}

function pruneCmd(shell: Shell, kind: 'container' | 'image' | 'system'): Reply {
  const state = load(shell);
  const gone = state.containers.filter((c) => c.status === 'exited');
  state.containers = state.containers.filter((c) => c.status === 'running');
  const lines = ['Deleted Containers:', ...gone.map((c) => fullId(c))];
  if (kind !== 'container') {
    const unused = state.images.filter((i) => !state.containers.some((c) => c.image === `${i.repo}:${i.tag}`) && i.repo === '<none>');
    state.images = state.images.filter((i) => !unused.includes(i));
  }
  save(shell, state);
  return done(gone.length ? `${lines.join('\n')}\n\nTotal reclaimed space: ${gone.length * 12}kB` : 'Total reclaimed space: 0B');
}

function named(kind: 'network' | 'volume', shell: Shell, args: string[]): Reply {
  const state = load(shell);
  const list = kind === 'network' ? state.networks : state.volumes;
  const [sub, name] = args;
  if (sub === 'ls' || sub === 'list') {
    const rows = list.map((n) => (kind === 'network' ? [hash(`net${n}`), n, n === 'host' || n === 'none' ? 'null' : 'bridge', 'local'] : ['local', n]));
    return done(table(kind === 'network' ? ['NETWORK ID', 'NAME', 'DRIVER', 'SCOPE'] : ['DRIVER', 'VOLUME NAME'], rows));
  }
  if (sub === 'create') {
    if (!name) return fail(`"docker ${kind} create" requires at most 1 argument.`);
    if (list.includes(name)) return fail(kind === 'network' ? `Error response from daemon: network with name ${name} already exists` : `Error response from daemon: a volume named ${name} already exists`);
    list.push(name);
    save(shell, state);
    return done(name);
  }
  if (sub === 'rm' || sub === 'remove') {
    if (!name || !list.includes(name)) return fail(`Error response from daemon: ${kind === 'network' ? 'network' : 'get'} ${name} not found`);
    if (['bridge', 'host', 'none'].includes(name)) return fail(`Error response from daemon: ${name} is a pre-defined network and cannot be removed`);
    list.splice(list.indexOf(name), 1);
    save(shell, state);
    return done(name);
  }
  return fail(`docker ${kind}: unknown command: ${sub ?? ''}`);
}

const USAGE = `Usage:  docker [OPTIONS] COMMAND

Common Commands:
  run         Create and run a new container from an image
  exec        Execute a command in a running container
  ps          List containers
  build       Build an image from a Dockerfile
  pull        Download an image from a registry
  images      List images
  logs        Fetch the logs of a container
  stop        Stop one or more running containers
  start       Start one or more stopped containers
  restart     Restart one or more containers
  rm          Remove one or more containers
  rmi         Remove one or more images
  inspect     Return low-level information on Docker objects
  network     Manage networks
  volume      Manage volumes
  compose     Run multi-container applications`;

const dockerCommand: Command = {
  help: 'containers: run, ps, images, pull, build, exec, logs, stop, start, rm, rmi, inspect, compose',
  run: ({ shell, args }) => {
    let [sub, ...rest] = args;
    if (!sub || sub === '--help' || sub === 'help') return done(USAGE);
    if (sub === '--version' || sub === '-v') return done('Docker version 27.0.3, build 7d4bcd8');
    if (sub === 'version') return done('Client: Docker Engine - Community\n Version:           27.0.3\n\nServer: Docker Engine - Community\n Engine:\n  Version:          27.0.3');
    if (sub === 'info') return done(`Containers: ${load(shell).containers.length}\n Running: ${load(shell).containers.filter((c) => c.status === 'running').length}\nImages: ${load(shell).images.length}\nServer Version: 27.0.3`);
    // docker container ls / docker image ls kabi uzun shakllar
    if (sub === 'container' || sub === 'image') {
      const map: Record<string, string> = sub === 'container' ? { ls: 'ps', list: 'ps', ps: 'ps' } : { ls: 'images', list: 'images', rm: 'rmi', pull: 'pull', prune: 'image-prune' };
      const [next, ...tail] = rest;
      if (next === 'prune') return pruneCmd(shell, sub === 'container' ? 'container' : 'image');
      sub = map[next ?? ''] ?? next ?? '';
      rest = tail;
    }
    const handlers: Record<string, (shell: Shell, args: string[]) => Reply> = {
      run: runCmd, ps: psCmd, images: (s) => imagesCmd(s), stop: stopCmd, start: (s, a) => startCmd(s, a), restart: (s, a) => startCmd(s, a, true),
      rm: rmCmd, rmi: rmiCmd, logs: logsCmd, exec: execCmd, inspect: inspectCmd, build: buildCmd, compose: composeCmd,
      pull: (s, a) => {
        const name = a.filter((x) => !x.startsWith('-'))[0];
        if (!name) return fail('"docker pull" requires exactly 1 argument.\nSee \'docker pull --help\'.');
        const state = load(s);
        const result = pull(state, name);
        if (result.err) return fail(result.err);
        save(s, state);
        return done(result.out);
      },
      network: (s, a) => named('network', s, a),
      volume: (s, a) => named('volume', s, a),
      system: (s, a) => (a[0] === 'prune' ? pruneCmd(s, 'system') : fail('docker system: only prune is simulated')),
      tag: (s, a) => {
        const state = load(s);
        const source = a[0] ? findImage(state, a[0]) : undefined;
        if (!source || !a[1]) return fail(`Error response from daemon: No such image: ${a[0] ?? ''}`);
        const { repo, tag } = refOf(a[1]);
        state.images.push({ ...source, repo, tag, seq: ++state.seq });
        save(s, state);
        return done();
      },
    };
    if (!Object.hasOwn(handlers, sub)) return fail(`docker: '${sub}' is not a docker command.\nSee 'docker --help'`);
    const reply = handlers[sub](shell, rest);
    return reply.out && reply.out.length > MAX_TEXT ? { ...reply, out: reply.out.slice(0, MAX_TEXT) } : reply;
  },
};

/** Docker ishlayotgan mashinaning `curl` buyrug'i: published portlar konteynerga boradi */
export const dockerCurl = (fallback: Command): Command => ({
  help: fallback.help,
  run: (context) => {
    const url = context.args.find((a) => !a.startsWith('-'));
    const match = url && /^(?:https?:\/\/)?(?:localhost|127\.0\.0\.1):(\d+)(\/.*)?$/.exec(url);
    if (!match) return fallback.run(context);
    const state = load(context.shell);
    const container = state.containers.find((c) => c.status === 'running' && c.ports.some((p) => p.split(':')[0] === match[1]));
    if (!container) return { err: `curl: (7) Failed to connect to localhost port ${match[1]} after 0 ms: Couldn't connect to server`, ok: false, code: 7 };
    const image = findImage(state, container.image);
    const page = innerShell(state, container);
    const home = getNode(page.root, '/usr/share/nginx/html/index.html');
    if (image?.base === 'nginx' || image?.kind === 'daemon') {
      const text = home?.type === 'file' ? home.content : image?.base === 'nginx' ? WELCOME : undefined;
      if (text !== undefined) return done(text.replace(/\n$/, ''));
    }
    return { err: 'curl: (52) Empty reply from server', ok: false, code: 52 };
  },
});

export const docker: Record<string, Command> = { docker: dockerCommand };

