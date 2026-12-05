import { addressOf, canRead, canWrite, contains, done, each, fail, lines, locate, transfer, type Command, type Context, type Reply, type Shell, type TransferError } from './core';
import { dir, file, type FsNode } from './fs';

/** -abc ko'rinishidagi flaglarni ajratadi; withValue dagilari keyingi qiymatni oladi */
export function options(name: string, args: string[], allowed: string, withValue = '') {
  const flags = new Set<string>();
  const values: Record<string, string> = {};
  const rest: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const word = args[i];
    if (word === '--') {
      rest.push(...args.slice(i + 1));
      break;
    }
    if (word.length < 2 || !word.startsWith('-')) {
      rest.push(word);
      continue;
    }
    for (let j = 1; j < word.length; j++) {
      const flag = word[j];
      if (withValue.includes(flag)) {
        values[flag] = word.slice(j + 1) || args[++i] || '';
        break;
      }
      if (!allowed.includes(flag)) return { error: fail(`${name}: invalid option -- '${flag}'`), flags, values, rest };
      flags.add(flag);
    }
  }
  return { error: undefined, flags, values, rest };
}

const noEntry = (name: string, path: string) => `${name}: ${path}: No such file or directory`;

/** Fayllardan yoki pipe'dan matn o'qiydi */
export function read({ shell, stdin, root }: Context, name: string, paths: string[]) {
  const texts: { path: string; text: string }[] = [];
  const errors: string[] = [];
  if (!paths.length) texts.push({ path: '-', text: stdin ?? '' });
  for (const path of paths) {
    const { node } = locate(shell, path);
    if (!node) errors.push(noEntry(name, path));
    else if (node.type === 'dir') errors.push(`${name}: ${path}: Is a directory`);
    else if (!canRead(node, root)) errors.push(`${name}: ${path}: Permission denied`);
    else texts.push({ path, text: node.content });
  }
  return { texts, errors };
}

export const reply = (out: string[], errors: string[], ok = !errors.length): Reply => ({
  out: out.length ? out.join('\n') : undefined,
  err: errors.length ? errors.join('\n') : undefined,
  ok,
});

export const modeText = (node: FsNode) => {
  const bits = [6, 3, 0].flatMap((shift) => ['r', 'w', 'x'].map((c, i) => (node.mode & ((4 >> i) << shift) ? c : '-')));
  // setuid, setgid va sticky bit x o'rnida ko'rsatiladi
  for (const [bit, index, letter] of [[0o4000, 2, 's'], [0o2000, 5, 's'], [0o1000, 8, 't']] as const)
    if (node.mode & bit) bits[index] = bits[index] === 'x' ? letter : letter.toUpperCase();
  const kind = node.type === 'dir' ? 'd' : node.link ? 'l' : '-';
  return kind + bits.join('');
};

const sizeOf = (node: FsNode) => (node.type === 'dir' ? 4096 : new TextEncoder().encode(node.content).length);
const blue = (text: string) => `\x1b[1;34m${text}\x1b[0m`;
const green = (text: string) => `\x1b[1;32m${text}\x1b[0m`;
const paint = (name: string, node: FsNode, tty: boolean) =>
  !tty ? name : node.type === 'dir' ? blue(name) : node.mode & 0o111 ? green(name) : name;

function walk(path: string, node: FsNode, visit: (path: string, node: FsNode) => void) {
  visit(path, node);
  if (node.type !== 'dir') return;
  for (const [name, child] of [...node.children].sort(([a], [b]) => a.localeCompare(b))) walk(`${path.replace(/\/$/, '')}/${name}`, child, visit);
}

export const variablesOf = (shell: Shell): Record<string, string> => ({
  USER: 'agent',
  HOME: shell.home,
  PWD: shell.cwd,
  SHELL: shell.os === 'macos' ? '/bin/zsh' : '/bin/bash',
  PATH: '/usr/local/bin:/usr/bin:/bin',
  ...shell.env,
});

export const wildcard = (pattern: string, flags = '') => {
  const stars = pattern.replace(/\*+/g, '*');
  // Juda ko'p * li naqsh regexni qotiradi: bunday naqsh hech narsaga mos kelmaydi
  if (stars.split('*').length > 4) return /(?!)/;
  return new RegExp('^' + stars.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', flags);
};

const transferMessage: Record<TransferError, string> = {
  missing: 'No such file or directory',
  'omit-dir': '-r not specified; omitting directory',
  'no-target': 'cannot create target: No such file or directory',
  same: 'source and target are the same file',
  inside: 'cannot put a directory inside itself',
  busy: 'Device or resource busy',
  conflict: 'cannot overwrite target',
  denied: 'Permission denied',
};

function copyOrMove(name: 'cp' | 'mv', help: string): Command {
  return {
    help,
    run: ({ shell, args, root }) => {
      const { error, flags, rest } = options(name, args, name === 'cp' ? 'rRfv' : 'fv');
      if (error) return error;
      if (rest.length < 2) return fail(`${name}: missing file operand`);
      const target = rest.pop()!;
      if (rest.length > 1 && locate(shell, target).node?.type !== 'dir') return fail(`${name}: target '${target}' is not a directory`);
      return each(rest, (source) => {
        const problem = transfer(shell, source, target, { move: name === 'mv', recursive: flags.has('r') || flags.has('R'), root });
        if (problem) return `${name}: ${source}: ${transferMessage[problem]}`;
      });
    },
  };
}

/** Oddiy matn qidiruvi, faqat ^ (boshi) va $ (oxiri) belgilari bilan */
export function matches(line: string, pattern: string) {
  const start = pattern.startsWith('^');
  const end = pattern.endsWith('$');
  const text = pattern.slice(start ? 1 : 0, end ? -1 : undefined);
  if (start && end) return line === text;
  return start ? line.startsWith(text) : end ? line.endsWith(text) : line.includes(text);
}

function headOrTail(name: 'head' | 'tail', help: string): Command {
  return {
    help,
    run: (context) => {
      const args = context.args.map((a) => (/^-\d+$/.test(a) ? `-n${a.slice(1)}` : a));
      const { error, values, rest } = options(name, args, '', 'n');
      if (error) return error;
      const count = values.n === undefined ? 10 : Number(values.n);
      if (!Number.isInteger(count) || count < 0) return fail(`${name}: invalid number of lines: '${values.n}'`);
      const { texts, errors } = read(context, name, rest);
      const out = texts.flatMap(({ text }) => (name === 'head' ? lines(text).slice(0, count) : count ? lines(text).slice(-count) : []));
      return reply(out, errors);
    },
  };
}

function chmod(node: FsNode, spec: string): boolean {
  if (spec === '+t') {
    node.mode |= 0o1000;
    return true;
  }
  const special = /^([ug])([+-])s$/.exec(spec);
  if (special) {
    const bit = special[1] === 'u' ? 0o4000 : 0o2000;
    node.mode = special[2] === '+' ? node.mode | bit : node.mode & ~bit;
    return true;
  }
  if (/^[0-7]{3,4}$/.test(spec)) {
    node.mode = parseInt(spec, 8);
    return true;
  }
  const match = /^([ugoa]*)([+-=])([rwx]+)$/.exec(spec);
  if (!match) return false;
  const [, who, operator, what] = match;
  const bits = [...what].reduce((sum, c) => sum | { r: 4, w: 2, x: 1 }[c as 'r' | 'w' | 'x'], 0);
  const shifts = !who || who.includes('a') ? [6, 3, 0] : [...who].map((c) => ({ u: 6, g: 3, o: 0 })[c as 'u' | 'g' | 'o']);
  for (const shift of shifts) {
    if (operator === '+') node.mode |= bits << shift;
    else if (operator === '-') node.mode &= ~(bits << shift);
    else node.mode = (node.mode & ~(7 << shift)) | (bits << shift);
  }
  return true;
}

const ping = (shell: Shell, args: string[]): Reply => {
  const { error, values, rest } = options('ping', args, '', 'c');
  if (error) return error;
  const host = rest[0];
  if (!host) return fail('ping: usage error: Destination address required');
  const ip = addressOf(host);
  if (!ip) return fail(shell.os === 'macos' ? `ping: cannot resolve ${host}: Unknown host` : `ping: ${host}: Name or service not known`);
  const count = Math.min(Math.max(Number(values.c) || 4, 1), 10);
  const replies = Array.from({ length: count }, (_, i) => `64 bytes from ${ip}: icmp_seq=${i + 1} ttl=64 time=${(12 + i * 0.7).toFixed(1)} ms`);
  return done([`PING ${host} (${ip}) 56(84) bytes of data.`, ...replies, '', `--- ${host} ping statistics ---`, `${count} packets transmitted, ${count} received, 0% packet loss`].join('\n'));
};

export const unix: Record<string, Command> = {
  pwd: { help: 'print working directory', run: ({ shell }) => done(shell.cwd) },

  ls: {
    help: 'list directory contents (-a -l -1)',
    run: ({ shell, args, tty }) => {
      const { error, flags, rest } = options('ls', args, 'al1Ah');
      if (error) return error;
      const targets = rest.length ? rest : ['.'];
      const out: string[] = [];
      const errors: string[] = [];
      for (const target of targets) {
        const { node } = locate(shell, target, !flags.has('l'));
        if (!node) {
          errors.push(`ls: cannot access '${target}': No such file or directory`);
          continue;
        }
        const all = flags.has('a') || flags.has('A');
        const entries: [string, FsNode][] =
          node.type === 'file'
            ? [[target, node]]
            : [...node.children].filter(([n]) => all || !n.startsWith('.')).sort(([a], [b]) => a.localeCompare(b));
        if (node.type === 'dir' && flags.has('a')) entries.unshift(['.', node], ['..', node]);
        if (targets.length > 1 && node.type === 'dir') out.push(`${target}:`);
        if (flags.has('l')) {
          out.push(...entries.map(([n, child]) => {
            const user = child.owner ?? 'agent';
            const owner = `${user.padEnd(5)} ${(child.group ?? (shell.os === 'macos' ? (user === 'root' ? 'wheel' : 'staff') : user)).padEnd(5)}`;
            const arrow = child.type === 'file' && child.link ? ` -> ${child.link}` : '';
            return `${modeText(child)}  1 ${owner} ${String(sizeOf(child)).padStart(6)} Dec  5 21:45 ${paint(n, child, tty)}${arrow}`;
          }));
        } else if (entries.length) {
          out.push(entries.map(([n, child]) => paint(n, child, tty)).join(tty && !flags.has('1') ? '  ' : '\n'));
        }
      }
      return reply(out, errors);
    },
  },

  cd: {
    help: 'change directory',
    run: ({ shell, args }) => {
      if (args.length > 1) return fail('cd: too many arguments');
      const target = args[0] ?? '~';
      const { full, node } = locate(shell, target);
      if (!node) return fail(`cd: ${target}: No such file or directory`);
      if (node.type !== 'dir') return fail(`cd: ${target}: Not a directory`);
      if (!(node.mode & 0o100) && node.owner !== 'root') return fail(`cd: ${target}: Permission denied`);
      shell.cwd = full;
      return done();
    },
  },

  mkdir: {
    help: 'make directories (-p)',
    run: ({ shell, args, root }) => {
      const { error, flags, rest } = options('mkdir', args, 'pv');
      if (error) return error;
      if (!rest.length) return fail('mkdir: missing operand');
      return each(rest, (path) => {
        if (flags.has('p')) {
          let current = shell.root;
          for (const part of locate(shell, path).full.split('/').filter(Boolean)) {
            if (!current.children.has(part) && !canWrite(current, root)) return `mkdir: cannot create directory '${path}': Permission denied`;
            const next = current.children.get(part) ?? dir();
            if (next.type !== 'dir') return `mkdir: cannot create directory '${path}': Not a directory`;
            current.children.set(part, next);
            current = next;
          }
          return;
        }
        const { node, parent, name } = locate(shell, path);
        if (node) return `mkdir: cannot create directory '${path}': File exists`;
        if (!parent) return `mkdir: cannot create directory '${path}': No such file or directory`;
        if (!canWrite(parent, root)) return `mkdir: cannot create directory '${path}': Permission denied`;
        parent.children.set(name, dir());
      });
    },
  },

  rmdir: {
    help: 'remove empty directories',
    run: ({ shell, args }) => {
      if (!args.length) return fail('rmdir: missing operand');
      return each(args, (path) => {
        const { full, node, parent, name } = locate(shell, path);
        if (!node || !parent) return `rmdir: failed to remove '${path}': No such file or directory`;
        if (node.type !== 'dir') return `rmdir: failed to remove '${path}': Not a directory`;
        if (node.children.size) return `rmdir: failed to remove '${path}': Directory not empty`;
        if (contains(full, shell.cwd)) return `rmdir: failed to remove '${path}': Device or resource busy`;
        parent.children.delete(name);
      });
    },
  },

  touch: {
    help: 'create empty files',
    run: ({ shell, args, root }) => {
      if (!args.length) return fail('touch: missing file operand');
      return each(args, (path) => {
        const { node, parent, name } = locate(shell, path);
        if (node) return;
        if (!parent || path.endsWith('/')) return `touch: cannot touch '${path}': No such file or directory`;
        if (!canWrite(parent, root)) return `touch: cannot touch '${path}': Permission denied`;
        parent.children.set(name, file());
      });
    },
  },

  cp: copyOrMove('cp', 'copy files (-r)'),
  mv: copyOrMove('mv', 'move or rename'),

  rm: {
    help: 'remove files (-r -f), no trash!',
    run: ({ shell, args, root }) => {
      const { error, flags, rest } = options('rm', args, 'rRfv');
      if (error) return error;
      const force = flags.has('f');
      if (!rest.length) return force ? done() : fail('rm: missing operand');
      return each(rest, (path) => {
        const { full, node, parent, name } = locate(shell, path, false);
        if (!node || !parent) return force ? undefined : `rm: cannot remove '${path}': No such file or directory`;
        if (contains(full, shell.cwd)) return `rm: refusing to remove '${path}': you are inside it`;
        if (node.type === 'dir' && !flags.has('r') && !flags.has('R')) return `rm: cannot remove '${path}': Is a directory`;
        if (!canWrite(parent, root)) return `rm: cannot remove '${path}': Permission denied`;
        parent.children.delete(name);
      });
    },
  },

  cat: {
    help: 'print file contents (-n)',
    run: (context) => {
      const { error, flags, rest } = options('cat', context.args, 'n');
      if (error) return error;
      const { texts, errors } = read(context, 'cat', rest);
      let out = texts.flatMap(({ text }) => lines(text));
      if (flags.has('n')) out = out.map((line, i) => `${String(i + 1).padStart(6)}  ${line}`);
      return reply(out, errors);
    },
  },

  head: headOrTail('head', 'first lines (-n N)'),
  tail: headOrTail('tail', 'last lines (-n N)'),

  grep: {
    help: 'search text (-i -n -v -r -c)',
    run: (context) => {
      const { error, flags, rest } = options('grep', context.args, 'invrRcE');
      if (error) return error;
      const [pattern, ...paths] = rest;
      if (pattern === undefined) return fail('usage: grep [-invrc] pattern [file ...]');
      const recursive = flags.has('r') || flags.has('R');
      const targets = [...paths];
      if (recursive) {
        targets.length = 0;
        for (const path of paths.length ? paths : ['.']) {
          const { node } = locate(context.shell, path);
          if (!node) targets.push(path);
          else walk(path, node, (p, n) => n.type === 'file' && targets.push(p));
        }
      }
      const { texts, errors } = recursive && !targets.length ? { texts: [], errors: [] } : read(context, 'grep', targets);
      // Oddiy matn qidiruvi: foydalanuvchi regexi brauzerni qotirib qo'ymasligi uchun
      const needle = flags.has('i') ? pattern.toLowerCase() : pattern;
      const out: string[] = [];
      let found = false;
      for (const { path, text } of texts) {
        const hits = lines(text)
          .map((line, i) => ({ line, number: i + 1 }))
          .filter(({ line }) => matches(flags.has('i') ? line.toLowerCase() : line, needle) !== flags.has('v'));
        found ||= hits.length > 0;
        const prefix = recursive || targets.length > 1 ? `${path}:` : '';
        if (flags.has('c')) out.push(prefix + hits.length);
        else out.push(...hits.map(({ line, number }) => `${prefix}${flags.has('n') ? `${number}:` : ''}${line}`));
      }
      return reply(out, errors, found && !errors.length);
    },
  },

  find: {
    help: 'find files: find [path] -name "*.log" -type f',
    run: ({ shell, args }) => {
      const roots: string[] = [];
      let i = 0;
      while (i < args.length && !args[i].startsWith('-')) roots.push(args[i++]);
      let name: RegExp | undefined;
      let type: string | undefined;
      for (; i < args.length; i += 2) {
        const value = args[i + 1];
        if (value === undefined) return fail(`find: missing argument to '${args[i]}'`);
        if (args[i] === '-name') name = wildcard(value);
        else if (args[i] === '-iname') name = wildcard(value, 'i');
        else if (args[i] === '-type' && (value === 'f' || value === 'd')) type = value === 'f' ? 'file' : 'dir';
        else return fail(`find: unknown predicate '${args[i]}'`);
      }
      const out: string[] = [];
      const errors: string[] = [];
      for (const start of roots.length ? roots : ['.']) {
        const { node } = locate(shell, start);
        if (!node) errors.push(noEntry('find', start));
        else
          walk(start, node, (path, n) => {
            const base = path.split('/').pop() || path;
            if ((!name || name.test(base)) && (!type || n.type === type)) out.push(path);
          });
      }
      return reply(out, errors);
    },
  },

  tree: {
    help: 'show directory tree',
    run: ({ shell, args, tty }) => {
      const start = args[0] ?? '.';
      const { node } = locate(shell, start);
      if (!node || node.type !== 'dir') return fail(`${start} [error opening dir]`);
      const out = [start];
      const draw = (current: FsNode, indent: string) => {
        if (current.type !== 'dir') return;
        const entries = [...current.children].filter(([n]) => !n.startsWith('.')).sort(([a], [b]) => a.localeCompare(b));
        entries.forEach(([n, child], i) => {
          const last = i === entries.length - 1;
          out.push(`${indent}${last ? '└── ' : '├── '}${paint(n, child, tty)}`);
          draw(child, indent + (last ? '    ' : '│   '));
        });
      };
      draw(node, '');
      return done(out.join('\n'));
    },
  },

  wc: {
    help: 'count lines, words, bytes (-l -w -c)',
    run: (context) => {
      const { error, flags, rest } = options('wc', context.args, 'lwc');
      if (error) return error;
      const { texts, errors } = read(context, 'wc', rest);
      const out = texts.map(({ path, text }) => {
        // Pipe'dagi matnda oxirgi yangi qator yo'q, shuning uchun qo'shib sanaymiz
        const full = path === '-' && text ? text + '\n' : text;
        const counts = { l: full.split('\n').length - 1, w: full.split(/\s+/).filter(Boolean).length, c: new TextEncoder().encode(full).length };
        const chosen = (['l', 'w', 'c'] as const).filter((k) => !flags.size || flags.has(k)).map((k) => counts[k]);
        return (chosen.length === 1 ? String(chosen[0]) : chosen.map((n) => String(n).padStart(7)).join('')) + (path === '-' ? '' : ` ${path}`);
      });
      return reply(out, errors);
    },
  },

  sort: {
    help: 'sort lines (-r -n -u)',
    run: (context) => {
      const { error, flags, rest } = options('sort', context.args, 'rnu');
      if (error) return error;
      const { texts, errors } = read(context, 'sort', rest);
      let out = texts.flatMap(({ text }) => lines(text)).sort((a, b) => (flags.has('n') ? parseFloat(a) - parseFloat(b) : a.localeCompare(b)));
      if (flags.has('u')) out = [...new Set(out)];
      if (flags.has('r')) out.reverse();
      return reply(out, errors);
    },
  },

  uniq: {
    help: 'drop repeated adjacent lines (-c)',
    run: (context) => {
      const { error, flags, rest } = options('uniq', context.args, 'c');
      if (error) return error;
      const { texts, errors } = read(context, 'uniq', rest);
      const groups: [string, number][] = [];
      for (const line of texts.flatMap(({ text }) => lines(text))) {
        const last = groups[groups.length - 1];
        if (last?.[0] === line) last[1]++;
        else groups.push([line, 1]);
      }
      return reply(groups.map(([line, n]) => (flags.has('c') ? `${String(n).padStart(7)} ${line}` : line)), errors);
    },
  },

  chmod: {
    help: 'change permissions: chmod 600 file, chmod +x file',
    run: ({ shell, args, root }) => {
      const [spec, ...paths] = args;
      if (!spec || !paths.length) return fail('chmod: missing operand');
      return each(paths, (path) => {
        const { node } = locate(shell, path);
        if (!node) return `chmod: cannot access '${path}': No such file or directory`;
        if (node.owner && !root) return `chmod: changing permissions of '${path}': Operation not permitted`;
        if (!chmod(node, spec)) return `chmod: invalid mode: '${spec}'`;
      });
    },
  },

  base64: {
    help: 'encode or decode (-d / -D)',
    run: (context) => {
      const { error, flags, rest } = options('base64', context.args, 'dD');
      if (error) return error;
      const { texts, errors } = read(context, 'base64', rest);
      if (errors.length) return fail(errors.join('\n'));
      const text = texts.map((t) => t.text).join('');
      try {
        if (flags.has('d') || flags.has('D')) {
          const bytes = Uint8Array.from(atob(text.replace(/\s/g, '')), (c) => c.charCodeAt(0));
          return done(new TextDecoder().decode(bytes).replace(/\n$/, ''));
        }
        // echo | base64 haqiqiy terminaldagidek yangi qatorni ham kodlaydi
        const source = !rest.length && text ? text + '\n' : text;
        return done(btoa(String.fromCharCode(...new TextEncoder().encode(source))));
      } catch {
        return fail('base64: invalid input');
      }
    },
  },

  whoami: { help: 'current user', run: ({ root }) => done(root ? 'root' : 'agent') },
  id: { help: 'user and group ids', run: ({ shell }) => done(shell.os === 'macos' ? 'uid=501(agent) gid=20(staff) groups=20(staff),80(admin)' : 'uid=1000(agent) gid=1000(agent) groups=1000(agent),27(sudo)') },
  hostname: { help: 'machine name', run: ({ shell }) => done(shell.os === 'macos' ? 'cyber-mac.local' : 'cyber') },
  uname: {
    help: 'system name (-a)',
    run: ({ shell, args }) => {
      const mac = shell.os === 'macos';
      if (args.includes('-a')) return done(mac ? 'Darwin cyber-mac.local 25.0.0 Darwin Kernel arm64' : 'Linux cyber 6.8.0-kali x86_64 GNU/Linux');
      return done(mac ? 'Darwin' : 'Linux');
    },
  },
  date: { help: 'current date and time', run: () => done(new Date().toString().replace(/ GMT.*$/, '')) },
  env: { help: 'environment variables', run: ({ shell }) => done(Object.entries(variablesOf(shell)).map(([k, v]) => `${k}=${v}`).join('\n')) },
  df: { help: 'disk space (-h)', run: () => done('Filesystem      Size  Used Avail Use% Mounted on\n/dev/sda1        50G   18G   30G  38% /') },

  ps: {
    help: 'list processes (aux)',
    run: ({ shell }) =>
      done(['USER       PID  %CPU COMMAND', ...shell.processes.map((p) => `${p.user.padEnd(8)} ${String(p.pid).padStart(5)} ${p.cpu.toFixed(1).padStart(5)} ${p.name}`)].join('\n')),
  },
  kill: {
    help: 'stop a process: kill [-9] PID',
    run: ({ shell, args, root }) => {
      const ids = args.filter((a) => !a.startsWith('-'));
      if (!ids.length) return fail('kill: usage: kill [-9] pid');
      return each(ids, (id) => {
        const index = shell.processes.findIndex((p) => String(p.pid) === id);
        if (index < 0) return `kill: (${id}) - No such process`;
        if (shell.processes[index].pid === 1 || (shell.processes[index].user === 'root' && !root)) return `kill: (${id}) - Operation not permitted`;
        shell.processes.splice(index, 1);
      });
    },
  },

  ping: { help: 'check a host (simulated): ping -c 4 host', run: ({ shell, args }) => ping(shell, args) },
  curl: {
    help: 'fetch a URL (simulated)',
    run: ({ args }) => {
      const url = args.find((a) => !a.startsWith('-'));
      if (!url) return fail("curl: try 'curl --help' for more information");
      const host = url.replace(/^\w+:\/\//, '').split(/[/:]/)[0];
      if (!addressOf(host)) return fail(`curl: (6) Could not resolve host: ${host}`);
      if (args.includes('-I')) return done('HTTP/1.1 200 OK\nServer: nginx\nContent-Type: text/html');
      return done(`<html><body><h1>${host}</h1><!-- simulated page --></body></html>`);
    },
  },

};

export const linux: Record<string, Command> = {
  ip: {
    help: 'network interfaces: ip a',
    run: ({ args }) =>
      args[0] === 'a' || args[0] === 'addr'
        ? done('1: lo: <LOOPBACK,UP>\n    inet 127.0.0.1/8\n2: eth0: <BROADCAST,MULTICAST,UP>\n    inet 10.0.0.2/24')
        : fail('Usage: ip [ a | addr ]'),
  },
  ifconfig: { help: 'network interfaces', run: () => done('eth0: flags=4163<UP,RUNNING>\n        inet 10.0.0.2  netmask 255.255.255.0\nlo: flags=73<UP,LOOPBACK>\n        inet 127.0.0.1  netmask 255.0.0.0') },
  ss: { help: 'open ports: ss -tuln', run: () => done('Netid State  Local Address:Port\ntcp   LISTEN 0.0.0.0:22\ntcp   LISTEN 0.0.0.0:80\ntcp   LISTEN 127.0.0.1:5432\ntcp   LISTEN 0.0.0.0:4444') },
  free: { help: 'memory usage (-h)', run: () => done('              total   used   free\nMem:          7.7Gi  2.1Gi  4.9Gi\nSwap:         2.0Gi     0B  2.0Gi') },
};

export const macos: Record<string, Command> = {
  ifconfig: { help: 'network interfaces', run: () => done('lo0: flags=8049<UP,LOOPBACK>\n\tinet 127.0.0.1 netmask 0xff000000\nen0: flags=8863<UP,BROADCAST,RUNNING>\n\tinet 10.0.0.2 netmask 0xffffff00 broadcast 10.0.0.255') },
  lsof: { help: 'open files and ports: lsof -i', run: () => done('COMMAND  PID  USER   NAME\nnginx    733  www    TCP *:80 (LISTEN)\nxmrig   1337  nobody TCP *:4444 (LISTEN)') },
  sw_vers: { help: 'macOS version', run: () => done('ProductName:\t\tmacOS\nProductVersion:\t\t26.0') },
  open: {
    help: 'open a file or folder',
    run: ({ shell, args }) => {
      if (!args.length) return fail('Usage: open <file|folder>');
      const { node } = locate(shell, args[args.length - 1]);
      return node ? done(`[Finder] ${args[args.length - 1]} opened (simulated)`) : fail(`The file ${args[args.length - 1]} does not exist.`);
    },
  },
  pbcopy: {
    help: 'copy pipe input to clipboard',
    run: ({ shell, stdin }) => {
      shell.clipboard = stdin ?? '';
      return done();
    },
  },
  pbpaste: { help: 'print clipboard', run: ({ shell }) => done(shell.clipboard || undefined) },
  say: { help: 'speak text (simulated)', run: ({ args }) => done(`🔊 ${args.join(' ')}`) },
  brew: {
    help: 'package manager (simulated)',
    run: ({ args }) => {
      const [action, name] = args;
      if (action === 'list') return done('git  nmap  wget');
      if (action === 'install' && name) return done(`==> Downloading ${name}\n==> Pouring ${name}\n🍺  ${name} installed (simulated)`);
      return fail('Usage: brew list | brew install <formula>');
    },
  },
};

