import { clone, dir, file, getNode, matchCase, resolvePath, splitPath, type DirNode, type FsNode, type Tree } from './fs';

/** Hamma yo'nalishlar: yangi yo'nalish shu ro'yxatga qo'shiladi */
export const OS_LIST = ['linux', 'macos', 'windows', 'powershell', 'git', 'bash', 'docker', 'nmap', 'sql', 'regex', 'ssh', 'soc', 'web', 'crypto', 'forensics', 'hardening', 'netdef', 'ir', 'cloud', 'python', 'netbasics', 'k8s', 'npm', 'osint', 'webfuzz', 'hydra', 'burp', 'owasp', 'wazuh', 'metasploit', 'appsec', 'machine', 'wifi', 'arsenal', 'ddos', 'mitm', 'mitre', 'core'] as const;
export type OS = (typeof OS_LIST)[number];
export const isOS = (value: unknown): value is OS => (OS_LIST as readonly unknown[]).includes(value);
/** CMD va PowerShell: teskari chiziqli yo'llar, harf kattaligi farqsiz */
export const isWindows = (os: OS) => os === 'windows' || os === 'powershell';
export type Process = { pid: number; user: string; cpu: number; name: string };
export type Shell = {
  os: OS;
  home: string;
  root: DirNode;
  cwd: string;
  history: string[];
  /** Terminalga kiritilgan hamma qatorlar (muharrir ichidagilari ham): server shularni qayta bajaradi */
  input: string[];
  /** Interaktiv dastur ochiq bo'lsa, qatorlar unga boradi */
  session?: { prompt: () => string; input: (line: string) => Reply; /** Tugallanmagan buyruqning davomi (`> `) */ continuation?: boolean };
  /** Mashq serveri (ssh, scp, ftp uchun) */
  remote?: Shell;
  nested?: boolean;
  processes: Process[];
  clipboard: string;
  env: Record<string, string>;
  /** Eksport qilinmagan shell o'zgaruvchilari ($1, $?, NAME=...) */
  locals: Record<string, string>;
  services: Record<string, boolean>;
  packages: Set<string>;
  firewall: { enabled: boolean; rules: string[] };
  /** alias, crontab, net user va shutdown holati: ishlatilgandagina paydo bo'ladi */
  aliases?: Record<string, string>;
  crontab?: string;
  users?: string[];
  shutdownAt?: number;
};

/** out = stdout (pipe va > ga ketadi), err = stderr (faqat ekranga) */
export type Reply = { out?: string; err?: string; ok?: boolean; clear?: boolean; code?: number; more?: boolean; command?: string };
export type Context = { shell: Shell; args: string[]; stdin?: string; tty: boolean; root?: boolean };
export type Command = { help: string; run: (context: Context) => Reply };

export const homes: Record<OS, string> = { core: '/home/agent', wifi: '/home/agent', ddos: '/home/agent', mitm: '/home/agent', mitre: '/home/agent', arsenal: '/home/agent', machine: '/home/agent', appsec: '/home/agent', osint: '/home/agent', webfuzz: '/home/agent', hydra: '/home/agent', burp: '/home/agent', owasp: '/home/agent', wazuh: '/home/agent', metasploit: '/home/agent', netbasics: '/home/agent', k8s: '/home/agent', npm: '/home/agent', linux: '/home/agent', macos: '/Users/agent', windows: '/Users/agent', powershell: '/Users/agent', git: '/home/agent', bash: '/home/agent', docker: '/home/agent', nmap: '/home/agent', sql: '/home/agent', regex: '/home/agent', ssh: '/home/agent', soc: '/home/agent', web: '/home/agent', crypto: '/home/agent', forensics: '/home/agent', hardening: '/home/agent', netdef: '/home/agent', ir: '/home/agent', cloud: '/home/agent', python: '/home/agent' };

const linuxProcesses: [number, string, number, string][] = [[1, 'root', 0.0, 'systemd'], [412, 'root', 0.1, 'sshd'], [733, 'www', 0.4, 'nginx'], [901, 'agent', 0.2, 'bash'], [1337, 'nobody', 97.3, 'xmrig']];
const processes: Record<OS, [number, string, number, string][]> = {
  linux: linuxProcesses,
  git: linuxProcesses,
  bash: linuxProcesses,
  docker: linuxProcesses,
  nmap: linuxProcesses,
  sql: linuxProcesses,
  regex: linuxProcesses,
  ssh: linuxProcesses,
  soc: linuxProcesses,
  web: linuxProcesses,
  crypto: linuxProcesses,
  forensics: linuxProcesses,
  python: linuxProcesses,
  cloud: linuxProcesses,
  netbasics: linuxProcesses,
  k8s: linuxProcesses,
  npm: linuxProcesses,
  osint: linuxProcesses,
  webfuzz: linuxProcesses,
  hydra: linuxProcesses,
  burp: linuxProcesses,
  owasp: linuxProcesses,
  wazuh: linuxProcesses,
  metasploit: linuxProcesses,
  ir: linuxProcesses,
  netdef: linuxProcesses,
  hardening: linuxProcesses,
  appsec: linuxProcesses,
  machine: linuxProcesses,
  wifi: linuxProcesses,
  ddos: linuxProcesses,
  mitm: linuxProcesses,
  mitre: linuxProcesses,
  arsenal: linuxProcesses,
  core: linuxProcesses,
  macos: [[1, 'root', 0.0, 'launchd'], [88, 'root', 0.3, 'logd'], [402, 'agent', 1.2, 'Finder'], [610, 'agent', 0.5, 'zsh'], [1337, 'nobody', 97.3, 'xmrig']],
  windows: [[4, 'SYSTEM', 0.0, 'System'], [640, 'SYSTEM', 0.1, 'lsass.exe'], [1180, 'agent', 1.4, 'explorer.exe'], [2044, 'agent', 0.2, 'cmd.exe'], [1337, 'agent', 97.3, 'miner.exe']],
  powershell: [[4, 'SYSTEM', 0.0, 'System'], [640, 'SYSTEM', 0.1, 'lsass.exe'], [1180, 'agent', 1.4, 'explorer.exe'], [2044, 'agent', 0.2, 'pwsh.exe'], [1337, 'agent', 97.3, 'miner.exe']],
};

const baseTrees: Record<Exclude<OS, 'core' | 'git' | 'bash' | 'docker' | 'nmap' | 'sql' | 'regex' | 'ssh' | 'soc' | 'web' | 'crypto' | 'forensics' | 'hardening' | 'netdef' | 'ir' | 'cloud' | 'python' | 'netbasics' | 'k8s' | 'npm' | 'osint' | 'webfuzz' | 'hydra' | 'burp' | 'owasp' | 'wazuh' | 'metasploit' | 'appsec' | 'machine' | 'wifi' | 'ddos' | 'mitm' | 'mitre' | 'arsenal'>, Tree> = {
  linux: {
    etc: {
      hosts: '127.0.0.1 localhost\n10.0.0.5 target.local\n',
      passwd: 'root:x:0:0:root:/root:/bin/bash\nagent:x:1000:1000:Agent:/home/agent:/bin/bash\n',
      shadow: 'root:$6$simulated$hash:19700:0:99999:7:::\nagent:$6$simulated$hash:19700:0:99999:7:::\n',
      group: 'root:x:0:\nsudo:x:27:agent\nagent:x:1000:\n',
      sudoers: 'root ALL=(ALL:ALL) ALL\n%sudo ALL=(ALL:ALL) ALL\n',
      'os-release': 'NAME="Kali GNU/Linux"\n',
    },
    var: { log: { 'auth.log': 'Dec 05 10:01 sshd: Accepted password for agent from 10.0.0.2\nDec 05 10:07 sshd: Failed password for root from 10.0.0.66\nDec 05 10:08 sshd: Failed password for root from 10.0.0.66\n' } },
    tmp: {},
  },
  macos: { etc: { hosts: '127.0.0.1 localhost\n10.0.0.5 target.local\n' }, Applications: {}, tmp: {} },
  windows: { Windows: { System32: { drivers: { etc: { hosts: '127.0.0.1 localhost\n10.0.0.5 target.local\n' } } } }, Temp: {} },
  powershell: { Windows: { System32: { drivers: { etc: { hosts: '127.0.0.1 localhost\n10.0.0.5 target.local\n' } } } }, Temp: {} },
};

const systemTree: Record<OS, Tree> = { ...baseTrees, netbasics: baseTrees.linux, k8s: baseTrees.linux, npm: baseTrees.linux, osint: baseTrees.linux, webfuzz: baseTrees.linux, hydra: baseTrees.linux, burp: baseTrees.linux, owasp: baseTrees.linux, wazuh: baseTrees.linux, metasploit: baseTrees.linux, core: baseTrees.linux, git: baseTrees.linux, bash: baseTrees.linux, docker: baseTrees.linux, nmap: baseTrees.linux, sql: baseTrees.linux, regex: baseTrees.linux, ssh: baseTrees.linux, soc: baseTrees.linux, web: baseTrees.linux, crypto: baseTrees.linux, forensics: baseTrees.linux, hardening: baseTrees.linux, netdef: baseTrees.linux, ir: baseTrees.linux, cloud: baseTrees.linux, python: baseTrees.linux, appsec: baseTrees.linux, machine: baseTrees.linux, wifi: baseTrees.linux, ddos: baseTrees.linux, mitm: baseTrees.linux, mitre: baseTrees.linux, arsenal: baseTrees.linux };

export function createShell(home: Tree = {}, os: OS = 'linux', hidden: string[] = []): Shell {
  const homePath = homes[os];
  const [, top] = homePath.split('/');
  const root = dir({ ...systemTree[os], [top]: { agent: home } });
  // Tizim fayllari root'ga tegishli: oddiy foydalanuvchi o'zgartira olmaydi
  if (!isWindows(os)) {
    const own = (node: FsNode) => {
      node.owner = 'root';
      if (node.type === 'dir') node.children.forEach(own);
    };
    for (const name of Object.keys(systemTree[os])) if (name !== 'tmp') own(root.children.get(name)!);
    const secret = getNode(root, '/etc/shadow');
    if (secret) secret.mode = 0o640;
    root.owner = 'root';
  }
  for (const path of hidden) {
    const node = getNode(root, `${homePath}/${path}`);
    if (node) node.hidden = true;
  }
  return {
    os,
    home: homePath,
    root,
    cwd: homePath,
    history: [],
    input: [],
    processes: processes[os].map(([pid, user, cpu, name]) => ({ pid, user, cpu, name })),
    clipboard: '',
    env: {},
    locals: {},
    services: os === 'powershell' ? { WinRM: true, Spooler: true, RemoteRegistry: true, wuauserv: false } : { ssh: true, nginx: true, apache2: false, cron: true },
    packages: new Set(['bash', 'coreutils', 'curl', 'nginx', 'openssh-server']),
    firewall: { enabled: false, rules: [] },
  };
}

export const MAX_TEXT = 20_000;
export const MAX_NODES = 600;

export function countNodes(node: FsNode): number {
  return node.type === 'file' ? 1 : [...node.children.values()].reduce((sum, child) => sum + countNodes(child), 1);
}

export const done = (out?: string): Reply => ({ out, ok: true });
export const fail = (err: string): Reply => ({ err, ok: false });
export const lines = (text: string) => (text === '' ? [] : text.replace(/\n$/, '').split('\n'));

/** Bir nechta argument bilan ishlaydi: har birining xatosi alohida chiqadi */
export function each(items: string[], action: (item: string) => string | void): Reply {
  const errors = items.map(action).filter((message): message is string => !!message);
  return errors.length ? fail(errors.join('\n')) : done();
}

export const contains = (parent: string, child: string) => parent === '/' || child === parent || child.startsWith(parent + '/');

export const canWrite = (node: FsNode, root = false) => root || (node.owner !== 'root' && !!(node.mode & 0o200));
export const canRead = (node: FsNode, root = false) => root || !!(node.mode & (node.owner === 'root' ? 0o004 : 0o400));

/** follow=false: havolaning o'zi kerak bo'lganda (rm, mv, ls -l) */
export function locate(shell: Shell, path: string, follow = true): Located {
  const direct = lookup(shell, path);
  let result = direct;
  for (let depth = 0; follow && result.node?.type === 'file' && result.node.link; depth++) {
    if (depth === 8) return { ...direct, node: undefined };
    const folder = result.full.slice(0, result.full.lastIndexOf('/')) || '/';
    result = lookup(shell, resolvePath(folder, result.node.link, shell.home));
  }
  return result;
}

type Located = { full: string; name: string; node: FsNode | undefined; parent: DirNode | undefined };

function lookup(shell: Shell, path: string): Located {
  const resolved = resolvePath(shell.cwd, path, shell.home);
  const full = isWindows(shell.os) ? matchCase(shell.root, resolved) : resolved;
  const [parentPath, name] = splitPath(full);
  const parent = getNode(shell.root, parentPath);
  // "fayl/" ko'rinishidagi yo'l faqat papka bo'lsa to'g'ri
  const found = getNode(shell.root, full);
  const node: FsNode | undefined = path.endsWith('/') && found?.type === 'file' ? undefined : found;
  return { full, name, node, parent: parent?.type === 'dir' ? parent : undefined };
}

export type TransferError = 'missing' | 'omit-dir' | 'no-target' | 'same' | 'inside' | 'busy' | 'conflict' | 'denied';

export function transfer(shell: Shell, source: string, target: string, options: { move: boolean; recursive: boolean; root?: boolean }): TransferError | void {
  const from = locate(shell, source, !options.move);
  const destination = locate(shell, target);
  if (!from.node || !from.parent) return 'missing';
  if (from.node.type === 'dir' && !options.move && !options.recursive) return 'omit-dir';

  const into = destination.node?.type === 'dir' && destination.full !== from.full ? destination.node : undefined;
  const parent = into ?? destination.parent;
  const name = into ? from.name : destination.name;
  const full = into ? `${destination.full === '/' ? '' : destination.full}/${name}` : destination.full;
  if (!parent || !name || (!into && target.endsWith('/') && from.node.type !== 'dir')) return 'no-target';
  if (full === from.full) return 'same';
  if (from.node.type === 'dir' && contains(from.full, full)) return 'inside';
  if (options.move && contains(from.full, shell.cwd)) return 'busy';

  if (!canWrite(parent, options.root) || (options.move && !canWrite(from.parent, options.root))) return 'denied';
  if (!options.move && !canRead(from.node, options.root)) return 'denied';
  if (!options.move && countNodes(shell.root) + countNodes(from.node) > MAX_NODES) return 'conflict';

  const existing = parent.children.get(name);
  if (existing && !canWrite(existing, options.root)) return 'denied';
  if (existing && (existing.type !== from.node.type || existing.type === 'dir')) return 'conflict';

  parent.children.set(name, options.move ? from.node : clone(from.node));
  if (options.move) from.parent.children.delete(from.name);
}

export function writeFile(shell: Shell, path: string, content: string, append: boolean, root = false): boolean {
  const target = locate(shell, path);
  if (!target.parent || !target.name || target.node?.type === 'dir' || path.endsWith('/')) return false;
  if (!canWrite(target.node ?? target.parent, root)) return false;
  const size = content.length + (append && target.node?.type === 'file' ? target.node.content.length : 0);
  if (size > MAX_TEXT || (!target.node && countNodes(shell.root) >= MAX_NODES)) return false;
  // Mavjud fayl joyida o'zgartiriladi: hard link'lar bir xil qoladi
  if (target.node?.type === 'file') target.node.content = append ? target.node.content + content : content;
  else target.parent.children.set(target.name, file(content));
  return true;
}

/** Soxta tarmoq: hech qanday haqiqiy so'rov yuborilmaydi */
export const hosts: Record<string, string> = { localhost: '127.0.0.1', 'target.local': '10.0.0.5', 'google.com': '142.250.74.46' };
export const addressOf = (host: string) =>
  Object.hasOwn(hosts, host) ? hosts[host] : /^(\d{1,3}\.){3}\d{1,3}$/.test(host) ? host : undefined;
