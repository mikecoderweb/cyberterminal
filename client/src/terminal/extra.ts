// Arxivlar (tar, zip), alias, crontab va Windows'ning qo'shimcha buyruqlari. Hammasi simulyatsiya
import { MAX_NODES, addressOf, countNodes, done, fail, locate, transfer, writeFile, type Command } from './core';
import { dir, file, type DirNode, type FsNode, type Tree } from './fs';
import { fromWindows } from './windows';

// ---------- arxivlar: faylning ichida papka daraxti JSON ko'rinishida turadi ----------
const MAGIC = 'CTARCHIVE\n';
const toTree = (node: DirNode): Tree => Object.fromEntries([...node.children].map(([name, child]) => [name, child.type === 'file' ? child.content : toTree(child)]));
const listing = (tree: Tree, prefix = ''): string[] =>
  Object.entries(tree).flatMap(([name, value]) => (typeof value === 'string' ? [prefix + name] : [`${prefix}${name}/`, ...listing(value, `${prefix}${name}/`)]));
const toNode = (value: string | Tree): FsNode => (typeof value === 'string' ? file(value) : dir(value));

function pack(shell: Parameters<Command['run']>[0]['shell'], archive: string, paths: string[], tool: string) {
  const tree: Tree = {};
  for (const path of paths) {
    const { node, name } = locate(shell, path);
    if (!node) return fail(`${tool}: ${path}: No such file or directory`);
    tree[name] = node.type === 'file' ? node.content : toTree(node);
  }
  if (!writeFile(shell, archive, MAGIC + JSON.stringify(tree), false)) return fail(`${tool}: ${archive}: cannot write`);
  return { tree };
}

function open(shell: Parameters<Command['run']>[0]['shell'], archive: string, tool: string) {
  const { node } = locate(shell, archive);
  if (node?.type !== 'file') return fail(`${tool}: ${archive}: No such file or directory`);
  if (!node.content.startsWith(MAGIC)) return fail(`${tool}: ${archive}: not an archive`);
  return { tree: JSON.parse(node.content.slice(MAGIC.length)) as Tree };
}

function extract(shell: Parameters<Command['run']>[0]['shell'], tree: Tree) {
  const here = locate(shell, shell.cwd).node as DirNode;
  for (const [name, value] of Object.entries(tree)) {
    const node = toNode(value);
    if (countNodes(shell.root) + countNodes(node) > MAX_NODES) return false;
    here.children.set(name, node);
  }
  return true;
}

const tar: Command = {
  help: 'archive files: -czf make, -tzf list, -xzf extract',
  run: ({ shell, args }) => {
    const [flags = '', archive, ...paths] = args;
    const mode = ['c', 'x', 't'].filter((m) => flags.replace(/^-/, '').includes(m));
    if (mode.length !== 1 || !flags.includes('f') || !archive) return fail('usage: tar -czf archive.tar.gz folder | tar -tzf archive.tar.gz | tar -xzf archive.tar.gz');
    if (mode[0] === 'c') {
      if (!paths.length) return fail('tar: Cowardly refusing to create an empty archive');
      const packed = pack(shell, archive, paths, 'tar');
      return 'tree' in packed ? done(flags.includes('v') ? listing(packed.tree!).join('\n') : undefined) : packed;
    }
    const opened = open(shell, archive, 'tar');
    if (!('tree' in opened)) return opened;
    if (mode[0] === 't') return done(listing(opened.tree!).join('\n'));
    if (!extract(shell, opened.tree!)) return fail('tar: No space left on device');
    return done(flags.includes('v') ? listing(opened.tree!).join('\n') : undefined);
  },
};

const zip: Command = {
  help: 'pack into a zip: zip -r photos.zip photos',
  run: ({ shell, args }) => {
    const [archive, ...paths] = args.filter((a) => !a.startsWith('-'));
    if (!archive || !paths.length) return fail('usage: zip -r archive.zip folder');
    const folder = paths.some((p) => locate(shell, p).node?.type === 'dir');
    if (folder && !args.includes('-r')) return fail('zip: to pack a folder add -r');
    const packed = pack(shell, archive, paths, 'zip');
    return 'tree' in packed ? done(listing(packed.tree!).map((name) => `  adding: ${name}`).join('\n')) : packed;
  },
};

const unzip: Command = {
  help: 'unpack a zip (-l only list)',
  run: ({ shell, args }) => {
    const archive = args.find((a) => !a.startsWith('-'));
    if (!archive) return fail('usage: unzip archive.zip');
    const opened = open(shell, archive, 'unzip');
    if (!('tree' in opened)) return opened;
    const names = listing(opened.tree!);
    if (args.includes('-l')) return done([`Archive:  ${archive}`, ...names].join('\n'));
    if (!extract(shell, opened.tree!)) return fail('unzip: No space left on device');
    return done([`Archive:  ${archive}`, ...names.map((name) => ` inflating: ${name}`)].join('\n'));
  },
};

const alias: Command = {
  help: "short name for a command: alias ll='ls -la'",
  run: ({ shell, args }) => {
    const aliases = (shell.aliases ??= {});
    if (!args.length) return done(Object.entries(aliases).map(([name, value]) => `alias ${name}='${value}'`).join('\n'));
    for (const arg of args) {
      const at = arg.indexOf('=');
      if (at < 1) return aliases[arg] ? done(`alias ${arg}='${aliases[arg]}'`) : fail(`bash: alias: ${arg}: not found`);
      aliases[arg.slice(0, at)] = arg.slice(at + 1);
    }
    return done();
  },
};

const crontab: Command = {
  help: 'scheduled tasks: crontab -l show, crontab file install, crontab -r remove',
  run: ({ shell, args, stdin }) => {
    const [first] = args;
    if (first === '-l') return shell.crontab ? done(shell.crontab.replace(/\n$/, '')) : fail('no crontab for agent');
    if (first === '-r') {
      shell.crontab = '';
      return done();
    }
    if (first && first !== '-') {
      const { node } = locate(shell, first);
      if (node?.type !== 'file') return fail(`${first}: No such file or directory`);
      shell.crontab = node.content;
      return done();
    }
    if (stdin !== undefined) {
      shell.crontab = `${stdin.replace(/\n$/, '')}\n`;
      return done();
    }
    return fail('usage: crontab -l | crontab file | crontab -r');
  },
};

export const unixExtraCommands: Record<string, Command> = { tar, zip, unzip, alias, crontab };

// ---------- Windows ----------
const tracert: Command = {
  help: 'Traces the route to a host',
  run: ({ args }) => {
    const host = args.find((a) => !a.startsWith('/'));
    const address = host && addressOf(host);
    if (!address) return fail(`Unable to resolve target system name ${host ?? ''}.`);
    return done([`Tracing route to ${host} [${address}] over a maximum of 30 hops:`, '', '  1     1 ms     1 ms     1 ms  192.168.1.1', '  2     8 ms     9 ms     8 ms  10.10.0.1', `  3    12 ms    11 ms    12 ms  ${address}`, '', 'Trace complete.'].join('\n'));
  },
};

const nslookup: Command = {
  help: 'Looks up the IP address of a name',
  run: ({ args }) => {
    const host = args[0];
    const address = host && addressOf(host);
    if (!address) return fail(`*** dns.local can't find ${host ?? ''}: Non-existent domain`);
    return done(`Server:  dns.local\nAddress:  192.168.1.1\n\nName:    ${host}\nAddress:  ${address}`);
  },
};

const net: Command = {
  help: 'Manages users: net user [name /add | /delete]',
  run: ({ shell, args }) => {
    if (args[0]?.toLowerCase() !== 'user') return fail('The syntax of this command is: NET USER [username] [/ADD | /DELETE]');
    const users = (shell.users ??= ['Administrator', 'agent', 'Guest']);
    const name = args[1];
    if (!name) return done(`User accounts for \\\\CYBER\n\n-------------------------------------------------------------------------------\n${users.join('    ')}\nThe command completed successfully.`);
    const action = args[2]?.toLowerCase();
    const found = users.findIndex((u) => u.toLowerCase() === name.toLowerCase());
    if (action === '/add') {
      if (found >= 0) return fail('The account already exists.');
      users.push(name);
    } else if (action === '/delete') {
      if (found < 0) return fail('The user name could not be found.');
      users.splice(found, 1);
    } else if (found < 0) return fail('The user name could not be found.');
    return done(action ? 'The command completed successfully.' : `User name    ${users[found]}\nAccount active    Yes`);
  },
};

const xcopy: Command = {
  help: 'Copies folders with their contents (/e /i)',
  run: ({ shell, args }) => {
    const paths = args.filter((a) => !/^\/[a-z]$/i.test(a)).map(fromWindows);
    if (paths.length !== 2) return fail('Invalid number of parameters');
    const source = locate(shell, paths[0]).node;
    if (!source) return fail(`File not found - ${paths[0]}`);
    if (source.type === 'dir' && !args.some((a) => /^\/[es]$/i.test(a))) return fail('To copy a folder with its contents add /e /i.');
    if (locate(shell, paths[1]).node) return fail('The destination already exists.');
    if (transfer(shell, paths[0], paths[1], { move: false, recursive: true })) return fail('Access is denied.');
    return done(`${countNodes(source) - (source.type === 'dir' ? 1 : 0)} File(s) copied`);
  },
};

const fc: Command = {
  help: 'Compares two files',
  run: ({ shell, args }) => {
    const paths = args.filter((a) => !/^\/[a-z]$/i.test(a));
    if (paths.length !== 2) return fail('FC: Insufficient number of file specifications');
    const [a, b] = paths.map((p) => locate(shell, fromWindows(p)).node);
    if (a?.type !== 'file' || b?.type !== 'file') return fail('FC: cannot open the file - No such file or folder');
    const header = `Comparing files ${paths[0]} and ${paths[1].toUpperCase()}`;
    if (a.content === b.content) return done(`${header}\nFC: no differences encountered`);
    const left = a.content.split('\n');
    const right = b.content.split('\n');
    const only = (from: string[], other: string[]) => from.filter((line) => line && !other.includes(line));
    return done([header, `***** ${paths[0]}`, ...only(left, right), `***** ${paths[1].toUpperCase()}`, ...only(right, left), '*****'].join('\n'));
  },
};

const shutdown: Command = {
  help: 'Shuts down: /s /t seconds, /a cancels',
  run: ({ shell, args }) => {
    const switches = args.map((a) => a.toLowerCase());
    if (switches.includes('/a')) {
      if (!shell.shutdownAt) return fail('Unable to abort the system shutdown because no shutdown was in progress.(1116)');
      shell.shutdownAt = 0;
      return done('The scheduled shutdown has been cancelled.');
    }
    if (!switches.includes('/s') && !switches.includes('/r')) return fail('usage: shutdown /s /t 600 | shutdown /a');
    const seconds = Number(args[switches.indexOf('/t') + 1] ?? 30);
    shell.shutdownAt = Number.isFinite(seconds) && seconds > 0 ? seconds : 30;
    return done(`Windows will ${switches.includes('/r') ? 'restart' : 'shut down'} in ${shell.shutdownAt} seconds. (simulated)`);
  },
};

export const windowsExtraCommands: Record<string, Command> = { tracert, nslookup, net, xcopy, fc, shutdown };
