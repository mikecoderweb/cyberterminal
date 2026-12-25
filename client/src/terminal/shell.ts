import { MAX_TEXT, done, fail, locate, writeFile, type Command, type Reply, type Shell } from './core';
import { admin, textTools } from './admin';
import { linux, macos, unix, variablesOf, wildcard } from './unix';
import { fromWindows, toWindows, windows } from './windows';
import { editors, legacyNetwork } from './programs';
import { cmdletNames, powershell } from './powershell';
import { git } from './git';
import { docker, dockerCurl } from './docker';
import { withNet } from './net';
import { sql } from './sql';
import { rx } from './rx';
import { ssh } from './ssh';
import { crypto, firewall, forensics, web } from './sec';
import { pythonCommands } from './python';
import { cloud } from './cloud';
import { k8s } from './k8s';
import * as box from './toolbox';
import { nodeTools } from './npm';
import { psNeedsScript, psRun, psUnfinished } from './psscript';
import { ScriptError, callFunction, calculate, compound, hasFunction, runFile, runScript, scriptTools, setVariable, splitStatements, unfinished } from './script';
import { isWindows } from './core';

import { unixExtraCommands, windowsExtraCommands } from './extra';
export { OS_LIST, createShell, isOS, type OS, type Shell } from './core';

export type Result = { output: string; ok: boolean; clear?: boolean; code?: number; /** Buyruq tugallanmagan: terminal davom qatorini kutyapti */ more?: boolean; /** Ko'p qatorli buyruq tugagach, uning to'liq matni */ command?: string };

const shared: Record<string, Command> = {
  // Flagni challenge o'zi tekshiradi
  submit: { help: 'send a flag: submit CT{...}', run: ({ args }) => (args.length === 1 ? done() : fail('usage: submit CT{...}')) },
};

const unixShared: Record<string, Command> = {
  ...shared,
  ...unixExtraCommands,
  echo: {
    help: 'print text (-n no newline, -e escapes)',
    run: ({ args }) => {
      let rest = args;
      let escapes = false;
      while (rest[0] && /^-[neE]+$/.test(rest[0])) {
        if (rest[0].includes('e')) escapes = true;
        rest = rest.slice(1);
      }
      const text = rest.join(' ');
      return done(escapes ? text.replace(/\\([nt\\])/g, (_, c: string) => (c === 'n' ? '\n' : c === 't' ? '\t' : '\\')) : text);
    },
  },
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
  xargs: {
    help: 'run a command with arguments taken from input: find . -name "*.tmp" | xargs rm',
    run: (context) => {
      const [name = 'echo', ...args] = context.args;
      const table = tableFor(context.shell);
      if (!Object.hasOwn(table, name) || name === 'xargs') return fail(`xargs: ${name}: No such file or directory`);
      const input = (context.stdin ?? '').split(/\s+/).filter(Boolean);
      return input.length ? table[name].run({ ...context, args: [...args, ...input], stdin: undefined }) : done();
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
    linux: { ...unix, ...textTools, ...linux, ...admin, ...editors, ...legacyNetwork, ...unixShared, ...scriptTools },
    macos: { ...unix, ...textTools, ...macos, ...editors, ...unixShared, ...scriptTools },
    git: { ...unix, ...textTools, ...editors, ...unixShared, ...git },
    bash: { ...unix, ...textTools, ...linux, ...editors, ...unixShared, ...scriptTools },
    docker: dockerTable(),
    ssh: { ...unix, ...textTools, ...linux, ...editors, ...legacyNetwork, ...unixShared, ...scriptTools, ...ssh },
    regex: { ...unix, ...textTools, ...linux, ...editors, ...unixShared, ...scriptTools, ...rx },
    sql: { ...unix, ...textTools, ...linux, ...editors, ...unixShared, ...scriptTools, ...sql },
    soc: socTable(),
    web: webTable(),
    forensics: { ...unix, ...textTools, ...linux, ...editors, ...unixShared, ...scriptTools, ...forensics, sha256sum: crypto.sha256sum, md5sum: crypto.md5sum },
    hardening: { ...unix, ...textTools, ...linux, ...admin, ...editors, ...legacyNetwork, ...unixShared, ...scriptTools },
    appsec: { ...unix, ...textTools, ...linux, ...admin, ...editors, ...legacyNetwork, ...unixShared, ...scriptTools },
    netdef: netdefTable(),
    ir: { ...socTable(), sha256sum: crypto.sha256sum, md5sum: crypto.md5sum },
    cloud: { ...unix, ...textTools, ...linux, ...editors, ...unixShared, ...scriptTools, ...cloud },
    netbasics: { ...unix, ...textTools, ...linux, ...admin, ...editors, ...legacyNetwork, ...unixShared, ...scriptTools },
    k8s: { ...unix, ...textTools, ...linux, ...editors, ...unixShared, ...scriptTools, ...k8s },
    osint: { ...unix, ...textTools, ...linux, ...editors, ...unixShared, ...scriptTools, ...box.osint },
    wifi: { ...unix, ...textTools, ...linux, ...editors, ...unixShared, ...scriptTools, ...box.wifiSim, ...box.pwtools },
    ddos: { ...unix, ...textTools, ...linux, ...editors, ...unixShared, ...scriptTools, ...box.ddosSim },
    mitm: { ...unix, ...textTools, ...linux, ...editors, ...unixShared, ...scriptTools, ...box.mitmSim },
    mitre: { ...unix, ...textTools, ...linux, ...editors, ...unixShared, ...scriptTools, ...box.mitreSim },
    core: { ...unix, ...textTools, ...linux, ...editors, ...unixShared, ...scriptTools, ...crypto },
    arsenal: { ...unix, ...textTools, ...linux, ...editors, ...unixShared, ...scriptTools, ...box.ipTools, ...box.hydraArsenal, ...box.phoneinfoga },
    webfuzz: { ...unix, ...textTools, ...linux, ...editors, ...unixShared, ...scriptTools, ...box.webfuzz },
    hydra: { ...unix, ...textTools, ...linux, ...editors, ...unixShared, ...scriptTools, ...box.hydra },
    burp: { ...unix, ...textTools, ...linux, ...editors, ...unixShared, ...scriptTools, ...box.burp },
    owasp: { ...unix, ...textTools, ...linux, ...editors, ...unixShared, ...scriptTools, ...box.owasp },
    wazuh: { ...unix, ...textTools, ...linux, ...editors, ...unixShared, ...scriptTools, ...box.wazuh },
    metasploit: { ...unix, ...textTools, ...linux, ...editors, ...unixShared, ...scriptTools, ...box.metasploit },
    machine: { ...unix, ...textTools, ...linux, ...editors, ...unixShared, ...scriptTools, ...box.machine },
    npm: { ...unix, ...textTools, ...linux, ...editors, ...unixShared, ...scriptTools, ...nodeTools },
    python: { ...unix, ...textTools, ...linux, ...editors, ...unixShared, ...scriptTools, ...pythonCommands },
    crypto: { ...unix, ...textTools, ...linux, ...editors, ...unixShared, ...scriptTools, ...crypto },
    nmap: withNet({ ...unix, ...textTools, ...linux, ...editors, ...legacyNetwork, ...unixShared, ...scriptTools }),
    windows: { ...windows, ...windowsExtraCommands, ...windowsShared },
    powershell,
  })[shell.os];
function socTable(): Record<string, Command> {
  const base: Record<string, Command> = { ...unix, ...textTools, ...linux, ...admin, ...editors, ...legacyNetwork, ...unixShared, ...scriptTools };
  return { ...base, ...firewall(base) };
}
function webTable(): Record<string, Command> {
  const base: Record<string, Command> = { ...unix, ...textTools, ...linux, ...editors, ...legacyNetwork, ...unixShared, ...scriptTools };
  return { ...base, ...web(base.curl) };
}
function netdefTable(): Record<string, Command> {
  const base = withNet({ ...unix, ...textTools, ...linux, ...admin, ...editors, ...legacyNetwork, ...unixShared, ...scriptTools });
  return { ...base, ...firewall(base) };
}
function dockerTable(): Record<string, Command> {
  const base: Record<string, Command> = { ...unix, ...textTools, ...linux, ...editors, ...legacyNetwork, ...unixShared, ...scriptTools, ...docker };
  base.curl = dockerCurl(base.curl);
  return base;
}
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
    : { ...variablesOf(shell), ...shell.locals };
  const variable = ps ? /^\$env:(\w+)/i : win ? /^%(\w+)%/ : /^\$(?:\{(#?)(\w+)(?::-([^}]*))?\}|(\w+)|([?#@*]))/;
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
    if (!win && quote !== "'" && char === '$' && line[i + 1] === '(') {
      // $(buyruq) va $((hisob))
      const close = closing(line, i + 1);
      if (close < 0) return null;
      const inner = line.slice(i + 2, close);
      const value = inner.startsWith('(') && inner.endsWith(')') ? String(calculate(shell, inner.slice(1, -1))) : substitute(shell, inner);
      i = close;
      if (quote || /^[A-Za-z_]\w*=/.test(word?.value ?? '')) add(value);
      else
        value
          .split(/\s+/)
          .filter(Boolean)
          .forEach((piece, n) => {
            if (n) end();
            add(piece);
          });
      continue;
    }
    const found = quote !== "'" ? variable.exec(line.slice(i)) : null;
    if (found) {
      const unix = !win && !ps;
      const name = unix ? (found[2] ?? found[4] ?? found[5]) : found[1];
      const key = win ? name.toUpperCase() : name;
      const value = Object.hasOwn(variables, key) ? variables[key] : undefined;
      if (unix && found[1]) add(String((value ?? '').length));
      else if (unix && found[3] !== undefined && !value) add(found[3]);
      else add(value ?? (win ? found[0] : ''));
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

/** "(" dan boshlab unga mos ")" ning o'rni; topilmasa -1 */
function closing(line: string, open: number): number {
  let level = 0;
  let quote = '';
  for (let i = open; i < line.length; i++) {
    const char = line[i];
    if (quote) {
      if (char === quote) quote = '';
      else if (char === '\\' && quote === '"') i++;
    } else if (char === '"' || char === "'") quote = char;
    else if (char === '\\') i++;
    else if (char === '(') level++;
    else if (char === ')' && --level === 0) return i;
  }
  return -1;
}

let nesting = 0;
function substitute(shell: Shell, command: string): string {
  if (nesting >= 5) throw new ScriptError('command substitution nested too deeply');
  nesting++;
  try {
    return run(shell, command).output.replace(/\n+$/, '');
  } finally {
    nesting--;
  }
}

/** So'zlarni yoyadi ($o'zgaruvchi, *.txt); operator uchrasa undefined */
export function words(shell: Shell, text: string): string[] | undefined {
  try {
    const tokens = tokenize(text, shell);
    return !tokens || tokens.some((t) => t.operator) ? undefined : tokens.flatMap((t) => expand(shell, t));
  } catch (error) {
    if (error instanceof ScriptError) return undefined;
    throw error;
  }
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
  let code: number | undefined;

  stages.forEach((stage, index) => {
    const last = index === stages.length - 1;
    // NAME=value: o'zgaruvchi yaratadi; buyruq oldida bo'lsa faqat shu buyruq uchun amal qiladi
    let tokens = stage.words;
    let assignError: string | undefined;
    const temporary: [string, string | undefined][] = [];
    if (!win) {
      let n = 0;
      while (n < tokens.length && !tokens[n].glob && /^[A-Za-z_]\w*=/.test(tokens[n].value)) n++;
      if (n) {
        for (const { value } of tokens.slice(0, n)) {
          const [name, text] = [value.slice(0, value.indexOf('=')), value.slice(value.indexOf('=') + 1)];
          if (n === tokens.length) assignError ??= setVariable(shell, name, text);
          else {
            temporary.push([name, shell.env[name]]);
            shell.env[name] = text;
          }
        }
        tokens = tokens.slice(n);
      }
    }
    let [name = '', ...args] = tokens.flatMap((t) => expand(shell, t));
    if (win) {
      // cmd "cd..", "cd\" va "dir/a" ko'rinishlarini ham qabul qiladi
      const glued = /^([a-z]+)((?:\.\.|\\|\/).*)$/i.exec(name);
      if (glued && Object.hasOwn(table, glued[1].toLowerCase())) {
        name = glued[1];
        args.unshift(glued[2]);
      }
      name = name.toLowerCase();
    }

    // alias: qisqa nom o'rniga to'liq buyruq qo'yiladi
    if (!win && shell.aliases && Object.hasOwn(shell.aliases, name)) {
      const [full = '', ...first] = shell.aliases[name].split(/\s+/).filter(Boolean);
      name = full;
      args = [...first, ...args];
    }

    let reply: Reply;
    if (!name) reply = assignError ? fail(assignError) : done();
    else if (!win && hasFunction(shell, name)) reply = callFunction(shell, name, args);
    else if (Object.hasOwn(table, name)) reply = table[name].run({ shell, args, stdin, tty: last && !stage.redirect });
    else if (!win && name.includes('/')) {
      const { node } = locate(shell, name);
      if (!node) reply = fail(`${name}: No such file or directory`);
      else if (node.type === 'dir') reply = fail(`${name}: Is a directory`);
      else if (node.mode & 0o100) reply = runFile(shell, name, name, args, { isolated: true });
      else reply = fail(`${name}: Permission denied`);
    } else
      reply = fail(
        win
          ? `'${name}' is not recognized as an internal or external command,\noperable program or batch file.`
          : shell.os === 'macos' ? `zsh: command not found: ${name}` : `bash: ${name}: command not found`,
      );

    for (const [key, old] of temporary) {
      if (old === undefined) delete shell.env[key];
      else shell.env[key] = old;
    }
    if (reply.clear) clear = true;
    if (reply.err) screen.push(reply.err);
    ok = reply.ok ?? true;
    code = reply.code;
    if (reply.out && reply.out.length > MAX_TEXT) reply = { ...reply, out: reply.out.slice(0, MAX_TEXT) };
    stdin = reply.out ?? '';

    if (stage.redirect) {
      const echoed = name === 'echo' && reply.ok !== false;
      const noNewline = !win && name === 'echo' && /^-[neE]*n[neE]*$/.test(args[0] ?? '');
      const text = reply.out ? reply.out + (noNewline ? '' : '\n') : echoed && !noNewline ? '\n' : '';
      const path = win ? fromWindows(stage.redirect.path) : stage.redirect.path;
      if (!writeFile(shell, path, text, stage.redirect.append)) {
        screen.push(win ? 'Access is denied.' : `bash: ${path}: cannot write`);
        ok = false;
      }
      stdin = '';
    } else if (last && reply.out !== undefined) screen.push(reply.out);
  });

  return { output: screen.join('\n'), ok, clear, ...(code === undefined ? {} : { code }) };
}

export function execute(shell: Shell, line: string): Result {
  if (shell.session) {
    shell.input.push(line);
    const reply = shell.session.input(line);
    return {
      output: [reply.err, reply.out].filter(Boolean).join('\n').slice(0, MAX_TEXT),
      ok: reply.ok ?? true,
      clear: reply.clear,
      ...(reply.code === undefined ? {} : { code: reply.code }),
      ...(reply.more ? { more: true } : {}),
      ...(reply.command ? { command: reply.command } : {}),
    };
  }
  if (!line.trim()) return { output: '', ok: true };
  shell.input.push(line.trim());
  // Ekranni tozalash hamma terminalda ishlaydi: Windows'da "clear", Linux'da "cls" yoki "Clear" ham
  if (/^(clear|cls)$/i.test(line.trim())) {
    shell.history.push(line.trim());
    return { output: '', ok: true, clear: true };
  }
  if (!isWindows(shell.os) && unfinished(line)) return continueInput(shell, line.trim());
  if (shell.os === 'powershell' && psUnfinished(line)) return continueInput(shell, line.trim());
  shell.history.push(line.trim());
  const result = run(shell, line);
  if (!isWindows(shell.os)) shell.locals['?'] = String(result.code ?? (result.ok ? 0 : 1));
  return result;
}

/** Tugallanmagan buyruq (ochiq qo'shtirnoq, if/for/while/case): `> ` bilan davom qatorlarini yig'adi */
function continueInput(shell: Shell, first: string): Result {
  const buffer = [first];
  shell.session = {
    continuation: true,
    prompt: () => '> ',
    input: (next) => {
      if (next === '\x03') {
        shell.session = undefined;
        return { ok: false };
      }
      buffer.push(next);
      const text = buffer.join('\n');
      if (shell.os === 'powershell' ? psUnfinished(text) : unfinished(text)) return { ok: true, more: true };
      shell.session = undefined;
      shell.history.push(text);
      const result = run(shell, text);
      shell.locals['?'] = String(result.code ?? (result.ok ? 0 : 1));
      return { out: result.output, ok: result.ok, clear: result.clear, code: result.code, command: text };
    },
  };
  return { output: '', ok: true, more: true };
}

/** Skript konstruksiyalari ($?, if, for...) bor yoki `;` dan keyin o'zgaruvchi ishlatilgan qatorlar buyruq-ba-buyruq bajariladi */
function run(shell: Shell, line: string): Result {
  if (shell.os === 'powershell' && !shell.session && psNeedsScript(line, shell)) {
    const { output, ok } = psRun(shell, line);
    return { output, ok };
  }
  if (!isWindows(shell.os) && !shell.session) {
    const statements = splitStatements(line);
    if (compound(line) || (statements && statements.length > 1 && line.includes('$'))) {
      const { output, ok, code } = runScript(shell, line, [], { name: shell.locals['0'] ?? 'bash', isolated: false });
      return { output, ok, code };
    }
  }
  return evaluate(shell, line);
}

export function evaluate(shell: Shell, line: string): Result {
  if (!isWindows(shell.os) && /^\s*#/.test(line)) return { output: '', ok: true };
  // [[ a && b ]] ichidagi && va || test'ning -a va -o siga aylantiriladi
  if (!isWindows(shell.os) && line.includes('[[')) line = line.replace(/\[\[\s([\s\S]*?)\s\]\]/g, (_, inner: string) => `[[ ${inner.replace(/\s&&\s/g, ' -a ').replace(/\s\|\|\s/g, ' -o ').replace(/(==|!=|=)\s+([^\s'"]*[*?][^\s'"]*)/g, "$1 '$2'")} ]]`);
  const syntaxError = (message: string): Result => ({ output: message, ok: false });
  let tokens: Token[] | null;
  try {
    tokens = tokenize(line, shell);
  } catch (error) {
    if (error instanceof ScriptError) return syntaxError(`bash: ${error.message}`);
    throw error;
  }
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
  let code: number | undefined;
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
    code = result.code;
  }
  return { output: output.join('\n'), ok, clear, ...(code === undefined ? {} : { code }) };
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
