// Interaktiv dasturlar: nano, vim, ssh, scp, ftp, telnet. Qatorma-qator ishlaydi (server ham qayta bajara oladi).
// Hammasi soddalashtirilgan simulyatsiya: hech qanday tarmoq ulanishi yo'q va parol so'ralmaydi
import { MAX_TEXT, addressOf, canRead, canWrite, createShell, done, fail, locate, writeFile, type Command, type Context, type Reply, type Shell } from './core';
import { execute, promptText } from './shell';

const end = (shell: Shell, out?: string): Reply => {
  shell.session = undefined;
  return done(out);
};

/** nano va vim uchun umumiy matn buferi */
function buffer({ shell, args, root }: Context, name: string) {
  const path = args.find((a) => !a.startsWith('-'));
  if (!path) return fail(`usage: ${name} file`);
  const { node, parent } = locate(shell, path);
  if (node?.type === 'dir') return fail(`${name}: ${path}: Is a directory`);
  if (node && !canRead(node, root)) return fail(`${name}: ${path}: Permission denied`);
  if (!parent) return fail(`${name}: ${path}: No such file or directory`);
  const rows = node ? node.content.replace(/\n$/, '').split('\n').filter((l, i, all) => l !== '' || all.length > 1) : [];
  let changed = false;
  return {
    path,
    rows,
    get changed() {
      return changed;
    },
    add(line: string): Reply {
      if (rows.join('\n').length + line.length >= MAX_TEXT) return fail('Buffer is full');
      rows.push(line);
      changed = true;
      return done();
    },
    drop(): Reply {
      const removed = rows.pop();
      changed ||= removed !== undefined;
      return done(removed === undefined ? 'Nothing to delete' : `Deleted line: ${removed}`);
    },
    save(): Reply {
      const target = locate(shell, path).node ?? locate(shell, path).parent!;
      if (!canWrite(target, root) || !writeFile(shell, path, rows.length ? rows.join('\n') + '\n' : '', false, root))
        return fail(`Error writing ${path}: Permission denied`);
      changed = false;
      return done(`[ Wrote ${rows.length} lines ]`);
    },
  };
}

const nano: Command = {
  help: 'text editor: Ctrl+O save, Ctrl+K delete last line, Ctrl+X exit',
  run: (context) => {
    if (!context.tty) return fail('nano: needs a terminal');
    const file = buffer(context, 'nano');
    if (!('rows' in file)) return file;
    const { shell } = context;
    let warned = false;
    shell.session = {
      prompt: () => '',
      input: (line) => {
        const key = line.trim();
        if (key === '^O') return file.save();
        if (key === '^K') return file.drop();
        if (key === '^X') {
          if (!file.changed || warned) return end(shell);
          warned = true;
          return done('Unsaved changes: ^O to save, or ^X again to discard');
        }
        warned = false;
        return file.add(line);
      },
    };
    return done([`  nano (simplified)   ${file.path}`, ...file.rows, '[ type to add lines | ^O save | ^K delete last line | ^X exit ]'].join('\n'));
  },
};

const vim: Command = {
  help: 'modal editor: i insert, Esc back, :wq save and quit, :q! quit',
  run: (context) => {
    if (!context.tty) return fail('vim: needs a terminal');
    const file = buffer(context, 'vim');
    if (!('rows' in file)) return file;
    const { shell } = context;
    let insert = false;
    shell.session = {
      prompt: () => (insert ? '-- INSERT -- ' : ''),
      input: (line) => {
        if (insert) {
          if (line.trim() !== '<Esc>') return file.add(line);
          insert = false;
          return done();
        }
        const key = line.trim();
        if (key === 'i' || key === 'a' || key === 'o') insert = true;
        else if (key === 'dd') return file.drop();
        else if (key === ':w') return file.save();
        else if (key === ':wq' || key === ':x') {
          const saved = file.save();
          return saved.ok ? end(shell, saved.out) : saved;
        } else if (key === ':q') return file.changed ? fail('E37: No write since last change (add ! to override)') : end(shell);
        else if (key === ':q!') return end(shell);
        else if (key !== '<Esc>' && key !== '') return fail(`E492: Not an editor command: ${key}`);
        return done();
      },
    };
    return done([`  vim (simplified)   ${file.path}`, ...file.rows, '[ i insert | Esc normal | dd delete last line | :wq save | :q! quit ]'].join('\n'));
  },
};

/* --- Mashq serveri: faqat target.local --- */

const SERVER = '10.0.0.5';
const hostOf = (value: string) => value.slice(value.indexOf('@') + 1);

function server(shell: Shell): Shell {
  if (!shell.remote) {
    shell.remote = createShell({ 'welcome.txt': 'Welcome to the practice server.\n', 'report.txt': 'status=ok\nbackup=missing\n', public: { 'readme.txt': 'public files\n' } }, 'linux');
    shell.remote.nested = true;
  }
  return shell.remote;
}

function connect(shell: Shell, name: string, host: string): Reply | null {
  if (shell.nested) return fail(`${name}: already on the practice server (simulator allows one hop)`);
  const ip = addressOf(host);
  if (!ip) return fail(`${name}: Could not resolve hostname ${host}`);
  return ip === SERVER ? null : fail(`${name}: connect to host ${host}: Connection refused (only target.local is simulated)`);
}

const remotePrompt = (remote: Shell) => remote.session?.prompt() ?? promptText(remote).replace('agent@cyber', 'agent@target');

const ssh: Command = {
  help: 'remote shell: ssh agent@target.local [command]',
  run: ({ shell, args, tty }) => {
    const [target, ...command] = args;
    if (!target) return fail('usage: ssh user@host [command]');
    const host = hostOf(target);
    const refused = connect(shell, 'ssh', host);
    if (refused) return refused;
    const remote = server(shell);
    if (command.length) {
      const result = execute(remote, command.join(' '));
      remote.session = undefined;
      return { out: result.output || undefined, ok: result.ok };
    }
    if (!tty) return fail('ssh: needs a terminal');
    remote.cwd = remote.home;
    shell.session = {
      prompt: () => remotePrompt(remote),
      input: (line) => {
        if (!remote.session && /^(exit|logout)$/.test(line.trim())) return end(shell, `logout\nConnection to ${host} closed.`);
        const result = execute(remote, line);
        return { out: result.output || undefined, ok: result.ok, clear: result.clear };
      },
    };
    return done(`Authenticated with public key (simulated).\nWelcome to ${host}. Type exit to leave.`);
  },
};

const scp: Command = {
  help: 'copy over SSH: scp file agent@target.local: | scp agent@target.local:file .',
  run: ({ shell, args }) => {
    if (args.length !== 2) return fail('usage: scp source target');
    const sides = args.map((value) => {
      const colon = value.indexOf(':');
      return colon > 0 ? { host: hostOf(value.slice(0, colon)), path: value.slice(colon + 1) || '.' } : { host: '', path: value };
    });
    if (!!sides[0].host === !!sides[1].host) return fail('scp: exactly one side must be remote (user@host:path)');
    const refused = connect(shell, 'scp', sides[0].host || sides[1].host);
    if (refused) return refused;
    const remote = server(shell);
    remote.cwd = remote.home;
    const [from, to] = sides.map((s) => (s.host ? remote : shell));
    const source = locate(from, sides[0].path);
    if (source.node?.type !== 'file') return fail(`scp: ${sides[0].path}: No such file`);
    if (!canRead(source.node)) return fail(`scp: ${sides[0].path}: Permission denied`);
    const folder = locate(to, sides[1].path).node?.type === 'dir';
    const path = folder ? `${sides[1].path.replace(/\/$/, '')}/${source.name}` : sides[1].path;
    if (!writeFile(to, path, source.node.content, false)) return fail(`scp: ${sides[1].path}: cannot write`);
    return done(`${source.name}                100%  ${source.node.content.length}B`);
  },
};

const ftp: Command = {
  help: 'file transfer (insecure!): ftp target.local, then ls, get, put, bye',
  run: ({ shell, args, tty }) => {
    if (!args[0]) return fail('usage: ftp host');
    const refused = connect(shell, 'ftp', args[0]);
    if (refused) return refused;
    if (!tty) return fail('ftp: needs a terminal');
    const remote = server(shell);
    remote.cwd = remote.home;
    shell.session = {
      prompt: () => 'ftp> ',
      input: (line) => {
        const [command, name = ''] = line.trim().split(/\s+/);
        if (!command) return done();
        if (/^(bye|quit|exit)$/.test(command)) return end(shell, '221 Goodbye.');
        if (command === 'help') return done('ls  cd  pwd  get  put  bye');
        if (command === 'ls' || command === 'pwd' || command === 'cd') {
          const result = execute(remote, command === 'ls' ? 'ls -l' : `${command} ${name}`.trim());
          return { out: result.output || undefined, ok: result.ok };
        }
        if (command !== 'get' && command !== 'put') return fail('?Invalid command');
        const [from, to] = command === 'get' ? [remote, shell] : [shell, remote];
        const source = locate(from, name);
        if (!name || source.node?.type !== 'file' || !canRead(source.node)) return fail('550 Failed to open file.');
        return writeFile(to, source.name, source.node.content, false) ? done(`226 Transfer complete (${source.node.content.length} bytes).`) : fail('553 Could not create file.');
      },
    };
    return done('220 practice FTP server\n230 Anonymous login successful (simulated).\nWarning: FTP sends everything in clear text.');
  },
};

const telnet: Command = {
  help: 'plain-text connection (insecure!): telnet target.local 80',
  run: ({ shell, args, tty }) => {
    const [host, port = '23'] = args;
    if (!host) return fail('usage: telnet host [port]');
    const refused = connect(shell, 'telnet', host);
    if (refused) return refused;
    if (port === '22') return done(`Connected to ${host}.\nSSH-2.0-OpenSSH_9.6\nConnection closed by foreign host.`);
    if (port !== '80') return fail(`telnet: Unable to connect to remote host: Connection refused`);
    if (!tty) return fail('telnet: needs a terminal');
    shell.session = {
      prompt: () => '',
      input: (line) => {
        if (line.trim() === 'quit') return end(shell, 'Connection closed.');
        if (/^GET\s/i.test(line.trim())) return done('HTTP/1.1 200 OK\nServer: nginx\n\n<h1>target.local</h1>');
        return line.trim() ? done('HTTP/1.1 400 Bad Request') : done();
      },
    };
    return done(`Trying ${SERVER}...\nConnected to ${host}.\nType: GET /   (quit to leave)`);
  },
};

export const editors: Record<string, Command> = { nano, vim, ssh, scp };
export const legacyNetwork: Record<string, Command> = { ftp, telnet };
