import { done, fail, type Command, type Shell } from './core';
import { getNode, type Tree } from './fs';

/**
 * Nmap/Wireshark simulyatori. Tarmoq (xostlar, portlar, bannerlar) uy papkasidagi `.net/state` faylida (JSON).
 * Paket yozuvlari (`.pcap`) oddiy matn: har qatorda `vaqt|manba|maqsad|protokol|ma'lumot`.
 */
export type Port = { port: number; service: string; version?: string; state?: 'open' | 'filtered'; banner?: string };
export type Host = { ip: string; name?: string; up?: boolean; os?: string; ttl?: number; ports: Port[]; web?: Record<number, string> };
export type NetSpec = { hosts: Host[] };

const STATE = '.net/state';
export const netFolder = (spec: NetSpec, files: Tree = {}): Tree => ({ ...files, '.net': { state: JSON.stringify(spec) } });

const load = (shell: Shell): Host[] => {
  const node = getNode(shell.root, `${shell.home}/${STATE}`);
  if (node?.type === 'file') {
    try {
      return (JSON.parse(node.content) as NetSpec).hosts;
    } catch {
      /* buzilgan holat */
    }
  }
  return [];
};

const COMMON = [21, 22, 23, 25, 53, 80, 110, 139, 143, 443, 445, 3306, 3389, 5432, 8080];
const SERVICES: Record<number, string> = { 21: 'ftp', 22: 'ssh', 23: 'telnet', 25: 'smtp', 53: 'domain', 80: 'http', 110: 'pop3', 139: 'netbios-ssn', 143: 'imap', 443: 'https', 445: 'microsoft-ds', 3306: 'mysql', 3389: 'ms-wbt-server', 5432: 'postgresql', 8080: 'http-proxy' };

const resolve = (hosts: Host[], target: string) => hosts.find((h) => h.ip === target || h.name === target);

/** Maqsad: IP, nom, a.b.c.0/24 yoki a.b.c.1-20 */
function targets(hosts: Host[], text: string): { list: string[]; error?: string } {
  const cidr = /^(\d+\.\d+\.\d+)\.\d+\/24$/.exec(text);
  if (cidr) return { list: Array.from({ length: 254 }, (_, i) => `${cidr[1]}.${i + 1}`) };
  const range = /^(\d+\.\d+\.\d+)\.(\d+)-(\d+)$/.exec(text);
  if (range) {
    const [from, to] = [Number(range[2]), Math.min(254, Number(range[3]))];
    return { list: Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => `${range[1]}.${from + i}`) };
  }
  if (/^\d+\.\d+\.\d+\.\d+$/.test(text)) return { list: [text] };
  const host = resolve(hosts, text);
  return host ? { list: [host.ip] } : { list: [], error: `Failed to resolve "${text}".` };
}

function parsePorts(text: string): number[] | string {
  const out: number[] = [];
  for (const part of text.split(',')) {
    const range = /^(\d+)-(\d+)$/.exec(part);
    if (range) {
      const [a, b] = [Number(range[1]), Number(range[2])];
      if (a > b || b > 65535) return `Your port specifications are illegal. Example of proper form: "-100,200-1024,T:3000-4000,U:60000-"`;
      for (let p = a; p <= b; p++) out.push(p);
    } else if (/^\d+$/.test(part) && Number(part) <= 65535 && Number(part) > 0) out.push(Number(part));
    else return `Your port specifications are illegal. Example of proper form: "-100,200-1024,T:3000-4000,U:60000-"`;
  }
  return out;
}

const pad = (text: string, width: number) => text.padEnd(width);

function nmap(shell: Shell, args: string[]) {
  const hosts = load(shell);
  const flags = new Set<string>();
  let portSpec: string | undefined;
  let target: string | undefined;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-p') portSpec = args[++i];
    else if (a.startsWith('-p') && a.length > 2) portSpec = a.slice(2);
    else if (a.startsWith('-')) flags.add(a);
    else target = a;
  }
  if (!target) return fail('Nmap 7.94 ( https://nmap.org )\nUsage: nmap [Scan Type(s)] [Options] {target specification}\nWARNING: No targets were specified, so 0 hosts scanned.');
  const aggressive = flags.has('-A');
  const versions = aggressive || flags.has('-sV');
  const osScan = aggressive || flags.has('-O');
  const sweep = flags.has('-sn');
  let ports: number[] | undefined;
  if (portSpec === '-') ports = Array.from({ length: 65535 }, (_, i) => i + 1);
  else if (portSpec) {
    const parsed = parsePorts(portSpec);
    if (typeof parsed === 'string') return fail(parsed);
    ports = parsed;
  }
  const { list, error } = targets(hosts, target);
  if (error) return fail(`${error}\nWARNING: No targets were specified, so 0 hosts scanned.\nNmap done: 0 IP addresses (0 hosts up) scanned in 0.03 seconds`);
  const lines = ['Starting Nmap 7.94 ( https://nmap.org ) at 2026-12-07 10:00 UTC'];
  let up = 0;
  for (const ip of list) {
    const host = hosts.find((h) => h.ip === ip);
    const alive = !!host && host.up !== false;
    if (!alive) {
      if (list.length === 1) lines.push(`Note: Host seems down. If it is really up, but blocking our ping probes, try -Pn`);
      continue;
    }
    up++;
    const label = host.name ? `${host.name} (${host.ip})` : host.ip;
    lines.push(`Nmap scan report for ${label}`, 'Host is up (0.0010s latency).');
    if (sweep) continue;
    const scan = ports ?? COMMON;
    const shown = host.ports.filter((p) => scan.includes(p.port));
    const hidden = scan.length - shown.length;
    if (hidden > 0) lines.push(`Not shown: ${hidden} closed tcp ports (conn-refused)`);
    if (shown.length) {
      lines.push(`${pad('PORT', 9)}${pad('STATE', 9)}${pad('SERVICE', 14)}${versions ? 'VERSION' : ''}`.trimEnd());
      for (const p of shown) lines.push(`${pad(`${p.port}/tcp`, 9)}${pad(p.state ?? 'open', 9)}${pad(p.service, 14)}${versions ? (p.version ?? '') : ''}`.trimEnd());
    } else lines.push('All scanned ports are closed');
    if (osScan) {
      lines.push(`Device type: general purpose`, `Running: ${host.os ?? 'Linux 5.X'}`, `OS details: ${host.os ?? 'Linux 5.4 - 5.15'}`);
    }
    lines.push('');
  }
  if (lines.at(-1) === '') lines.pop();
  lines.push('', `Nmap done: ${list.length} IP address${list.length === 1 ? '' : 'es'} (${up} host${up === 1 ? '' : 's'} up) scanned in ${(0.3 + list.length * 0.01).toFixed(2)} seconds`);
  return done(lines.join('\n'));
}

function ping(shell: Shell, args: string[]) {
  const hosts = load(shell);
  const countAt = args.indexOf('-c');
  const count = countAt >= 0 ? Math.max(1, Math.min(10, Number(args[countAt + 1]) || 4)) : 4;
  const target = args.filter((a, i) => !a.startsWith('-') && args[i - 1] !== '-c')[0];
  if (!target) return fail('ping: usage error: Destination address required');
  const host = resolve(hosts, target);
  if (!host && !/^\d+\.\d+\.\d+\.\d+$/.test(target)) return fail(`ping: ${target}: Name or service not known`);
  const ip = host?.ip ?? target;
  const lines = [`PING ${target} (${ip}) 56(84) bytes of data.`];
  const alive = !!host && host.up !== false;
  for (let i = 1; i <= count; i++) if (alive) lines.push(`64 bytes from ${ip}: icmp_seq=${i} ttl=${host.ttl ?? 64} time=0.${40 + i} ms`);
  lines.push('', `--- ${target} ping statistics ---`, `${count} packets transmitted, ${alive ? count : 0} received, ${alive ? 0 : 100}% packet loss, time ${count * 1000 - 3}ms`);
  return alive ? done(lines.join('\n')) : { out: lines.join('\n'), ok: false, code: 1 };
}

function nc(shell: Shell, args: string[]) {
  const hosts = load(shell);
  const plain = args.filter((a) => !a.startsWith('-'));
  const [target, portText] = plain;
  const port = Number(portText);
  if (!target || !port) return fail('usage: nc [-zv] host port');
  const host = resolve(hosts, target);
  const entry = host && host.up !== false ? host.ports.find((p) => p.port === port) : undefined;
  const scanOnly = args.some((a) => /^-[a-z]*z/.test(a));
  if (!entry || entry.state === 'filtered') return { err: `nc: connect to ${target} port ${port} (tcp) failed: ${entry ? 'Operation timed out' : 'Connection refused'}`, ok: false, code: 1 };
  if (scanOnly) return { err: `Connection to ${target} ${port} port [tcp/${entry.service}] succeeded!`, ok: true };
  return done(entry.banner);
}

const curlWrap = (fallback: Command): Command => ({
  help: fallback.help,
  run: (context) => {
    const url = context.args.find((a) => !a.startsWith('-'));
    const match = url && /^(?:https?:\/\/)?([\w.-]+)(?::(\d+))?(\/.*)?$/.exec(url);
    if (!match) return fallback.run(context);
    const host = resolve(load(context.shell), match[1]);
    if (!host) return fallback.run(context);
    const port = match[2] ? Number(match[2]) : url!.startsWith('https') ? 443 : 80;
    const page = host.up === false ? undefined : host.web?.[port];
    if (page === undefined) return { err: `curl: (7) Failed to connect to ${match[1]} port ${port} after 0 ms: Couldn't connect to server`, ok: false, code: 7 };
    return done(page);
  },
});

// ---------- paketlar ----------

type Packet = { no: number; time: number; src: string; dst: string; proto: string; info: string };

export const pcap = (rows: [string, string, string, string, string][]): string => rows.map((r) => r.join('|')).join('\n') + '\n';

function readPackets(shell: Shell, path: string): Packet[] | string {
  const node = getNode(shell.root, path.startsWith('/') ? path : `${shell.cwd}/${path}`);
  if (node?.type !== 'file') return `tshark: The file "${path}" doesn't exist.`;
  const rows: Packet[] = [];
  for (const [i, line] of node.content.split('\n').filter(Boolean).entries()) {
    const [time, src, dst, proto, ...info] = line.split('|');
    if (!proto) return `tshark: The file "${path}" isn't a capture file in a format Wireshark understands.`;
    rows.push({ no: i + 1, time: Number(time), src, dst, proto, info: info.join('|') });
  }
  return rows;
}

const TCP = new Set(['TCP', 'HTTP', 'FTP', 'TELNET', 'TLS', 'SSH', 'SMTP']);

function matches(p: Packet, term: string): boolean {
  const t = term.trim().replace(/^\(|\)$/g, '').trim();
  let m: RegExpExecArray | null;
  if ((m = /^frame contains "?([^"]+)"?$/i.exec(t))) return `${p.src} ${p.dst} ${p.proto} ${p.info}`.toLowerCase().includes(m[1].toLowerCase());
  if ((m = /^ip\.(addr|src|dst)\s*==\s*([\d.]+)$/.exec(t))) return m[1] === 'addr' ? p.src === m[2] || p.dst === m[2] : m[1] === 'src' ? p.src === m[2] : p.dst === m[2];
  if ((m = /^tcp\.port\s*==\s*(\d+)$/.exec(t))) return TCP.has(p.proto) && (p.info.includes(`${m[1]} →`) || p.info.includes(`→ ${m[1]}`) || p.info.includes(`port ${m[1]}`));
  if ((m = /^http\.request\.method\s*==\s*"?(\w+)"?$/.exec(t))) return p.proto === 'HTTP' && p.info.startsWith(m[1]);
  if ((m = /^http\.response\.code\s*==\s*(\d+)$/.exec(t))) return p.proto === 'HTTP' && p.info.startsWith(`HTTP/1.1 ${m[1]}`);
  if (/^[a-z]+$/i.test(t)) return t.toLowerCase() === 'tcp' ? TCP.has(p.proto) : p.proto.toLowerCase() === t.toLowerCase();
  return false;
}

const valid = (term: string) => /^(frame contains\s+"?[^"]+"?|ip\.(addr|src|dst)\s*==\s*[\d.]+|tcp\.port\s*==\s*\d+|http\.request\.method\s*==\s*"?\w+"?|http\.response\.code\s*==\s*\d+|[a-z]+)$/i.test(term.trim().replace(/^\(|\)$/g, '').trim());

function tshark(shell: Shell, args: string[]) {
  let path: string | undefined;
  let filter: string | undefined;
  const fields: string[] = [];
  let count: number | undefined;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-r') path = args[++i];
    else if (args[i] === '-Y') filter = args[++i];
    else if (args[i] === '-e') fields.push(args[++i]);
    else if (args[i] === '-c') count = Number(args[++i]);
  }
  if (!path) return fail('tshark: no capture file given (use -r file.pcap)');
  const packets = readPackets(shell, path);
  if (typeof packets === 'string') return fail(packets);
  let list = packets;
  if (filter) {
    const terms = filter.split(/\s*(?:&&|\band\b)\s*/i);
    const bad = terms.find((t) => !valid(t));
    if (bad) return fail(`tshark: Invalid filter: "${bad.trim()}" was unexpected in this context.`);
    list = packets.filter((p) => terms.every((t) => matches(p, t)));
  }
  if (count !== undefined && Number.isFinite(count)) list = list.slice(0, count);
  if (fields.length) {
    const pick = (p: Packet, f: string) => ({ 'ip.src': p.src, 'ip.dst': p.dst, _ws_col_Protocol: p.proto, 'frame.number': String(p.no), 'frame.time_relative': p.time.toFixed(6), info: p.info }[f] ?? '');
    return done(list.map((p) => fields.map((f) => pick(p, f)).join('\t')).join('\n') || undefined);
  }
  return done(list.map((p) => `${String(p.no).padStart(5)} ${p.time.toFixed(6).padStart(9)} ${p.src} → ${p.dst} ${p.proto} ${p.info}`).join('\n') || undefined);
}

export const net: Record<string, Command> = {
  nmap: { help: 'scan hosts and ports (-p, -sV, -O, -sn, -A)', run: ({ shell, args }) => nmap(shell, args) },
  nc: { help: 'connect to a port or check it (-zv)', run: ({ shell, args }) => nc(shell, args) },
  ping: { help: 'check that a host answers', run: ({ shell, args }) => ping(shell, args) },
  tshark: { help: 'read packet captures: -r file -Y filter', run: ({ shell, args }) => tshark(shell, args) },
};

export const withNet = (base: Record<string, Command>): Record<string, Command> => ({ ...base, ...net, curl: curlWrap(base.curl) });
