import { addressOf, contains, done, each, fail, lines, locate, transfer, type Command, type Reply, type Shell, type TransferError } from './core';
import { dir, type FsNode } from './fs';
import { wildcard } from './unix';

export const toWindows = (path: string) => 'C:' + path.replace(/\//g, '\\');
export const fromWindows = (path: string) => path.replace(/^c:/i, '').replace(/\\/g, '/') || (path ? '/' : '');

/** /s, /q kabi kalitlarni yo'llardan ajratadi */
function parse(args: string[]) {
  const switches = new Set<string>();
  const paths: string[] = [];
  for (const arg of args) {
    if (/^\/[a-z?](:.*)?$/i.test(arg)) switches.add(arg[1].toLowerCase());
    else paths.push(fromWindows(arg));
  }
  return { switches, paths };
}

const notFound = 'The system cannot find the file specified.';
const noPath = 'The system cannot find the path specified.';
const syntax = 'The syntax of the command is incorrect.';

const messages: Record<TransferError, string> = {
  missing: notFound,
  'omit-dir': 'Access is denied.',
  'no-target': noPath,
  same: 'The file cannot be copied onto itself.',
  inside: 'Access is denied.',
  busy: 'The process cannot access the file because it is being used by another process.',
  conflict: 'Access is denied.',
  denied: 'Access is denied.',
};

const sizeOf = (node: FsNode) => (node.type === 'dir' ? 0 : new TextEncoder().encode(node.content).length);

function read(shell: Shell, paths: string[], stdin?: string) {
  const texts: { path: string; text: string }[] = [];
  const errors: string[] = [];
  if (!paths.length) texts.push({ path: '', text: stdin ?? '' });
  for (const path of paths) {
    const { node } = locate(shell, path);
    if (!node) errors.push(notFound);
    else if (node.type === 'dir') errors.push('Access is denied.');
    else texts.push({ path, text: node.content });
  }
  return { texts, errors };
}

const reply = (out: string[], errors: string[], ok = !errors.length): Reply => ({
  out: out.length ? out.join('\n') : undefined,
  err: errors.length ? errors.join('\n') : undefined,
  ok,
});

const cd: Command = {
  help: 'Displays or changes the current directory (cd ..)',
  run: ({ shell, args }) => {
    const rest = args.filter((a) => a.toLowerCase() !== '/d');
    if (!rest.length) return done(toWindows(shell.cwd));
    const { full, node } = locate(shell, fromWindows(rest.join(' ')));
    if (!node) return fail(noPath);
    if (node.type !== 'dir') return fail('The directory name is invalid.');
    shell.cwd = full;
    return done();
  },
};

const mkdir: Command = {
  help: 'Creates a directory',
  run: ({ shell, args }) => {
    const { paths } = parse(args);
    if (!paths.length) return fail(syntax);
    return each(paths, (path) => {
      const { full, node } = locate(shell, path);
      if (node) return `A subdirectory or file ${toWindows(full)} already exists.`;
      let current = shell.root;
      for (const part of full.split('/').filter(Boolean)) {
        const next = current.children.get(part) ?? dir();
        if (next.type !== 'dir') return noPath;
        current.children.set(part, next);
        current = next;
      }
    });
  },
};

const rmdir: Command = {
  help: 'Removes a directory (/s /q)',
  run: ({ shell, args }) => {
    const { switches, paths } = parse(args);
    if (!paths.length) return fail(syntax);
    return each(paths, (path) => {
      const { full, node, parent, name } = locate(shell, path);
      if (!node || !parent) return notFound;
      if (node.type !== 'dir') return 'The directory name is invalid.';
      if (contains(full, shell.cwd)) return messages.busy;
      if (node.children.size && !switches.has('s')) return 'The directory is not empty.';
      if (switches.has('s') && !switches.has('q')) return 'Simulator cannot ask "Are you sure?". Add /q.';
      parent.children.delete(name);
    });
  },
};

const del: Command = {
  help: 'Deletes files (/q), no recycle bin!',
  run: ({ shell, args }) => {
    const { switches, paths } = parse(args);
    if (!paths.length) return fail(syntax);
    return each(paths, (path) => {
      const { node, parent, name } = locate(shell, path);
      if (!node || !parent) return `Could Not Find ${path.replace(/\//g, '\\')}`;
      if (node.type === 'file') {
        parent.children.delete(name);
        return;
      }
      if (!switches.has('q')) return 'Simulator cannot ask "Are you sure?". Add /q.';
      for (const [child, value] of node.children) if (value.type === 'file') node.children.delete(child);
    });
  },
};

function copyOrMove(move: boolean, help: string): Command {
  return {
    help,
    run: ({ shell, args }) => {
      const { paths } = parse(args);
      if (!paths.length || paths.length > 2) return fail(syntax);
      const problem = transfer(shell, paths[0], paths[1] ?? '.', { move, recursive: false });
      if (problem) return fail(messages[problem]);
      return done(`        1 file(s) ${move ? 'moved' : 'copied'}.`);
    },
  };
}

const type: Command = {
  help: 'Displays the contents of a file',
  run: ({ shell, args }) => {
    const { paths } = parse(args);
    if (!paths.length) return fail(syntax);
    const { texts, errors } = read(shell, paths);
    return reply(texts.flatMap(({ text }) => lines(text)), errors);
  },
};

const ipconfig: Command = {
  help: 'Shows network configuration (/all)',
  run: ({ args }) => {
    const all = args.some((a) => a.toLowerCase() === '/all');
    return done(
      [
        'Windows IP Configuration', '', 'Ethernet adapter Ethernet:', '',
        ...(all ? ['   Physical Address. . . . . . . . . : 00-1A-2B-3C-4D-5E'] : []),
        '   IPv4 Address. . . . . . . . . . . : 10.0.0.2',
        '   Subnet Mask . . . . . . . . . . . : 255.255.255.0',
        '   Default Gateway . . . . . . . . . : 10.0.0.1',
      ].join('\n'),
    );
  },
};

export const windows: Record<string, Command> = {
  dir: {
    help: 'Lists files and folders (/a /b)',
    run: ({ shell, args }) => {
      const { switches, paths } = parse(args);
      const target = paths[0] ?? '.';
      let { full, node, name } = locate(shell, target);
      let filter: RegExp | undefined;
      if (/[*?]/.test(name)) {
        const parentPath = full.slice(0, full.lastIndexOf('/')) || '/';
        filter = wildcard(name, 'i');
        ({ full, node } = locate(shell, parentPath));
      }
      if (!node) return fail('File Not Found');
      const single = node.type === 'file';
      const all: [string, FsNode][] = node.type === 'dir' ? [...node.children] : [[name, node]];
      const entries = all
        .filter(([n, child]) => (switches.has('a') || !child.hidden) && (!filter || filter.test(n)))
        .sort(([a], [b]) => a.localeCompare(b));
      if (filter && !entries.length) return fail('File Not Found');
      if (switches.has('b')) return done(entries.map(([n]) => n).join('\n') || undefined);
      const files = entries.filter(([, n]) => n.type === 'file');
      const rows = entries.map(([n, child]) =>
        `12/05/2026  09:45 PM    ${child.type === 'dir' ? '<DIR>         ' : String(sizeOf(child)).padStart(14)} ${n}`,
      );
      const folder = single ? full.slice(0, full.lastIndexOf('/')) || '/' : full;
      return done(
        [
          ' Volume in drive C has no label.', '', ` Directory of ${toWindows(folder)}`, '', ...rows,
          `${String(files.length).padStart(16)} File(s) ${String(files.reduce((s, [, n]) => s + sizeOf(n), 0)).padStart(14)} bytes`,
          `${String(entries.length - files.length).padStart(16)} Dir(s)`,
        ].join('\n'),
      );
    },
  },
  cd,
  chdir: cd,
  mkdir,
  md: mkdir,
  rmdir,
  rd: rmdir,
  del,
  erase: del,
  copy: copyOrMove(false, 'Copies a file'),
  move: copyOrMove(true, 'Moves files and folders'),
  ren: {
    help: 'Renames a file: ren old new',
    run: ({ shell, args }) => {
      const { paths } = parse(args);
      if (paths.length !== 2 || paths[1].includes('/')) return fail(syntax);
      const { node, parent, name } = locate(shell, paths[0]);
      if (!node || !parent) return fail(notFound);
      if ([...parent.children.keys()].some((k) => k !== name && k.toLowerCase() === paths[1].toLowerCase())) return fail('A duplicate file name exists, or the file cannot be found.');
      parent.children.delete(name);
      parent.children.set(paths[1], node);
      return done();
    },
  },
  type,
  more: { help: 'Displays output', run: ({ shell, args, stdin }) => (args.length ? type.run({ shell, args, tty: false }) : done(stdin)) },
  findstr: {
    help: 'Searches text (/i /n /v)',
    run: ({ shell, args, stdin }) => {
      const switches = new Set(args.filter((a) => /^\/[a-z]$/i.test(a)).map((a) => a[1].toLowerCase()));
      const [pattern, ...paths] = args.filter((a) => !/^\/[a-z]$/i.test(a));
      if (pattern === undefined) return fail('FINDSTR: Bad command line');
      const { texts, errors } = read(shell, paths.map(fromWindows), stdin);
      const needles = pattern.split(' ').filter(Boolean).map((n) => (switches.has('i') ? n.toLowerCase() : n));
      const out: string[] = [];
      for (const { path, text } of texts) {
        lines(text).forEach((line, i) => {
          const value = switches.has('i') ? line.toLowerCase() : line;
          if (needles.some((n) => value.includes(n)) !== switches.has('v'))
            out.push(`${paths.length > 1 ? `${path}:` : ''}${switches.has('n') ? `${i + 1}:` : ''}${line}`);
        });
      }
      return reply(out, errors, out.length > 0);
    },
  },
  sort: { help: 'Sorts lines', run: ({ shell, args, stdin }) => {
    const { switches, paths } = parse(args);
    const { texts, errors } = read(shell, paths, stdin);
    const out = texts.flatMap(({ text }) => lines(text)).sort((a, b) => a.localeCompare(b));
    return reply(switches.has('r') ? out.reverse() : out, errors);
  } },
  tree: {
    help: 'Shows folder structure (/f)',
    run: ({ shell, args }) => {
      const { switches, paths } = parse(args);
      const { full, node } = locate(shell, paths[0] ?? '.');
      if (!node || node.type !== 'dir') return fail(noPath);
      const out = ['Folder PATH listing', toWindows(full)];
      const draw = (current: FsNode, indent: string) => {
        if (current.type !== 'dir') return;
        const entries = [...current.children]
          .filter(([, n]) => !n.hidden && (switches.has('f') || n.type === 'dir'))
          .sort(([a], [b]) => a.localeCompare(b));
        entries.forEach(([n, child], i) => {
          const last = i === entries.length - 1;
          out.push(`${indent}${last ? '└───' : '├───'}${n}`);
          draw(child, indent + (last ? '    ' : '│   '));
        });
      };
      draw(node, '');
      return done(out.join('\n'));
    },
  },
  attrib: {
    help: 'Shows or changes attributes (+h -h +r -r)',
    run: ({ shell, args }) => {
      const changes = args.filter((a) => /^[+-][hr]$/i.test(a)).map((a) => a.toLowerCase());
      const paths = args.filter((a) => !/^[+-][hr]$/i.test(a)).map(fromWindows);
      const show = (n: FsNode, path: string) => `${n.type === 'file' ? 'A' : ' '}  ${n.hidden ? 'H' : ' '}${n.mode & 0o200 ? ' ' : 'R'}       ${toWindows(path)}`;
      if (!paths.length) {
        const here = locate(shell, '.');
        if (here.node?.type !== 'dir') return fail(noPath);
        return done([...here.node.children].filter(([, n]) => n.type === 'file').map(([name, n]) => show(n, `${here.full}/${name}`)).join('\n') || undefined);
      }
      const out: string[] = [];
      const result = each(paths, (path) => {
        const { full, node } = locate(shell, path);
        if (!node) return `File not found - ${path}`;
        if (!changes.length) out.push(show(node, full));
        for (const change of changes) {
          if (change[1] === 'h') node.hidden = change[0] === '+';
          else node.mode = change[0] === '+' ? node.mode & ~0o222 : node.mode | 0o200;
        }
      });
      return { ...result, out: out.join('\n') || undefined };
    },
  },
  whoami: { help: 'Shows the current user', run: () => done('cyber\\agent') },
  hostname: { help: 'Shows the computer name', run: () => done('CYBER') },
  ver: { help: 'Shows the Windows version', run: () => done('\nMicrosoft Windows [Version 10.0.26100.1]') },
  date: { help: 'Shows the date (/t)', run: () => done(new Date().toLocaleDateString('en-US')) },
  time: { help: 'Shows the time (/t)', run: () => done(new Date().toLocaleTimeString('en-US')) },
  set: { help: 'Shows environment variables', run: ({ shell }) => done(`CD=${toWindows(shell.cwd)}\nCOMPUTERNAME=CYBER\nUSERNAME=agent\nUSERPROFILE=C:\\Users\\agent`) },
  where: {
    help: 'Locates a command',
    run: ({ args }) => {
      const name = args[0]?.toLowerCase();
      return name && Object.hasOwn(windows, name) ? done(`C:\\Windows\\System32\\${name}.exe`) : fail('INFO: Could not find files for the given pattern(s).');
    },
  },
  systeminfo: { help: 'Shows system information', run: () => done('Host Name:                 CYBER\nOS Name:                   Microsoft Windows 11 Pro\nOS Version:                10.0.26100\nSystem Type:               x64-based PC\nTotal Physical Memory:     8,192 MB') },
  ipconfig,
  netstat: { help: 'Shows connections (-ano)', run: () => done('Active Connections\n\n  Proto  Local Address      State           PID\n  TCP    0.0.0.0:135        LISTENING       4\n  TCP    0.0.0.0:445        LISTENING       4\n  TCP    0.0.0.0:4444       LISTENING       1337') },
  ping: {
    help: 'Checks a host (simulated)',
    run: ({ args }) => {
      const host = args[args.length - 1];
      if (!host) return fail('Usage: ping target_name');
      const ip = addressOf(host);
      if (!ip) return fail(`Ping request could not find host ${host}. Please check the name and try again.`);
      return done(
        [`\nPinging ${host} [${ip}] with 32 bytes of data:`, ...Array(4).fill(`Reply from ${ip}: bytes=32 time=12ms TTL=64`), '', `Ping statistics for ${ip}:`, '    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss)'].join('\n'),
      );
    },
  },
  tasklist: {
    help: 'Lists processes',
    run: ({ shell }) =>
      done(['Image Name                     PID   CPU', '========================= ======== =====', ...shell.processes.map((p) => `${p.name.padEnd(25)} ${String(p.pid).padStart(8)} ${p.cpu.toFixed(1).padStart(5)}`)].join('\n')),
  },
  taskkill: {
    help: 'Stops a process: taskkill /PID 123 /F',
    run: ({ shell, args }) => {
      const lower = args.map((a) => a.toLowerCase());
      const byId = lower.indexOf('/pid');
      const byName = lower.indexOf('/im');
      const value = args[(byId >= 0 ? byId : byName) + 1];
      if ((byId < 0 && byName < 0) || !value) return fail('ERROR: Invalid syntax. Type "taskkill /PID <id> /F".');
      const index = shell.processes.findIndex((p) => (byId >= 0 ? String(p.pid) === value : p.name.toLowerCase() === value.toLowerCase()));
      if (index < 0) return fail(`ERROR: The process "${value}" not found.`);
      const process = shell.processes[index];
      if (process.user === 'SYSTEM') return fail('ERROR: Access is denied.');
      shell.processes.splice(index, 1);
      return done(`SUCCESS: The process with PID ${process.pid} has been terminated.`);
    },
  },
};
