import { MAX_TEXT, done, fail, locate, writeFile, type Command, type Reply, type Shell } from './core';
import { admin, textTools } from './admin';
import { linux, macos, unix, variablesOf, wildcard } from './unix';
import { fromWindows, toWindows, windows } from './windows';
import { editors, legacyNetwork } from './programs';
import { cmdletNames, powershell } from './powershell';
import { git } from './git';
import { isWindows } from './core';

export { createShell, type OS, type Shell } from './core';

export type Result = { output: string; ok: boolean; clear?: boolean };

const shared: Record<string, Command> = {
  // Flagni challenge o'zi tekshiradi
  submit: { help: 'send a flag: submit CT{...}', run: ({ args }) => (args.length === 1 ? done() : fail('usage: submit CT{...}')) },
};

const unixShared: Record<string, Command> = {
  ...shared,
  echo: { help: 'print text (-n)', run: ({ args }) => done((args[0] === '-n' ? args.slice(1) : args).join(' ')) },
  clear: { help: 'clear the screen', run: () => ({ clear: true, ok: true }) },
  history: { help: 'show typed commands', run: ({ shell }) => done(shell.history.map((l, i) => `${String(i + 1).padStart(5)}  ${l}`).join('\n')) },
  man: {
    help: 'show manual',
    run: ({ shell, args }) => {
      const table = tableFor(shell);
      if (!args[0]) return fail('What manual page do you want?');
      return Object.hasOwn(table, args[0])
        ? done(`NAME\n    ${args[0]} - ${table[args[0]].help}`)
        : fail(`No manual entry for ${args[0]}`);
    },
  },
  help: { help: 'list commands', run: ({ shell }) => done(helpText(shell)) },
  which: {
    help: 'locate a command',
    run: ({ shell, args }) => {
      const found = args.filter((a) => Object.hasOwn(tableFor(shell), a));
      return { out: found.length ? found.map((a) => `/usr/bin/${a}`).join('\n') : undefined, ok: found.length === args.length };
    },
  },
  sudo: {
    help: 'run a command as root (simulated)',
    run: (context) => {
      const [name, ...args] = context.args;
      const table = tableFor(context.shell);
      if (!name) return fail('usage: sudo command');
      return Object.hasOwn(table, name) && name !== 'sudo' ? table[name].run({ ...context, args, root: true }) : fail(`sudo: ${name}: command not found`);
    },
  },
};

const windowsShared: Record<string, Command> = {
  ...shared,
  echo: { help: 'Displays a message', run: ({ args }) => done(args.length ? args.join(' ') : 'ECHO is on.') },
  cls: { help: 'Clears the screen', run: () => ({ clear: true, ok: true }) },
  help: {
    help: 'Lists commands',
    run: ({ shell, args }) => {
      const table = tableFor(shell);
      const name = args[0]?.toLowerCase();
      if (!name) return done(helpText(shell));
      return Object.hasOwn(table, name) ? done(table[name].help) : fail('This command is not supported by the help utility.');
    },
  },
  history: { help: 'Shows typed commands (doskey /history)', run: ({ shell }) => done(shell.history.join('\n')) },
};

let tables: Record<Shell['os'], Record<string, Command>> | undefined;
const tableFor = (shell: Shell): Record<string, Command> =>
  (tables ??= {
    linux: { ...unix, ...textTools, ...linux, ...admin, ...editors, ...legacyNetwork, ...unixShared },
    macos: { ...unix, ...textTools, ...macos, ...editors, ...unixShared },
    git: { ...unix, ...textTools, ...editors, ...unixShared, ...git },
    windows: { ...windows, ...windowsShared },
    powershell,
  })[shell.os];
export const commandNames = (shell: Shell) => (shell.os === 'powershell' ? [...cmdletNames].sort() : Object.keys(tableFor(shell)).sort());
const helpText = (shell: Shell) =>
  commandNames(shell).map((name) => `${name.padEnd(12)}${tableFor(shell)[name].help}`).join('\n');

export const promptText = (shell: Shell): string => {
  if (shell.session) return shell.session.prompt();
  if (shell.os === 'windows') return `${toWindows(shell.cwd)}>`;
  if (shell.os === 'powershell') return `PS ${toWindows(shell.cwd)}> `;
  const { cwd, home } = shell;
  const short = cwd === home || cwd.startsWith(home + '/') ? '~' + cwd.slice(home.length) : cwd;
  if (shell.os === 'macos') return `agent@cyber-mac ${short} % `;
  return `\x1b[1;32magent@cyber\x1b[0m:\x1b[1;34m${short}\x1b[0m$ `;
};

type Token = { value: string; operator?: boolean; glob?: boolean };

/** Qatorni so'z va operatorlarga ajratadi. Qo'shtirnoq yopilmagan bo'lsa null. */
export function tokenize(line: string, shell: Shell): Token[] | null {
  const win = isWindows(shell.os);
  const ps = shell.os === 'powershell';
  const variables: Record<string, string> = win
    ? { USERNAME: 'agent', USERPROFILE: 'C:\\Users\\agent', COMPUTERNAME: 'CYBER', CD: toWindows(shell.cwd) }
    : variablesOf(shell);
  const variable = ps ? /^\$env:(\w+)/i : win ? /^%(\w+)%/ : /^\$(?:\{(\w+)\}|(\w+))/;
  const operators = win && !ps ? ['&&', '||', '>>', '>', '|', '&'] : ['&&', '||', '>>', '>', '|', ';'];

  const tokens: Token[] = [];
  let word: Token | undefined;
  let quote = '';
  const add = (text: string) => ((word ??= { value: '' }).value += text);
  const end = () => {
    if (word) tokens.push(word);
    word = undefined;
  };

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const found = quote !== "'" ? variable.exec(line.slice(i)) : null;
    if (found) {
      const name = found[1] ?? found[2];
      const key = win ? name.toUpperCase() : name;
      add(Object.hasOwn(variables, key) ? variables[key] : win ? found[0] : '');
      i += found[0].length - 1;
    } else if (quote) {
      if (char === quote) quote = '';
      else add(char);
    } else if (char === '"' || ((!win || ps) && char === "'")) {
      quote = char;
      add('');
    } else if (!win && char === '\\' && i + 1 < line.length) add(line[++i]);
    // Haqiqiy shell kabi: so'z boshidagi ~ uy papkasiga yoyiladi
    else if (!win && char === '~' && !word && /^(\/|\s|$)/.test(line.slice(i + 1))) add(shell.home);
    else if (/\s/.test(char)) end();
    else {
      const operator = operators.find((o) => line.startsWith(o, i));
      if (operator) {
        end();
        tokens.push({ value: operator, operator: true });
        i += operator.length - 1;
      } else {
        add(char);
        if (!win && (char === '*' || char === '?')) word!.glob = true;
      }
    }
  }
  end();
  return quote ? null : tokens;
}

/** *.txt kabi naqshni mavjud fayl nomlariga yoyadi (faqat oxirgi qismda) */
function expand(shell: Shell, token: Token): string[] {
  if (!token.glob) return [token.value];
  const slash = token.value.lastIndexOf('/') + 1;
  const folder = token.value.slice(0, slash);
  const pattern = token.value.slice(slash);
  const { node } = locate(shell, folder || '.');
  if (node?.type !== 'dir') return [token.value];
  const regex = wildcard(pattern);
  const names = [...node.children.keys()].filter((n) => regex.test(n) && (pattern.startsWith('.') || !n.startsWith('.'))).sort();
  return names.length ? names.map((n) => folder + n) : [token.value];
}

type Stage = { words: Token[]; redirect?: { path: string; append: boolean } };

function runPipeline(shell: Shell, stages: Stage[]): Result {
  const win = isWindows(shell.os);
  const table = tableFor(shell);
  const screen: string[] = [];
  let stdin: string | undefined;
  let ok = true;
  let clear = false;

  stages.forEach((stage, index) => {
    const last = index === stages.length - 1;
    let [name = '', ...args] = stage.words.flatMap((t) => expand(shell, t));
    if (win) {
      // cmd "cd..", "cd\" va "dir/a" ko'rinishlarini ham qabul qiladi
      const glued = /^([a-z]+)((?:\.\.|\\|\/).*)$/i.exec(name);
      if (glued && Object.hasOwn(table, glued[1].toLowerCase())) {
        name = glued[1];
        args.unshift(glued[2]);
      }
      name = name.toLowerCase();
    }

    let reply: Reply;
    if (!name) reply = done();
    else if (Object.hasOwn(table, name)) reply = table[name].run({ shell, args, stdin, tty: last && !stage.redirect });
    else if (!win && name.includes('/')) {
      const { node } = locate(shell, name);
      reply = fail(
        !node ? `${name}: No such file or directory` : node.type === 'dir' ? `${name}: Is a directory` : node.mode & 0o100 ? `${name}: running scripts is not simulated yet` : `${name}: Permission denied`,
      );
    } else
      reply = fail(
        win
          ? `'${name}' is not recognized as an internal or external command,\noperable program or batch file.`
          : shell.os === 'macos' ? `zsh: command not found: ${name}` : `bash: ${name}: command not found`,
      );

    if (reply.clear) clear = true;
    if (reply.err) screen.push(reply.err);
    ok = reply.ok ?? true;
    if (reply.out && reply.out.length > MAX_TEXT) reply = { ...reply, out: reply.out.slice(0, MAX_TEXT) };
    stdin = reply.out ?? '';

    if (stage.redirect) {
      const echoed = name === 'echo' && reply.ok !== false;
      const noNewline = !win && name === 'echo' && args[0] === '-n';
      const text = reply.out ? reply.out + (noNewline ? '' : '\n') : echoed && !noNewline ? '\n' : '';
      const path = win ? fromWindows(stage.redirect.path) : stage.redirect.path;
      if (!writeFile(shell, path, text, stage.redirect.append)) {
        screen.push(win ? 'Access is denied.' : `bash: ${path}: cannot write`);
        ok = false;
      }
      stdin = '';
    } else if (last && reply.out !== undefined) screen.push(reply.out);
  });

  return { output: screen.join('\n'), ok, clear };
}

export function execute(shell: Shell, line: string): Result {
  if (shell.session) {
    shell.input.push(line);
    const reply = shell.session.input(line);
    return { output: [reply.err, reply.out].filter(Boolean).join('\n').slice(0, MAX_TEXT), ok: reply.ok ?? true, clear: reply.clear };
  }
  if (!line.trim()) return { output: '', ok: true };
  shell.input.push(line.trim());
  shell.history.push(line.trim());
  const syntaxError = (message: string): Result => ({ output: message, ok: false });
  const tokens = tokenize(line, shell);
  if (!tokens) return syntaxError('syntax error: unclosed quote');

  const pipelines: { after: string; stages: Stage[] }[] = [{ after: '', stages: [{ words: [] }] }];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const pipeline = pipelines[pipelines.length - 1];
    const stage = pipeline.stages[pipeline.stages.length - 1];
    if (!token.operator) {
      stage.words.push(token);
      continue;
    }
    const empty = !stage.words.length && !stage.redirect;
    if (token.value === '>' || token.value === '>>') {
      const next = tokens[++i];
      if (!next || next.operator) return syntaxError("syntax error near unexpected token 'newline'");
      stage.redirect = { path: next.value, append: token.value === '>>' };
    } else if (empty) return syntaxError(`syntax error near unexpected token '${token.value}'`);
    else if (token.value === '|') pipeline.stages.push({ words: [] });
    else pipelines.push({ after: token.value, stages: [{ words: [] }] });
  }

  const output: string[] = [];
  let ok = true;
  let clear = false;
  for (const { after, stages } of pipelines) {
    if ((after === '&&' && !ok) || (after === '||' && ok)) continue;
    if (stages.length === 1 && !stages[0].words.length && !stages[0].redirect) continue;
    const result = runPipeline(shell, stages);
    if (result.clear) {
      clear = true;
      output.length = 0;
    }
    if (result.output) output.push(result.output);
    ok = result.ok;
  }
  return { output: output.join('\n'), ok, clear };
}

/** Tab bosilganda buyruq yoki fayl nomini to'ldiradi */
export function complete(shell: Shell, line: string): string {
  const win = isWindows(shell.os);
  const start = line.lastIndexOf(' ') + 1;
  const word = line.slice(start);
  const slash = Math.max(word.lastIndexOf('/'), win ? word.lastIndexOf('\\') : -1) + 1;
  const prefix = word.slice(slash);
  const same = (name: string) => (win ? name.toLowerCase().startsWith(prefix.toLowerCase()) : name.startsWith(prefix));
  let options: string[];
  if (start === 0 && !slash) {
    options = commandNames(shell).filter(same).map((name) => name + ' ');
  } else {
    const folder = word.slice(0, slash);
    const { node } = locate(shell, (win ? fromWindows(folder) : folder) || '.');
    if (node?.type !== 'dir') return line;
    options = [...node.children]
      .filter(([name, child]) => same(name) && (win ? !child.hidden : prefix.startsWith('.') || !name.startsWith('.')))
      .map(([name, child]) => name + (child.type === 'dir' ? (win ? '\\' : '/') : ' '));
  }
  if (!prefix || !options.length) return line;
  // Bir nechta variant bo'lsa, umumiy boshlanishigacha to'ldiramiz
  let common = options[0];
  while (!options.every((o) => o.startsWith(common))) common = common.slice(0, -1);
  return common.length >= prefix.length ? line.slice(0, start + slash) + common : line;
}
