import { addressOf, canRead, canWrite, done, each, fail, lines, locate, writeFile, type Command, type Context, type Shell } from './core';
import { file, getNode, type FsNode } from './fs';
import { matches, options, read, reply, variablesOf } from './unix';

const needRoot = (name: string) => fail(`${name}: Permission denied (are you root? try: sudo ${name} ...)`);
const asRoot = (command: Command, name: string): Command => ({
  help: command.help,
  run: (context) => (context.root ? command.run(context) : needRoot(name)),
});

/* ---------- Matn bilan ishlash (Linux va macOS) ---------- */

const text = (context: Context, name: string, paths: string[]) => {
  const { texts, errors } = read(context, name, paths);
  return { all: texts.flatMap((t) => lines(t.text)), errors };
};

export const textTools: Record<string, Command> = {
  cut: {
    help: "cut columns: cut -d ':' -f 1 file",
    run: (context) => {
      const { error, values, rest } = options('cut', context.args, '', 'df');
      if (error) return error;
      const fields = (values.f ?? '').split(',').map(Number);
      if (!values.f || fields.some((f) => !Number.isInteger(f) || f < 1)) return fail('cut: you must specify a list of fields: -f 1');
      const delimiter = values.d ?? '\t';
      const { all, errors } = text(context, 'cut', rest);
      return reply(all.map((l) => (l.includes(delimiter) ? fields.map((f) => l.split(delimiter)[f - 1]).filter((v) => v !== undefined).join(delimiter) : l)), errors);
    },
  },

  awk: {
    help: "columns: awk -F: '{print $1}' file",
    run: (context) => {
      const args = [...context.args];
      let separator: string | undefined;
      if (args[0]?.startsWith('-F')) {
        const flag = args.shift()!;
        separator = flag.slice(2) || args.shift();
      }
      const [program, ...paths] = args;
      const parsed = /^\s*(?:\/([^/]*)\/)?\s*\{\s*print\s*([^}]*)\}\s*$/.exec(program ?? '');
      if (!parsed) return fail("awk: only '{print $1, $2}' and '/text/ {print $1}' are supported here");
      const [, pattern, list] = parsed;
      const columns = list.split(',').map((c) => c.trim()).filter(Boolean);
      if (columns.some((c) => !/^\$(\d+|NF)$/.test(c))) return fail('awk: only $0, $1, ... $NF can be printed here');
      const { all, errors } = text(context, 'awk', paths);
      const out = all
        .filter((l) => pattern === undefined || matches(l, pattern))
        .map((l) => {
          const cells = separator ? l.split(separator) : l.trim().split(/\s+/);
          if (!columns.length) return l;
          return columns.map((c) => (c === '$0' ? l : c === '$NF' ? cells[cells.length - 1] : (cells[Number(c.slice(1)) - 1] ?? ''))).join(' ');
        });
      return reply(out, errors);
    },
  },

  sed: {
    help: "edit text: sed 's/old/new/g' file, sed -i changes the file",
    run: (context) => {
      const { error, flags, rest } = options('sed', context.args, 'ni');
      if (error) return error;
      const [script, ...paths] = rest;
      const substitute = /^s(\W)(.*?)\1(.*?)\1(g?)$/.exec(script ?? '');
      const address = /^(?:(\d+)|\/(.*)\/)([pd])$/.exec(script ?? '');
      if (!substitute && !address) return fail("sed: supported here: s/old/new/[g], Np, Nd, /text/p, /text/d");
      const edit = (all: string[]) =>
        all.flatMap((line, i) => {
          if (substitute) {
            const [, , from, to, global] = substitute;
            if (!from) return [line];
            return [global ? line.split(from).join(to) : line.replace(from, () => to)];
          }
          const [, number, pattern, action] = address!;
          const hit = number ? i + 1 === Number(number) : matches(line, pattern);
          if (action === 'd') return hit ? [] : [line];
          return flags.has('n') ? (hit ? [line] : []) : hit ? [line, line] : [line];
        });
      if (flags.has('i')) {
        if (!paths.length) return fail('sed: no input files');
        return each(paths, (path) => {
          const { node } = locate(context.shell, path);
          if (node?.type !== 'file') return `sed: can't read ${path}: No such file or directory`;
          const result = edit(lines(node.content));
          if (!writeFile(context.shell, path, result.length ? result.join('\n') + '\n' : '', false, context.root)) return `sed: ${path}: Permission denied`;
        });
      }
      const { all, errors } = text(context, 'sed', paths);
      return reply(edit(all), errors);
    },
  },

  diff: {
    help: 'compare two files',
    run: (context) => {
      if (context.args.length !== 2) return fail('diff: usage: diff file1 file2');
      const { texts, errors } = read(context, 'diff', context.args);
      if (errors.length) return fail(errors.join('\n'));
      const [a, b] = texts.map((t) => lines(t.text));
      if (a.length > 500 || b.length > 500) return fail('diff: files are too large for the simulator');
      // Eng uzun umumiy ketma-ketlik: qolgani farq
      const table = Array.from({ length: a.length + 1 }, () => Array<number>(b.length + 1).fill(0));
      for (let i = a.length - 1; i >= 0; i--)
        for (let j = b.length - 1; j >= 0; j--) table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
      const out: string[] = [];
      for (let i = 0, j = 0; i < a.length || j < b.length; ) {
        if (i < a.length && j < b.length && a[i] === b[j]) {
          i++;
          j++;
        } else if (j >= b.length || (i < a.length && table[i + 1][j] >= table[i][j + 1])) out.push(`< ${a[i++]}`);
        else out.push(`> ${b[j++]}`);
      }
      return reply(out, [], !out.length);
    },
  },

  tee: {
    help: 'save and show pipe output: ... | tee file',
    run: ({ shell, args, stdin, root }) => {
      const append = args.includes('-a');
      const result = each(args.filter((a) => a !== '-a'), (path) => {
        if (!writeFile(shell, path, stdin ? stdin + '\n' : '', append, root)) return `tee: ${path}: Permission denied`;
      });
      return { ...result, out: stdin || undefined };
    },
  },

  less: { help: 'read a file (shown at once here)', run: (context) => {
    const { all, errors } = text(context, 'less', context.args);
    return reply(all, errors);
  } },

  ln: {
    help: 'links: ln file name (hard), ln -s target name (symbolic)',
    run: ({ shell, args, root }) => {
      const { error, flags, rest } = options('ln', args, 'sf');
      if (error) return error;
      if (rest.length !== 2) return fail('ln: usage: ln [-s] target link_name');
      const [target, link] = rest;
      const destination = locate(shell, link, false);
      if (destination.node) return fail(`ln: failed to create link '${link}': File exists`);
      if (!destination.parent) return fail(`ln: failed to create link '${link}': No such file or directory`);
      if (!canWrite(destination.parent, root)) return fail(`ln: ${link}: Permission denied`);
      let node: FsNode;
      if (flags.has('s')) node = { ...file(), link: target, mode: 0o777 };
      else {
        const source = locate(shell, target).node;
        if (!source) return fail(`ln: failed to access '${target}': No such file or directory`);
        if (source.type === 'dir') return fail(`ln: ${target}: hard link not allowed for directory`);
        node = source;
      }
      destination.parent.children.set(destination.name, node);
      return done();
    },
  },

  du: {
    help: 'folder size (-h -s)',
    run: ({ shell, args }) => {
      const path = args.filter((a) => !a.startsWith('-'))[0] ?? '.';
      const { node } = locate(shell, path);
      if (!node) return fail(`du: cannot access '${path}': No such file or directory`);
      const size = (n: FsNode): number => (n.type === 'file' ? n.content.length : [...n.children.values()].reduce((s, c) => s + size(c), 4096));
      return done(`${Math.ceil(size(node) / 1024)}K\t${path}`);
    },
  },

  export: {
    help: 'set a variable: export NAME=value',
    run: ({ shell, args }) =>
      each(args, (pair) => {
        const match = /^([A-Za-z_]\w*)(?:=(.*))?$/s.exec(pair);
        if (!match) return `export: '${pair}': not a valid identifier`;
        // NAME (qiymatsiz): oddiy o'zgaruvchini eksport qiladi
        const value = match[2] ?? shell.locals[match[1]] ?? shell.env[match[1]] ?? '';
        if (value.length > 500 || (!(match[1] in shell.env) && Object.keys(shell.env).length >= 30)) return 'export: value too large';
        delete shell.locals[match[1]];
        shell.env[match[1]] = value;
      }),
  },
  unset: { help: 'remove a variable', run: ({ shell, args }) => {
    args.forEach((name) => {
      delete shell.env[name];
      delete shell.locals[name];
    });
    return done();
  } },
  printenv: {
    help: 'print variables',
    run: ({ shell, args }) => {
      const all = variablesOf(shell);
      if (!args[0]) return done(Object.entries(all).map(([k, v]) => `${k}=${v}`).join('\n'));
      return Object.hasOwn(all, args[0]) ? done(all[args[0]]) : { ok: false };
    },
  },
};

/* ---------- Linux administratorligi ---------- */

const system = (shell: Shell, name: string) => {
  const node = getNode(shell.root, `/etc/${name}`);
  return node?.type === 'file' ? node : undefined;
};
const records = (shell: Shell, name: string) => lines(system(shell, name)?.content ?? '').map((l) => l.split(':'));
const save = (shell: Shell, name: string, rows: string[][]) => {
  system(shell, name)!.content = rows.map((r) => r.join(':')).join('\n') + '\n';
};
const hasUser = (shell: Shell, user: string) => records(shell, 'passwd').some((r) => r[0] === user);
const hasGroup = (shell: Shell, group: string) => records(shell, 'group').some((r) => r[0] === group);
const validName = (name: string) => /^[a-z_][a-z0-9_-]{0,31}$/.test(name);
const members = (row: string[]) => (row[3] ? row[3].split(',') : []);
export const groupsOf = (shell: Shell, user: string) =>
  records(shell, 'group').filter((r) => r[0] === user || members(r).includes(user)).map((r) => r[0]);

function addToGroup(shell: Shell, user: string, group: string) {
  save(shell, 'group', records(shell, 'group').map((r) => (r[0] === group && !members(r).includes(user) ? [r[0], r[1], r[2], [...members(r), user].join(',')] : r)));
}

const nextId = (rows: string[][]) => Math.max(999, ...rows.map((r) => Number(r[2])).filter((n) => n < 60000)) + 1;

const useradd: Command = {
  help: 'create a user (sudo): useradd -m name',
  run: ({ shell, args }) => {
    const name = args.filter((a) => !a.startsWith('-')).pop();
    if (!name || !validName(name)) return fail('useradd: invalid user name');
    if (hasUser(shell, name)) return fail(`useradd: user '${name}' already exists`);
    const id = nextId(records(shell, 'passwd'));
    save(shell, 'passwd', [...records(shell, 'passwd'), [name, 'x', String(id), String(id), '', `/home/${name}`, '/bin/bash']]);
    save(shell, 'group', [...records(shell, 'group'), [name, 'x', String(id), '']]);
    return done();
  },
};

const userdel: Command = {
  help: 'delete a user (sudo)',
  run: ({ shell, args }) => {
    const name = args.filter((a) => !a.startsWith('-')).pop();
    if (!name || !hasUser(shell, name)) return fail(`userdel: user '${name ?? ''}' does not exist`);
    if (name === 'root' || name === 'agent') return fail(`userdel: user ${name} is currently used`);
    save(shell, 'passwd', records(shell, 'passwd').filter((r) => r[0] !== name));
    save(shell, 'group', records(shell, 'group').filter((r) => r[0] !== name).map((r) => [r[0], r[1], r[2], members(r).filter((m) => m !== name).join(',')]));
    return done();
  },
};

const usermod: Command = {
  help: 'change a user (sudo): usermod -aG group user',
  run: ({ shell, args }) => {
    const [flag, group, user] = args;
    if (flag !== '-aG' || !group || !user) return fail('Usage: usermod -aG GROUP USER');
    if (!hasGroup(shell, group)) return fail(`usermod: group '${group}' does not exist`);
    if (!hasUser(shell, user)) return fail(`usermod: user '${user}' does not exist`);
    addToGroup(shell, user, group);
    return done();
  },
};

const service = (shell: Shell, action: string, name: string, root?: boolean) => {
  const unit = name?.replace(/\.service$/, '');
  if (!unit || !Object.hasOwn(shell.services, unit)) return fail(`Unit ${name ?? ''}.service could not be found.`);
  if (action === 'status') {
    const active = shell.services[unit];
    return { out: `● ${unit}.service\n     Loaded: loaded\n     Active: ${active ? 'active (running)' : 'inactive (dead)'}`, ok: active };
  }
  if (action === 'is-active') return { out: shell.services[unit] ? 'active' : 'inactive', ok: shell.services[unit] };
  if (action === 'enable' || action === 'disable') return root ? done() : needRoot('systemctl');
  if (!['start', 'stop', 'restart'].includes(action)) return fail(`Unknown command verb ${action}.`);
  if (!root) return needRoot('systemctl');
  shell.services[unit] = action !== 'stop';
  return done();
};

const apt: Command = {
  help: 'packages: apt update | install | remove | list --installed',
  run: ({ shell, args, root }) => {
    const [action, ...rest] = args.filter((a) => a !== '-y');
    if (action === 'list') return done([...shell.packages].sort().map((p) => `${p}/kali-rolling [installed]`).join('\n'));
    if (action === 'search') return done(rest[0] ? `${rest[0]}/kali-rolling 1.0 amd64` : undefined);
    if (!['update', 'upgrade', 'install', 'remove', 'purge'].includes(action)) return fail('Usage: apt update | upgrade | install <pkg> | remove <pkg> | list');
    if (!root) return fail('E: Could not open lock file /var/lib/dpkg/lock - open (13: Permission denied)');
    if (action === 'update') return done('Hit:1 http://kali.download/kali kali-rolling InRelease\nReading package lists... Done');
    if (action === 'upgrade') return done('Reading package lists... Done\n0 upgraded, 0 newly installed.');
    if (!rest.length) return fail('E: no package given');
    if (rest.some((p) => !/^[a-z0-9][a-z0-9+.-]*$/.test(p))) return fail('E: Unable to locate package');
    if (action === 'install') {
      rest.forEach((p) => shell.packages.add(p));
      return done(rest.map((p) => `Setting up ${p} (simulated) ...`).join('\n'));
    }
    return each(rest, (p) => {
      if (!shell.packages.delete(p)) return `E: Package '${p}' is not installed`;
    });
  },
};

const resolve = (name: 'dig' | 'nslookup' | 'host'): Command => ({
  help: `DNS lookup: ${name} domain (simulated)`,
  run: ({ args }) => {
    const domain = args.find((a) => !a.startsWith('-') && !a.startsWith('+'));
    if (!domain) return fail(`Usage: ${name} domain`);
    const ip = addressOf(domain);
    if (!ip) return fail(`** server can't find ${domain}: NXDOMAIN`);
    if (name === 'host') return done(`${domain} has address ${ip}`);
    if (name === 'nslookup') return done(`Server:\t\t10.0.0.1\n\nName:\t${domain}\nAddress: ${ip}`);
    return done(args.includes('+short') ? ip : `;; ANSWER SECTION:\n${domain}.\t300\tIN\tA\t${ip}`);
  },
});

export const admin: Record<string, Command> = {
  useradd: asRoot(useradd, 'useradd'),
  adduser: asRoot(useradd, 'adduser'),
  userdel: asRoot(userdel, 'userdel'),
  usermod: asRoot(usermod, 'usermod'),
  groupadd: asRoot({
    help: 'create a group (sudo)',
    run: ({ shell, args }) => {
      const [name] = args;
      if (!name || !validName(name)) return fail('groupadd: invalid group name');
      if (hasGroup(shell, name)) return fail(`groupadd: group '${name}' already exists`);
      save(shell, 'group', [...records(shell, 'group'), [name, 'x', String(nextId(records(shell, 'group'))), '']]);
      return done();
    },
  }, 'groupadd'),
  groupdel: asRoot({
    help: 'delete a group (sudo)',
    run: ({ shell, args }) => {
      if (!args[0] || !hasGroup(shell, args[0])) return fail(`groupdel: group '${args[0] ?? ''}' does not exist`);
      save(shell, 'group', records(shell, 'group').filter((r) => r[0] !== args[0]));
      return done();
    },
  }, 'groupdel'),
  gpasswd: asRoot({
    help: 'group members (sudo): gpasswd -a user group',
    run: ({ shell, args }) => {
      const [flag, user, group] = args;
      if ((flag !== '-a' && flag !== '-d') || !user || !group || !hasUser(shell, user) || !hasGroup(shell, group)) return fail('Usage: gpasswd -a|-d USER GROUP');
      if (flag === '-a') addToGroup(shell, user, group);
      else save(shell, 'group', records(shell, 'group').map((r) => (r[0] === group ? [r[0], r[1], r[2], members(r).filter((m) => m !== user).join(',')] : r)));
      return done(`${flag === '-a' ? 'Adding' : 'Removing'} user ${user} ${flag === '-a' ? 'to' : 'from'} group ${group}`);
    },
  }, 'gpasswd'),
  groups: {
    help: 'show groups of a user',
    run: ({ shell, args }) => {
      const user = args[0] ?? 'agent';
      return hasUser(shell, user) ? done(groupsOf(shell, user).join(' ')) : fail(`groups: '${user}': no such user`);
    },
  },
  passwd: {
    help: 'change a password (simulated)',
    run: ({ shell, args, root }) => {
      const user = args.filter((a) => !a.startsWith('-')).pop() ?? 'agent';
      if (!hasUser(shell, user)) return fail(`passwd: user '${user}' does not exist`);
      if (user !== 'agent' && !root) return fail(`passwd: You may not view or modify password information for ${user}.`);
      return done('passwd: password updated successfully (simulated, nothing is stored)');
    },
  },

  chown: {
    help: 'change owner (sudo): chown user:group file',
    run: ({ shell, args, root }) => {
      const [spec, ...paths] = args.filter((a) => a !== '-R');
      if (!spec || !paths.length) return fail('chown: missing operand');
      if (!root) return fail(`chown: changing ownership of '${paths[0]}': Operation not permitted`);
      const [user, group] = spec.split(':');
      if (user && !hasUser(shell, user)) return fail(`chown: invalid user: '${spec}'`);
      if (group && !hasGroup(shell, group)) return fail(`chown: invalid group: '${spec}'`);
      return each(paths, (path) => {
        const { node } = locate(shell, path);
        if (!node) return `chown: cannot access '${path}': No such file or directory`;
        const apply = (n: FsNode) => {
          if (user) n.owner = user === 'agent' ? undefined : user;
          if (group) n.group = group;
          if (n.type === 'dir' && args.includes('-R')) n.children.forEach(apply);
        };
        apply(node);
      });
    },
  },
  chgrp: {
    help: 'change group (sudo)',
    run: ({ shell, args, root }) => {
      const [group, ...paths] = args;
      if (!group || !paths.length) return fail('chgrp: missing operand');
      if (!root) return fail('chgrp: Operation not permitted');
      if (!hasGroup(shell, group)) return fail(`chgrp: invalid group: '${group}'`);
      return each(paths, (path) => {
        const { node } = locate(shell, path);
        if (!node) return `chgrp: cannot access '${path}': No such file or directory`;
        node.group = group;
      });
    },
  },

  apt,
  'apt-get': apt,
  dpkg: {
    help: 'installed packages: dpkg -l',
    run: ({ shell, args }) =>
      args[0] === '-l'
        ? done(['||/ Name', ...[...shell.packages].sort().map((p) => `ii  ${p}`)].join('\n'))
        : fail('dpkg: supported here: dpkg -l'),
  },
  systemctl: {
    help: 'services: systemctl status|start|stop|restart name',
    run: ({ shell, args, root }) => {
      if (!args.length || args[0] === 'list-units')
        return done(Object.entries(shell.services).map(([n, on]) => `${`${n}.service`.padEnd(20)} ${on ? 'active' : 'inactive'}`).join('\n'));
      return service(shell, args[0], args[1], root);
    },
  },
  service: { help: 'services: service name status|start|stop', run: ({ shell, args, root }) => service(shell, args[1], args[0], root) },
  journalctl: { help: 'system journal', run: () => done('Dec 05 10:00 cyber systemd[1]: Started ssh.service.\nDec 05 10:07 cyber sshd[412]: Failed password for root from 10.0.0.66') },
  ufw: asRoot({
    help: 'firewall (sudo): ufw enable | allow 22 | deny 4444 | status',
    run: ({ shell, args }) => {
      const [action, port] = args;
      const firewall = shell.firewall;
      if (action === 'enable' || action === 'disable') {
        firewall.enabled = action === 'enable';
        return done(`Firewall is ${firewall.enabled ? 'active and enabled on system startup' : 'stopped and disabled'}`);
      }
      if (action === 'status') return done(firewall.enabled ? ['Status: active', ...firewall.rules].join('\n') : 'Status: inactive');
      if ((action === 'allow' || action === 'deny') && /^[a-z0-9]+(\/(tcp|udp))?$/.test(port ?? '')) {
        firewall.rules = [...firewall.rules.filter((r) => r.split(' ')[0] !== port), `${port} ${action.toUpperCase()}`];
        return done('Rule added');
      }
      return fail('Usage: ufw enable|disable|status|allow <port>|deny <port>');
    },
  }, 'ufw'),
  iptables: asRoot({
    help: 'packet filter (sudo): iptables -L',
    run: ({ args }) => (args[0] === '-L' ? done('Chain INPUT (policy ACCEPT)\nChain FORWARD (policy ACCEPT)\nChain OUTPUT (policy ACCEPT)') : fail('iptables: only -L is simulated; use ufw to add rules')),
  }, 'iptables'),

  dig: resolve('dig'),
  nslookup: resolve('nslookup'),
  host: resolve('host'),
  traceroute: {
    help: 'path to a host (simulated)',
    run: ({ args }) => {
      const ip = addressOf(args[0] ?? '');
      return ip ? done(`traceroute to ${args[0]} (${ip}), 30 hops max\n 1  10.0.0.1  1.2 ms\n 2  ${ip}  12.4 ms`) : fail(`traceroute: ${args[0] ?? ''}: Name or service not known`);
    },
  },
  wget: {
    help: 'download a page (simulated)',
    run: ({ shell, args, root }) => {
      const url = args.find((a) => !a.startsWith('-'));
      const host = url?.replace(/^\w+:\/\//, '').split(/[/:]/)[0] ?? '';
      if (!addressOf(host)) return fail(`wget: unable to resolve host address '${host}'`);
      const name = url!.replace(/^\w+:\/\//, '').split('/').slice(1).pop() || 'index.html';
      if (!writeFile(shell, name, `<html><body>${host} (simulated)</body></html>\n`, false, root)) return fail(`wget: ${name}: Permission denied`);
      return done(`Saving to: '${name}'\n'${name}' saved (simulated)`);
    },
  },
  nc: {
    help: 'check a port (simulated): nc -zv host port',
    run: ({ args }) => {
      const [host, port] = args.filter((a) => !a.startsWith('-'));
      if (!host || !port || !addressOf(host)) return fail('usage: nc -zv host port');
      return ['22', '80', '4444'].includes(port) ? done(`Connection to ${host} ${port} port [tcp] succeeded!`) : fail(`nc: connect to ${host} port ${port} (tcp) failed: Connection refused`);
    },
  },
  tcpdump: asRoot({ help: 'capture packets (sudo, simulated)', run: () => done('listening on eth0\n10:07:01 IP 10.0.0.66.51514 > 10.0.0.2.22: Flags [S]\n10:07:01 IP 10.0.0.2.22 > 10.0.0.66.51514: Flags [S.]\n2 packets captured') }, 'tcpdump'),
  arp: { help: 'ARP table', run: () => done('Address      HWaddress          Iface\n10.0.0.1     00:1a:2b:3c:4d:01  eth0\n10.0.0.66    00:1a:2b:3c:4d:66  eth0') },
  route: { help: 'routing table', run: () => done('Destination   Gateway    Genmask         Iface\ndefault       10.0.0.1   0.0.0.0         eth0\n10.0.0.0      0.0.0.0    255.255.255.0   eth0') },
  netstat: { help: 'connections: netstat -tuln', run: () => done('Proto Local Address     State\ntcp   0.0.0.0:22        LISTEN\ntcp   0.0.0.0:80        LISTEN\ntcp   0.0.0.0:4444      LISTEN') },

  top: {
    help: 'busiest processes (one snapshot)',
    run: ({ shell }) =>
      done(['  PID USER     %CPU COMMAND', ...[...shell.processes].sort((a, b) => b.cpu - a.cpu).map((p) => `${String(p.pid).padStart(5)} ${p.user.padEnd(8)} ${p.cpu.toFixed(1).padStart(4)} ${p.name}`)].join('\n')),
  },
  pkill: {
    help: 'stop a process by name',
    run: ({ shell, args, root }) => {
      const found = shell.processes.filter((p) => p.name === args[args.length - 1] && p.pid !== 1);
      if (!found.length) return { ok: false };
      if (!root && found.some((p) => p.user === 'root')) return fail('pkill: Operation not permitted');
      shell.processes = shell.processes.filter((p) => !found.includes(p));
      return done();
    },
  },
  jobs: { help: 'background jobs', run: () => done() },
  bg: { help: 'resume a job in background', run: () => fail('bg: current: no such job') },
  fg: { help: 'bring a job to foreground', run: () => fail('fg: current: no such job') },
  uptime: { help: 'how long the system runs', run: () => done(' 21:45:02 up 3 days,  4:12,  1 user,  load average: 0.97, 0.91, 0.88') },
  who: { help: 'logged in users', run: () => done('agent    pts/0        2026-12-05 21:40 (10.0.0.2)') },
  w: { help: 'who is doing what', run: () => done('USER     TTY      FROM       WHAT\nagent    pts/0    10.0.0.2   w') },
  last: { help: 'login history', run: () => done('agent    pts/0   10.0.0.2    Sat Dec  5 21:40   still logged in\nroot     pts/1   10.0.0.66   Sat Dec  5 10:09 - 10:21  (00:12)') },
  dmesg: asRoot({ help: 'kernel messages (sudo)', run: () => done('[    0.000000] Linux version 6.8.0-kali\n[    1.204511] eth0: link up') }, 'dmesg'),
  lsblk: { help: 'disks', run: () => done('NAME   SIZE TYPE MOUNTPOINT\nsda     50G disk\n└─sda1  50G part /') },
  mount: { help: 'mounted file systems', run: () => done('/dev/sda1 on / type ext4 (rw,relatime)') },
  fdisk: asRoot({ help: 'partitions (sudo): fdisk -l', run: () => done('Disk /dev/sda: 50 GiB\n/dev/sda1  50G  Linux') }, 'fdisk'),

  stat: {
    help: 'file details',
    run: ({ shell, args, root }) => {
      const { node } = locate(shell, args[0] ?? '', false);
      if (!args[0] || !node) return fail(`stat: cannot stat '${args[0] ?? ''}': No such file or directory`);
      const size = node.type === 'file' && canRead(node, root) ? node.content.length : 4096;
      return done(`  File: ${args[0]}\n  Size: ${size}\nAccess: (${(node.mode & 0o7777).toString(8).padStart(4, '0')})  Owner: ${node.owner ?? 'agent'}`);
    },
  },

};
