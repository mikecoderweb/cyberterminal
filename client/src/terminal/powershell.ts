// PowerShell simulyatsiyasi. Haqiqiysidan soddaroq: pipe obyekt emas, matn uzatadi
import { addressOf, contains, done, each, fail, lines, locate, transfer, writeFile, type Command, type Reply, type Shell } from './core';
import { dir, file, type FsNode } from './fs';
import { sha256 } from './sha256';
import { fromWindows, toWindows } from './windows';

const VALUED = new Set(['path', 'value', 'pattern', 'name', 'id', 'itemtype', 'destination', 'newname', 'first', 'last', 'tail', 'totalcount', 'computername', 'count', 'localport', 'state']);

/** -Name qiymat, -Force kabi kalitlar va oddiy argumentlarni ajratadi */
function parse(args: string[]) {
  const named: Record<string, string> = {};
  const flags = new Set<string>();
  const rest: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const match = /^-([a-z]+)$/i.exec(args[i]);
    if (!match) rest.push(args[i]);
    else {
      const key = match[1].toLowerCase();
      if (VALUED.has(key) && i + 1 < args.length) named[key] = args[++i];
      else flags.add(key);
    }
  }
  return { named, flags, rest };
}

const missing = (cmdlet: string, path: string) => `${cmdlet} : Cannot find path '${path}' because it does not exist.`;
const need = (cmdlet: string, what: string) => fail(`${cmdlet} : Missing an argument for parameter '${what}'.`);
const table = (header: string[], rows: string[]) => done([...header, ...rows].join('\n'));

function read(shell: Shell, cmdlet: string, path: string) {
  const { node } = locate(shell, fromWindows(path));
  if (!node) return { error: missing(cmdlet, path) };
  if (node.type !== 'file') return { error: `${cmdlet} : '${path}' is a directory.` };
  return { text: node.content };
}

const command = (help: string, run: Command['run']): Command => ({ help, run });

const getLocation = command('Get-Location: current folder', ({ shell }) => done(`\nPath\n----\n${toWindows(shell.cwd)}\n`));

const setLocation = command('Set-Location: change folder', ({ shell, args }) => {
  const target = parse(args).rest[0] ?? parse(args).named.path ?? '~';
  const { full, node } = locate(shell, target === '~' ? shell.home : fromWindows(target));
  if (node?.type !== 'dir') return fail(missing('Set-Location', target));
  shell.cwd = full;
  return done();
});

const getChildItem = command('Get-ChildItem: list files (-Force shows hidden, -Recurse, -Name)', ({ shell, args }) => {
  const { named, flags, rest } = parse(args);
  const target = named.path ?? rest[0] ?? '.';
  const { full, node, name } = locate(shell, fromWindows(target));
  if (!node) return fail(missing('Get-ChildItem', target));
  const out: string[] = [];
  const walk = (current: FsNode, path: string, label: string) => {
    const entries: [string, FsNode][] = current.type === 'dir' ? [...current.children] : [[label, current]];
    const visible = entries.filter(([, n]) => flags.has('force') || !n.hidden).sort(([a], [b]) => a.localeCompare(b));
    if (flags.has('name')) out.push(...visible.map(([n]) => n));
    else if (visible.length) {
      out.push('', `    Directory: ${toWindows(path)}`, '', 'Mode          Length Name', '----          ------ ----');
      for (const [n, child] of visible) {
        const mode = `${child.type === 'dir' ? 'd' : '-'}a${child.hidden ? 'h' : '-'}${child.mode & 0o200 ? '-' : 'r'}-`;
        out.push(`${mode}  ${(child.type === 'file' ? String(child.content.length) : '').padStart(12)} ${n}`);
      }
    }
    if (flags.has('recurse') && current.type === 'dir')
      for (const [n, child] of visible) if (child.type === 'dir') walk(child, `${path === '/' ? '' : path}/${n}`, n);
  };
  walk(node, node.type === 'dir' ? full : full.slice(0, full.lastIndexOf('/')) || '/', name);
  return done(out.join('\n') || undefined);
});

function create(shell: Shell, path: string, folder: boolean, value: string, force: boolean): Reply {
  const { node, parent, name } = locate(shell, fromWindows(path));
  if (node && !(force && !folder && node.type === 'file')) return fail(`New-Item : An item with the name '${path}' already exists.`);
  if (!parent || !name) return fail(missing('New-Item', path));
  if (folder) parent.children.set(name, dir());
  else if (node?.type === 'file') node.content = value;
  else if (!writeFile(shell, fromWindows(path), value, false)) parent.children.set(name, file(value));
  return done(`Created: ${path}`);
}

const newItem = command('New-Item: create (-ItemType Directory|File, -Value)', ({ shell, args }) => {
  const { named, flags, rest } = parse(args);
  const path = named.path ?? named.name ?? rest[0];
  if (!path) return need('New-Item', 'Path');
  return create(shell, path, /^dir/i.test(named.itemtype ?? ''), named.value ?? '', flags.has('force'));
});

const mkdir = command('mkdir: create a folder', ({ shell, args }) => (args[0] ? create(shell, args[0], true, '', false) : need('mkdir', 'Path')));

const removeItem = command('Remove-Item: delete (-Recurse for folders). No recycle bin!', ({ shell, args }) => {
  const { named, flags, rest } = parse(args);
  const paths = named.path ? [named.path] : rest;
  if (!paths.length) return need('Remove-Item', 'Path');
  return each(paths, (path) => {
    const { full, node, parent, name } = locate(shell, fromWindows(path), false);
    if (!node || !parent) return missing('Remove-Item', path);
    if (contains(full, shell.cwd)) return 'Remove-Item : The item is in use.';
    if (node.type === 'dir' && node.children.size && !flags.has('recurse')) return 'Remove-Item : The folder is not empty. Use -Recurse.';
    parent.children.delete(name);
  });
});

const copyOrMove = (move: boolean, name: string) =>
  command(`${name}: ${move ? 'move' : 'copy (-Recurse for folders)'}`, ({ shell, args }) => {
    const { named, flags, rest } = parse(args);
    const [from = named.path, to = named.destination] = named.path ? [named.path, rest[0] ?? named.destination] : rest;
    if (!from || !to) return need(name, 'Destination');
    const problem = transfer(shell, fromWindows(from), fromWindows(to), { move, recursive: move || flags.has('recurse') });
    return problem ? fail(problem === 'missing' ? missing(name, from) : `${name} : Cannot complete the operation (${problem}).`) : done();
  });

const renameItem = command('Rename-Item: rename', ({ shell, args }) => {
  const { named, rest } = parse(args);
  const path = named.path ?? rest[0];
  const next = named.newname ?? rest[named.path ? 0 : 1];
  if (!path || !next || /[\\/]/.test(next)) return need('Rename-Item', 'NewName');
  const { node, parent, name } = locate(shell, fromWindows(path));
  if (!node || !parent) return fail(missing('Rename-Item', path));
  if (parent.children.has(next)) return fail('Rename-Item : That name already exists.');
  parent.children.delete(name);
  parent.children.set(next, node);
  return done();
});

const getContent = command('Get-Content: read a file (-TotalCount N, -Tail N)', ({ shell, args, stdin }) => {
  const { named, rest } = parse(args);
  const path = named.path ?? rest[0];
  if (!path) return stdin === undefined ? need('Get-Content', 'Path') : done(stdin);
  const found = read(shell, 'Get-Content', path);
  if (found.error !== undefined) return fail(found.error);
  let rows = lines(found.text!);
  if (named.totalcount) rows = rows.slice(0, Number(named.totalcount));
  if (named.tail) rows = rows.slice(-Number(named.tail));
  return done(rows.join('\n') || undefined);
});

const writeContent = (append: boolean, name: string) =>
  command(`${name}: ${append ? 'append to' : 'write'} a file: ${name} file -Value text`, ({ shell, args, stdin }) => {
    const { named, rest } = parse(args);
    const path = named.path ?? rest[0];
    const value = named.value ?? rest[named.path ? 0 : 1] ?? stdin;
    if (!path || value === undefined) return need(name, 'Value');
    return writeFile(shell, fromWindows(path), `${value}\n`, append) ? done() : fail(`${name} : Access is denied.`);
  });

const selectString = command('Select-String: search text: Select-String -Pattern word -Path file', ({ shell, args, stdin }) => {
  const { named, rest } = parse(args);
  const pattern = named.pattern ?? rest[0];
  const target = named.path ?? rest[named.pattern ? 0 : 1];
  if (!pattern) return need('Select-String', 'Pattern');
  let sources: { name: string; text: string }[] = [{ name: '', text: stdin ?? '' }];
  if (target) {
    // logs\*.log ko'rinishi
    if (target.includes('*')) {
      const slash = Math.max(target.lastIndexOf('\\'), target.lastIndexOf('/'));
      const folder = locate(shell, fromWindows(target.slice(0, slash + 1) || '.')).node;
      if (folder?.type !== 'dir') return fail(missing('Select-String', target));
      const suffix = target.slice(slash + 1).replace(/^\*/, '').toLowerCase();
      sources = [...folder.children].flatMap(([n, c]) => (c.type === 'file' && n.toLowerCase().endsWith(suffix) ? [{ name: n, text: c.content }] : []));
    } else {
      const found = read(shell, 'Select-String', target);
      if (found.error !== undefined) return fail(found.error);
      sources = [{ name: target, text: found.text! }];
    }
  }
  // Oddiy matn sifatida qidiriladi (katta-kichik harf farqsiz): foydalanuvchi regex'i bajarilmaydi
  const needle = pattern.toLowerCase();
  const out = sources.flatMap(({ name, text }) =>
    lines(text).flatMap((line, i) => (line.toLowerCase().includes(needle) ? [name ? `${name}:${i + 1}:${line}` : line] : [])),
  );
  return { out: out.join('\n') || undefined, ok: out.length > 0 };
});

const input = (shell: Shell, cmdlet: string, path: string | undefined, stdin?: string) => {
  if (!path) return { text: stdin ?? '' };
  return read(shell, cmdlet, path);
};

const sortObject = command('Sort-Object: sort lines (-Descending, -Unique)', ({ shell, args, stdin }) => {
  const { flags, rest } = parse(args);
  const found = input(shell, 'Sort-Object', rest[0], stdin);
  if (found.error !== undefined) return fail(found.error);
  let rows = lines(found.text!).sort((a, b) => a.localeCompare(b));
  if (flags.has('unique')) rows = [...new Set(rows)];
  if (flags.has('descending')) rows.reverse();
  return done(rows.join('\n') || undefined);
});

const selectObject = command('Select-Object: take lines (-First N, -Last N)', ({ args, stdin }) => {
  const { named } = parse(args);
  let rows = lines(stdin ?? '');
  if (named.first) rows = rows.slice(0, Number(named.first));
  if (named.last) rows = rows.slice(-Number(named.last));
  return done(rows.join('\n') || undefined);
});

const measureObject = command('Measure-Object: count lines (-Line)', ({ shell, args, stdin }) => {
  const found = input(shell, 'Measure-Object', parse(args).rest[0], stdin);
  return found.error !== undefined ? fail(found.error) : done(`\nLines\n-----\n${lines(found.text!).length}`);
});

const getProcess = command('Get-Process: running processes', ({ shell, args }) => {
  const { named, rest } = parse(args);
  const wanted = (named.name ?? rest[0])?.toLowerCase();
  const found = shell.processes.filter((p) => !wanted || p.name.replace(/\.exe$/i, '').toLowerCase() === wanted.replace(/\.exe$/, ''));
  if (!found.length) return fail(`Get-Process : Cannot find a process with the name "${wanted}".`);
  return table(['    Id   CPU(%) ProcessName', '    --   ------ -----------'], found.map((p) => `${String(p.pid).padStart(6)} ${p.cpu.toFixed(1).padStart(8)} ${p.name.replace(/\.exe$/i, '')}`));
});

const stopProcess = command('Stop-Process: stop (-Id N or -Name x)', ({ shell, args }) => {
  const { named, rest } = parse(args);
  const id = named.id ?? (/^\d+$/.test(rest[0] ?? '') ? rest[0] : undefined);
  const name = (named.name ?? (id ? undefined : rest[0]))?.toLowerCase().replace(/\.exe$/, '');
  if (!id && !name) return need('Stop-Process', 'Id');
  const index = shell.processes.findIndex((p) => (id ? String(p.pid) === id : p.name.toLowerCase().replace(/\.exe$/, '') === name));
  if (index < 0) return fail(`Stop-Process : Cannot find the process "${id ?? name}".`);
  if (shell.processes[index].user === 'SYSTEM') return fail('Stop-Process : Access is denied.');
  shell.processes.splice(index, 1);
  return done();
});

const findService = (shell: Shell, name: string) => Object.keys(shell.services).find((s) => s.toLowerCase() === name.toLowerCase());

const getService = command('Get-Service: services and their state', ({ shell, args }) => {
  const wanted = parse(args).named.name ?? parse(args).rest[0];
  const names = wanted ? [findService(shell, wanted)].filter((n): n is string => !!n) : Object.keys(shell.services);
  if (!names.length) return fail(`Get-Service : Cannot find any service with name '${wanted}'.`);
  return table(['Status   Name', '------   ----'], names.map((n) => `${(shell.services[n] ? 'Running' : 'Stopped').padEnd(9)}${n}`));
});

const switchService = (running: boolean, name: string) =>
  command(`${name}: ${running ? 'start' : 'stop'} a service`, ({ shell, args }) => {
    const wanted = parse(args).named.name ?? parse(args).rest[0];
    const found = wanted ? findService(shell, wanted) : undefined;
    if (!found) return fail(`${name} : Cannot find any service with name '${wanted ?? ''}'.`);
    shell.services[found] = running;
    return done();
  });

const testConnection = command('Test-Connection: ping a host (simulated)', ({ args }) => {
  const host = parse(args).named.computername ?? parse(args).rest[0];
  const ip = host ? addressOf(host) : undefined;
  if (!ip) return fail(`Test-Connection : Testing connection to '${host ?? ''}' failed: host not found.`);
  return done(Array(4).fill(`Reply from ${ip}: bytes=32 time=12ms TTL=64`).join('\n'));
});

const resolveDns = command('Resolve-DnsName: DNS lookup (simulated)', ({ args }) => {
  const host = parse(args).named.name ?? parse(args).rest[0];
  const ip = host ? addressOf(host) : undefined;
  return ip ? table(['Name                 Type  IPAddress', '----                 ----  ---------'], [`${host!.padEnd(21)}A     ${ip}`]) : fail(`Resolve-DnsName : ${host ?? ''} : DNS name does not exist`);
});

const tcp = command('Get-NetTCPConnection: ports and owning process', ({ args }) => {
  const { named } = parse(args);
  const rows = [['135', 'Listen', '4'], ['445', 'Listen', '4'], ['4444', 'Listen', '1337']].filter(
    ([port, state]) => (!named.localport || port === named.localport) && (!named.state || state.toLowerCase() === named.state.toLowerCase()),
  );
  return table(['LocalAddress LocalPort State   OwningProcess', '------------ --------- -----   -------------'], rows.map(([port, state, pid]) => `0.0.0.0      ${port.padEnd(10)}${state.padEnd(8)}${pid}`));
});

const netAddress = command('Get-NetIPAddress: IP addresses', () => done('IPAddress         : 10.0.0.2\nInterfaceAlias    : Ethernet\nPrefixLength      : 24\n\nIPAddress         : 127.0.0.1\nInterfaceAlias    : Loopback\nPrefixLength      : 8'));

const fileHash = command('Get-FileHash: SHA256 of a file', ({ shell, args }) => {
  const path = parse(args).named.path ?? parse(args).rest[0];
  if (!path) return need('Get-FileHash', 'Path');
  const found = read(shell, 'Get-FileHash', path);
  return found.error !== undefined ? fail(found.error) : done(`Algorithm : SHA256\nHash      : ${sha256(found.text!).toUpperCase()}\nPath      : ${path}`);
});

/** [asosiy nom, buyruq, qisqa taxalluslar] */
const cmdlets: [string, Command, string[]][] = [
  ['Get-Location', getLocation, ['pwd', 'gl']],
  ['Set-Location', setLocation, ['cd', 'sl', 'chdir']],
  ['Get-ChildItem', getChildItem, ['ls', 'dir', 'gci']],
  ['New-Item', newItem, ['ni']],
  ['mkdir', mkdir, ['md']],
  ['Remove-Item', removeItem, ['rm', 'del', 'ri', 'rmdir']],
  ['Copy-Item', copyOrMove(false, 'Copy-Item'), ['cp', 'copy', 'cpi']],
  ['Move-Item', copyOrMove(true, 'Move-Item'), ['mv', 'move', 'mi']],
  ['Rename-Item', renameItem, ['ren', 'rni']],
  ['Get-Content', getContent, ['cat', 'type', 'gc']],
  ['Set-Content', writeContent(false, 'Set-Content'), []],
  ['Add-Content', writeContent(true, 'Add-Content'), ['ac']],
  ['Select-String', selectString, ['sls']],
  ['Sort-Object', sortObject, ['sort']],
  ['Select-Object', selectObject, ['select']],
  ['Measure-Object', measureObject, ['measure']],
  ['Write-Output', command('Write-Output: print text', ({ args }) => done(args.join(' '))), ['echo', 'write']],
  ['Get-Process', getProcess, ['ps', 'gps']],
  ['Stop-Process', stopProcess, ['kill', 'spps']],
  ['Get-Service', getService, ['gsv']],
  ['Start-Service', switchService(true, 'Start-Service'), ['sasv']],
  ['Stop-Service', switchService(false, 'Stop-Service'), ['spsv']],
  ['Test-Connection', testConnection, ['ping']],
  ['Resolve-DnsName', resolveDns, ['nslookup']],
  ['Get-NetTCPConnection', tcp, []],
  ['Get-NetIPAddress', netAddress, ['ipconfig']],
  ['Get-FileHash', fileHash, []],
  ['Get-Date', command('Get-Date: date and time', () => done(new Date().toString())), []],
  ['hostname', command('hostname: computer name', () => done('CYBER')), []],
  ['whoami', command('whoami: current user', () => done('cyber\\agent')), []],
  ['Get-History', command('Get-History: typed commands', ({ shell }) => done(shell.history.map((l, i) => `${String(i + 1).padStart(4)} ${l}`).join('\n'))), ['history', 'h']],
  ['Clear-Host', command('Clear-Host: clear the screen', () => ({ clear: true, ok: true })), ['cls', 'clear']],
  ['submit', command('submit: send a flag: submit CT{...}', ({ args }) => (args.length === 1 ? done() : fail('usage: submit CT{...}'))), []],
];

export const powershell: Record<string, Command> = Object.fromEntries(
  cmdlets.flatMap(([name, cmd, aliases]) => [name, ...aliases].map((key) => [key.toLowerCase(), cmd] as const)),
);

const find = (value: string) => cmdlets.find(([name, , aliases]) => [name, ...aliases].some((n) => n.toLowerCase() === value.toLowerCase()));

const getHelp = command('Get-Help: help about a command', ({ args }) => {
  if (!args[0]) return done(cmdlets.map(([name, cmd]) => `${name.padEnd(22)}${cmd.help.slice(cmd.help.indexOf(':') + 2)}`).join('\n'));
  const found = find(args[0]);
  return found ? done(`NAME\n    ${found[0]}\n\nSYNOPSIS\n    ${found[1].help}\n\nALIASES\n    ${found[2].join(', ') || 'none'}`) : fail(`Get-Help : No help found for ${args[0]}.`);
});

const getCommand = command('Get-Command: find commands', ({ args }) => {
  const wanted = args[0]?.toLowerCase().replace(/\*/g, '');
  const names = cmdlets.map(([name]) => name).filter((n) => !wanted || n.toLowerCase().includes(wanted));
  return names.length ? done(names.join('\n')) : fail(`Get-Command : The term '${args[0]}' is not recognized.`);
});

for (const [key, cmd] of [['get-help', getHelp], ['help', getHelp], ['man', getHelp], ['get-command', getCommand], ['gcm', getCommand]] as const) powershell[key] = cmd;
cmdlets.push(['Get-Help', getHelp, ['help', 'man']], ['Get-Command', getCommand, ['gcm']]);
export const cmdletNames = cmdlets.map(([name]) => name);
