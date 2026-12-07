// Bash skriptlari: if / for / while / funksiyalar, test, $(...) va $((...)). Hammasi simulyatsiya
import { MAX_TEXT, canRead, canWrite, done, fail, lines, locate, writeFile, type Command, type Reply, type Shell } from './core';
import { evaluate, words } from './shell';
import { variablesOf, wildcard } from './unix';

export class ScriptError extends Error {}
export type ScriptResult = { output: string; ok: boolean; code: number; clear?: boolean };

const MAX_STEPS = 4000;
const MAX_LOOP = 1000;
const MAX_DEPTH = 8;
const MAX_VARIABLES = 40;
const PARAM = /^(\d+|[#@*])$/;

type Signal = { kind: 'exit' | 'return' | 'break' | 'continue'; code: number };
/** exit / return / break / continue shu belgi orqali yuqoriga ko'tariladi */
let signal: Signal | undefined;
let depth = 0;
let steps = 0;
/** Funksiya ichida `local` bilan e'lon qilingan nomlar */
const frames: Set<string>[] = [];
const functions = new WeakMap<Shell, Map<string, Node[]>>();
/** `echo x | bash script.sh`: skriptdagi read shu qatorlarni oladi */
let inputLines: string[] = [];

/* ---------- o'zgaruvchilar ---------- */

/** NAME=value: eksport qilingan bo'lsa env'ga, aks holda faqat shell'ga yoziladi */
export function setVariable(shell: Shell, name: string, value: string): string | undefined {
  if (value.length > 500) return `${name}: value too large`;
  if (Object.hasOwn(shell.env, name)) {
    shell.env[name] = value;
    return;
  }
  const named = Object.keys(shell.locals).filter((key) => /^[A-Za-z_]/.test(key)).length;
  if (!Object.hasOwn(shell.locals, name) && named >= MAX_VARIABLES) return 'too many variables';
  shell.locals[name] = value;
}

const paramsOf = (shell: Shell) => Array.from({ length: Number(shell.locals['#'] ?? 0) }, (_, i) => shell.locals[String(i + 1)] ?? '');

function setParams(shell: Shell, args: string[], zero?: string) {
  for (const key of Object.keys(shell.locals)) if (PARAM.test(key) && (zero !== undefined || key !== '0')) delete shell.locals[key];
  if (zero !== undefined) shell.locals['0'] = zero;
  args.forEach((value, i) => (shell.locals[String(i + 1)] = value));
  shell.locals['#'] = String(args.length);
  shell.locals['@'] = args.join(' ');
  shell.locals['*'] = args.join(' ');
}

const saveParams = (shell: Shell) => Object.fromEntries(Object.entries(shell.locals).filter(([key]) => PARAM.test(key)));
function restoreParams(shell: Shell, saved: Record<string, string>) {
  for (const key of Object.keys(shell.locals)) if (PARAM.test(key)) delete shell.locals[key];
  Object.assign(shell.locals, saved);
}

/* ---------- arifmetika ---------- */

export function arithmetic(source: string, value: (name: string) => number): number {
  const tokens = source.match(/\$[\w#?]+|\d+|[A-Za-z_]\w*|<=|>=|==|!=|&&|\|\||[-+*/%()<>!]|\S/g) ?? [];
  let at = 0;
  const syntax = (): never => {
    throw new ScriptError(`${source.trim()}: arithmetic syntax error`);
  };
  const apply = (op: string, a: number, b: number): number => {
    switch (op) {
      case '*': return a * b;
      case '/':
      case '%':
        if (b === 0) throw new ScriptError('division by 0');
        return op === '/' ? Math.trunc(a / b) : a % b;
      case '+': return a + b;
      case '-': return a - b;
      case '<': return +(a < b);
      case '>': return +(a > b);
      case '<=': return +(a <= b);
      case '>=': return +(a >= b);
      case '==': return +(a === b);
      case '!=': return +(a !== b);
      case '&&': return +(!!a && !!b);
      default: return +(!!a || !!b);
    }
  };
  const primary = (): number => {
    const token = tokens[at++];
    if (token === undefined) return syntax();
    if (token === '(') {
      const inner = or();
      if (tokens[at++] !== ')') syntax();
      return inner;
    }
    if (/^\d+$/.test(token)) return Number(token);
    if (/^\$?[A-Za-z_\d#?]/.test(token)) return value(token.replace('$', ''));
    return syntax();
  };
  const unary = (): number => {
    const token = tokens[at];
    if (token === '-' || token === '+' || token === '!') {
      at++;
      const inner = unary();
      return token === '-' ? -inner : token === '!' ? +!inner : inner;
    }
    return primary();
  };
  const level = (operators: string[], below: () => number) => (): number => {
    let left = below();
    while (operators.includes(tokens[at])) {
      const op = tokens[at++];
      left = apply(op, left, below());
    }
    return left;
  };
  const multiply = level(['*', '/', '%'], unary);
  const add = level(['+', '-'], multiply);
  const relate = level(['<', '>', '<=', '>='], add);
  const equal = level(['==', '!='], relate);
  const and = level(['&&'], equal);
  const or = level(['||'], and);
  if (!tokens.length) return 0;
  const result = or();
  if (at < tokens.length) syntax();
  return result;
}

const numberOf = (shell: Shell) => (name: string) => {
  const value = Number(shell.locals[name] ?? variablesOf(shell)[name]);
  return Number.isFinite(value) ? Math.trunc(value) : 0;
};
export const calculate = (shell: Shell, source: string) => arithmetic(source, numberOf(shell));

/* ---------- qatorlarni bo'laklash va daraxt ---------- */

/** Skript matnini buyruqlarga ajratadi: ; va yangi qator bo'yicha (qo'shtirnoq va $(...) ichida emas) */
export function splitStatements(text: string): string[] | undefined {
  const out: string[] = [];
  let buffer = '';
  let quote = '';
  let nested = 0;
  const push = () => {
    if (buffer.trim()) out.push(buffer.trim());
    buffer = '';
  };
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quote === "'") {
      buffer += char;
      if (char === "'") quote = '';
    } else if (char === '\\' && text[i + 1] === '\n') i++;
    else if (char === '\\' && i + 1 < text.length) buffer += char + text[++i];
    else if (char === '"') {
      quote = quote ? '' : '"';
      buffer += char;
    } else if (char === "'" && !quote) {
      quote = "'";
      buffer += char;
    } else if (char === '$' && text[i + 1] === '(') {
      nested++;
      buffer += '$(';
      i++;
    } else if (nested && char === '(') {
      nested++;
      buffer += char;
    } else if (nested && char === ')') {
      nested--;
      buffer += char;
    } else if (!quote && !nested && char === '#' && (!buffer || /\s/.test(buffer[buffer.length - 1]))) {
      while (i + 1 < text.length && text[i + 1] !== '\n') i++;
    } else if (!quote && !nested && char === ';' && text[i + 1] === ';') {
      push();
      out.push(';;');
      i++;
    } else if (!quote && !nested && (char === ';' || char === '\n')) push();
    else buffer += char;
  }
  if (quote || nested) return undefined;
  push();
  return out;
}

type Entry = { kw?: string; text: string };
const KEYWORD = /^(if|then|elif|else|fi|for|do|done|while|until|case|esac|\{|\})(?:\s+([\s\S]*))?$/;
const CLAUSE = /^\(?\s*([^\s()][^()]*?)\s*\)\s*([\s\S]*)$/;
const FUNCTION = [
  /^([A-Za-z_][\w-]*)\s*\(\s*\)\s*(\{)?\s*([\s\S]*)$/,
  /^function\s+([A-Za-z_][\w-]*)\s*(?:\(\s*\))?\s*(\{)?\s*([\s\S]*)$/,
];

/** then/do/else kabi so'zlar va ularning orqasidagi buyruqni alohida yozuvlarga ajratadi */
function entries(statements: string[]): Entry[] {
  const out: Entry[] = [];
  const queue = [...statements];
  let cases = 0;
  while (queue.length) {
    const text = queue.shift()!;
    if (text === ';;') {
      out.push({ kw: ';;', text: '' });
      continue;
    }
    if (cases) {
      const clause = CLAUSE.exec(text);
      if (clause && !KEYWORD.test(text)) {
        out.push({ kw: 'clause', text: clause[1] });
        if (clause[2].trim()) queue.unshift(clause[2].trim());
        continue;
      }
    }
    const keyword = KEYWORD.exec(text);
    if (keyword) {
      const [, word, rest = ''] = keyword;
      if (word === 'for') out.push({ kw: word, text: rest.trim() });
      else if (word === 'case') {
        const [subject, ...after] = rest.split(/\s+in(?:\s+|$)/);
        out.push({ kw: word, text: subject.trim() });
        cases++;
        if (after.join(' ').trim()) queue.unshift(after.join(' ').trim());
      } else {
        if (word === 'esac') cases = Math.max(0, cases - 1);
        if (word !== '{') out.push({ kw: word, text: '' });
        if (rest.trim()) queue.unshift(rest.trim());
      }
      continue;
    }
    const definition = FUNCTION.map((re) => re.exec(text)).find(Boolean);
    if (definition) {
      out.push({ kw: 'func', text: definition[1] });
      if (definition[3].trim()) queue.unshift(definition[3].trim());
      continue;
    }
    out.push({ text });
  }
  return out;
}

type Node =
  | { kind: 'cmd'; text: string }
  | { kind: 'if'; branches: { cond: Node[]; body: Node[] }[]; other?: Node[]; redirect?: string }
  | { kind: 'for'; name: string; items?: string; body: Node[]; redirect?: string }
  | { kind: 'while'; until: boolean; cond: Node[]; body: Node[]; redirect?: string }
  | { kind: 'case'; word: string; clauses: { patterns: string[]; body: Node[] }[] }
  | { kind: 'func'; name: string; body: Node[] };

function parse(list: Entry[]): Node[] {
  let at = 0;
  const unexpected = (): never => {
    const entry = list[at];
    throw new ScriptError(entry ? `syntax error near unexpected token '${entry.kw ?? entry.text}'` : 'syntax error: unexpected end of file');
  };
  const expect = (kw: string) => (list[at]?.kw === kw ? at++ : unexpected());
  /** done > file / fi >> file: butun konstruksiya natijasi faylga yoziladi */
  const redirect = (): string | undefined => {
    const entry = list[at];
    // done > file, done >> file va done | buyruq
    if (entry && !entry.kw && /^(>>?|\|(?!\|))/.test(entry.text)) {
      at++;
      return entry.text;
    }
  };
  const block = (stops: string[]): Node[] => {
    const nodes: Node[] = [];
    while (at < list.length) {
      const entry = list[at];
      if (entry.kw && stops.includes(entry.kw)) return nodes;
      if (!entry.kw) {
        nodes.push({ kind: 'cmd', text: entry.text });
        at++;
        continue;
      }
      if (entry.kw === 'if') {
        at++;
        const branches: { cond: Node[]; body: Node[] }[] = [];
        let other: Node[] | undefined;
        let cond = block(['then']);
        expect('then');
        for (;;) {
          branches.push({ cond, body: block(['elif', 'else', 'fi']) });
          if (list[at]?.kw === 'elif') {
            at++;
            cond = block(['then']);
            expect('then');
            continue;
          }
          if (list[at]?.kw === 'else') {
            at++;
            other = block(['fi']);
          }
          expect('fi');
          break;
        }
        nodes.push({ kind: 'if', branches, other, redirect: redirect() });
      } else if (entry.kw === 'for') {
        const header = /^([A-Za-z_]\w*)(\s+in\b)?\s*([\s\S]*)$/.exec(entry.text);
        if (!header) throw new ScriptError("syntax error near unexpected token 'for'");
        at++;
        expect('do');
        const body = block(['done']);
        expect('done');
        nodes.push({ kind: 'for', name: header[1], items: header[2] ? header[3] : undefined, body, redirect: redirect() });
      } else if (entry.kw === 'while' || entry.kw === 'until') {
        at++;
        const cond = block(['do']);
        expect('do');
        const body = block(['done']);
        expect('done');
        nodes.push({ kind: 'while', until: entry.kw === 'until', cond, body, redirect: redirect() });
      } else if (entry.kw === 'case') {
        at++;
        const clauses: { patterns: string[]; body: Node[] }[] = [];
        while (list[at]?.kw === 'clause') {
          const patterns = list[at].text.split('|').map((p) => p.trim().replace(/^["']|["']$/g, ''));
          at++;
          const body = block([';;', 'esac', 'clause']);
          if (list[at]?.kw === ';;') at++;
          clauses.push({ patterns, body });
        }
        expect('esac');
        nodes.push({ kind: 'case', word: entry.text, clauses });
      } else if (entry.kw === 'func') {
        at++;
        const body = block(['}']);
        expect('}');
        nodes.push({ kind: 'func', name: entry.text, body });
      } else unexpected();
    }
    return nodes;
  };
  const tree = block([]);
  return tree;
}

/* ---------- bajarish ---------- */

type Run = { shell: Shell; out: string[]; status: number };

const setStatus = (run: Run, code: number) => {
  run.status = code;
  run.shell.locals['?'] = String(code);
};
const stop = (run: Run, message: string) => {
  run.out.push(message);
  signal = { kind: 'exit', code: 1 };
  setStatus(run, 1);
};

function runNodes(run: Run, nodes: Node[]) {
  const { shell } = run;
  /** break/continue/exit kelgan bo'lsa true: tsikl yoki skript to'xtaydi */
  const loopStep = (): 'stop' | 'next' | 'go' => {
    if (!signal) return 'go';
    if (signal.kind === 'break') {
      signal = undefined;
      return 'stop';
    }
    if (signal.kind === 'continue') {
      signal = undefined;
      return 'next';
    }
    return 'stop';
  };
  for (const node of nodes) {
    if (signal) return;
    if ((node.kind === 'if' || node.kind === 'for' || node.kind === 'while') && node.redirect?.startsWith('|')) {
      // Tsikl natijasi keyingi buyruqqa pipe orqali uzatiladi: vaqtinchalik yashirin fayl orqali
      const inner: Run = { shell, out: [], status: run.status };
      runNodes(inner, [{ ...node, redirect: undefined }]);
      const temp = `${shell.home}/.ct-pipe`;
      writeFile(shell, temp, inner.out.length ? inner.out.join('\n') + '\n' : '', false);
      const result = evaluate(shell, `cat '${temp}' | ${node.redirect.slice(1).trim()}`);
      evaluate(shell, `rm -f '${temp}'`);
      if (result.output) run.out.push(result.output);
      setStatus(run, result.code ?? (result.ok ? 0 : 1));
      continue;
    }
    if ((node.kind === 'if' || node.kind === 'for' || node.kind === 'while') && node.redirect) {
      const inner: Run = { shell, out: [], status: run.status };
      runNodes(inner, [{ ...node, redirect: undefined }]);
      setStatus(run, inner.status);
      const target = words(shell, node.redirect.replace(/^>>?\s*/, ''))?.[0];
      if (!target) run.out.push("syntax error near unexpected token `newline'");
      else if (!writeFile(shell, target, inner.out.length ? inner.out.join('\n') + '\n' : '', node.redirect.startsWith('>>'))) run.out.push(`bash: ${target}: cannot write`);
      continue;
    }
    if (node.kind === 'cmd') {
      if (++steps > MAX_STEPS) return stop(run, 'script: too many steps (is there an endless loop?)');
      const result = evaluate(shell, node.text);
      if (result.clear) run.out.length = 0;
      if (result.output) run.out.push(result.output);
      setStatus(run, result.code ?? (result.ok ? 0 : 1));
    } else if (node.kind === 'if') {
      let matched = false;
      for (const { cond, body } of node.branches) {
        runNodes(run, cond);
        if (signal) return;
        if (run.status === 0) {
          runNodes(run, body);
          matched = true;
          break;
        }
      }
      if (!matched) {
        if (node.other) runNodes(run, node.other);
        else setStatus(run, 0);
      }
    } else if (node.kind === 'for') {
      const items = node.items === undefined ? paramsOf(shell) : words(shell, node.items);
      if (!items) return stop(run, 'syntax error: bad word list');
      let count = 0;
      for (const item of items) {
        if (++count > MAX_LOOP) return stop(run, 'script: too many loop iterations');
        const problem = setVariable(shell, node.name, item);
        if (problem) return stop(run, problem);
        runNodes(run, node.body);
        const next = loopStep();
        if (next === 'stop') {
          if (signal) return;
          break;
        }
      }
      if (!signal) setStatus(run, 0);
    } else if (node.kind === 'while') {
      let count = 0;
      for (;;) {
        if (++count > MAX_LOOP) return stop(run, 'script: too many loop iterations (is the condition ever false?)');
        runNodes(run, node.cond);
        if (signal) return;
        if ((run.status === 0) === node.until) break;
        runNodes(run, node.body);
        const next = loopStep();
        if (next === 'stop') {
          if (signal) return;
          break;
        }
      }
      if (!signal) setStatus(run, 0);
    } else if (node.kind === 'case') {
      const value = words(shell, node.word)?.join(' ') ?? '';
      const clause = node.clauses.find(({ patterns }) => patterns.some((p) => wildcard(p).test(value)));
      if (clause) runNodes(run, clause.body);
      else setStatus(run, 0);
    } else {
      let table = functions.get(shell);
      if (!table) functions.set(shell, (table = new Map()));
      if (!table.has(node.name) && table.size >= 20) return stop(run, 'too many functions');
      table.set(node.name, node.body);
      setStatus(run, 0);
    }
  }
}

function compile(source: string): Node[] | string {
  const statements = splitStatements(source);
  if (!statements) return 'syntax error: unexpected end of file';
  try {
    return parse(entries(statements));
  } catch (error) {
    if (error instanceof ScriptError) return error.message;
    throw error;
  }
}

/** Buyruq tugallanmagan (ochiq qo'shtirnoq, if/for/while/case yopilmagan) bo'lsa true: terminal davomini kutadi */
export function unfinished(text: string): boolean {
  if (/\\$/.test(text.trimEnd()) && text.trimEnd() === text.replace(/\s+$/, '')) return true;
  const result = compile(text);
  return typeof result === 'string' && result.includes('unexpected end of file');
}

export const compound = (line: string): boolean =>
  (splitStatements(line) ?? []).some((statement) => KEYWORD.test(statement) || FUNCTION.some((re) => re.test(statement)));

export function runScript(shell: Shell, source: string, args: string[], options: { name: string; isolated: boolean }): ScriptResult {
  if (depth >= MAX_DEPTH) return { output: `${options.name}: maximum nesting depth exceeded`, ok: false, code: 1 };
  const tree = compile(source);
  if (typeof tree === 'string') return { output: tree, ok: false, code: 2 };

  if (depth === 0) steps = 0;
  depth++;
  const parameters = saveParams(shell);
  const before = options.isolated ? { env: { ...shell.env }, locals: { ...shell.locals }, cwd: shell.cwd } : undefined;
  // Alohida jarayon: eksport qilinmagan o'zgaruvchilar unga o'tmaydi
  if (options.isolated) for (const key of Object.keys(shell.locals)) delete shell.locals[key];
  if (options.isolated || args.length) setParams(shell, args, options.isolated ? options.name : undefined);
  const run: Run = { shell, out: [], status: Number(shell.locals['?'] ?? 0) };
  try {
    runNodes(run, tree);
  } finally {
    depth--;
    restoreParams(shell, parameters);
    if (before) {
      for (const key of Object.keys(shell.env)) delete shell.env[key];
      Object.assign(shell.env, before.env);
      for (const key of Object.keys(shell.locals)) delete shell.locals[key];
      Object.assign(shell.locals, before.locals);
      shell.cwd = before.cwd;
    }
  }
  const code = signal?.kind === 'exit' || signal?.kind === 'return' ? signal.code : run.status;
  signal = undefined;
  return { output: run.out.join('\n').slice(0, MAX_TEXT), ok: code === 0, code };
}

/** ./script.sh va bash script.sh uchun faylni o'qib ishga tushiradi */
export function runFile(shell: Shell, command: string, path: string, args: string[], options: { isolated: boolean; root?: boolean }): Reply {
  const { node } = locate(shell, path);
  if (!node) return { err: `${command}: ${path}: No such file or directory`, ok: false, code: 127 };
  if (node.type === 'dir') return { err: `${command}: ${path}: Is a directory`, ok: false, code: 126 };
  if (!canRead(node, options.root)) return { err: `${command}: ${path}: Permission denied`, ok: false, code: 126 };
  return replyOf(runScript(shell, node.content, args, { name: path, isolated: options.isolated }));
}

const replyOf = (result: ScriptResult): Reply => ({ out: result.output || undefined, ok: result.ok, code: result.code });

/* ---------- funksiyalar ---------- */

export const hasFunction = (shell: Shell, name: string) => !!functions.get(shell)?.has(name);

export function callFunction(shell: Shell, name: string, args: string[]): Reply {
  if (depth >= MAX_DEPTH) return fail(`${name}: maximum function nesting level exceeded`);
  const body = functions.get(shell)!.get(name)!;
  const run: Run = { shell, out: [], status: 0 };
  const parameters = saveParams(shell);
  const before = { ...shell.locals };
  const names = new Set<string>();
  frames.push(names);
  depth++;
  setParams(shell, args);
  try {
    runNodes(run, body);
  } finally {
    depth--;
    frames.pop();
    restoreParams(shell, parameters);
    for (const key of names) {
      if (Object.hasOwn(before, key)) shell.locals[key] = before[key];
      else delete shell.locals[key];
    }
  }
  let code = run.status;
  if (signal?.kind === 'return') {
    code = signal.code;
    signal = undefined;
  }
  return { out: run.out.join('\n') || undefined, ok: code === 0, code };
}

/* ---------- test va boshqa buyruqlar ---------- */

class TestError extends Error {}

function test(shell: Shell, args: string[], root?: boolean, pattern = false): boolean {
  if (args.length >= 3) {
    const or = args.indexOf('-o');
    if (or > 0) return test(shell, args.slice(0, or), root, pattern) || test(shell, args.slice(or + 1), root, pattern);
    const and = args.indexOf('-a');
    if (and > 0) return test(shell, args.slice(0, and), root, pattern) && test(shell, args.slice(and + 1), root, pattern);
  }
  if (!args.length) return false;
  if (args[0] === '!') return !test(shell, args.slice(1), root, pattern);
  if (args.length === 1) return args[0] !== '';
  if (args.length === 2) {
    const [op, value] = args;
    if (op === '-z') return value === '';
    if (op === '-n') return value !== '';
    if (!/^-[efdsrwx]$/.test(op)) throw new TestError(`${op}: unary operator expected`);
    const { node } = locate(shell, value);
    if (!node) return false;
    switch (op) {
      case '-e': return true;
      case '-f': return node.type === 'file';
      case '-d': return node.type === 'dir';
      case '-s': return node.type === 'file' && node.content.length > 0;
      case '-r': return canRead(node, root);
      case '-w': return canWrite(node, root);
      default: return !!(node.mode & 0o100);
    }
  }
  if (args.length === 3) {
    const [left, op, right] = args;
    if (op === '=' || op === '==') return pattern ? wildcard(right).test(left) : left === right;
    if (op === '!=') return pattern ? !wildcard(right).test(left) : left !== right;
    const numeric = ['-eq', '-ne', '-lt', '-le', '-gt', '-ge'].indexOf(op);
    if (numeric < 0) throw new TestError(`${op}: binary operator expected`);
    for (const side of [left, right]) if (!/^[-+]?\d+$/.test(side)) throw new TestError(`${side}: integer expression expected`);
    const [a, b] = [Number(left), Number(right)];
    return [a === b, a !== b, a < b, a <= b, a > b, a >= b][numeric];
  }
  throw new TestError('too many arguments');
}

const bracket = (closing: string): Command => ({
  help: `evaluate a condition: ${closing === ']' ? '[ -f file ]' : '[[ -f file ]]'}`,
  run: ({ shell, args, root }) => {
    if (args[args.length - 1] !== closing) return { err: `${closing === ']' ? '[' : '[['}: missing '${closing}'`, ok: false, code: 2 };
    try {
      const ok = test(shell, args.slice(0, -1), root, closing === ']]');
      return { ok, code: ok ? 0 : 1 };
    } catch (error) {
      if (error instanceof TestError) return { err: `[: ${error.message}`, ok: false, code: 2 };
      throw error;
    }
  },
});

const interpreter = (name: string): Command => ({
  help: `run a script: ${name} file [args] | ${name} -c "commands"`,
  run: ({ shell, args, root, stdin }) => {
    const outer = inputLines;
    inputLines = stdin === undefined ? [] : lines(stdin);
    try {
      if (args[0] === '-c') {
        if (args[1] === undefined) return { err: `${name}: -c: option requires an argument`, ok: false, code: 2 };
        return replyOf(runScript(shell, args[1], args.slice(3), { name: args[2] ?? name, isolated: true }));
      }
      if (!args[0]) return fail(`usage: ${name} script [arguments]`);
      return runFile(shell, name, args[0], args.slice(1), { isolated: true, root });
    } finally {
      inputLines = outer;
    }
  },
});

const sourceFile = (name: string): Command => ({
  help: `run a script in the current shell: ${name} file`,
  run: ({ shell, args, root }) => {
    if (!args[0]) return { err: `${name}: filename argument required`, ok: false, code: 2 };
    return runFile(shell, name, args[0], args.slice(1), { isolated: false, root });
  },
});

const assignment = /^([A-Za-z_]\w*)(?:=([\s\S]*))?$/;

export const scriptTools: Record<string, Command> = {
  bash: interpreter('bash'),
  sh: interpreter('sh'),
  source: sourceFile('source'),
  '.': sourceFile('.'),
  test: {
    help: 'evaluate a condition: test -f file',
    run: (context) => bracket('').run({ ...context, args: [...context.args, ''] }),
  },
  '[': bracket(']'),
  '[[': bracket(']]'),
  read: {
    help: 'read a line into variables: read [-p prompt] NAME...',
    run: ({ shell, args, stdin }) => {
      let prompt = '';
      const names: string[] = [];
      for (let i = 0; i < args.length; i++) {
        if (args[i] === '-p') prompt = args[++i] ?? '';
        else if (!/^-[rs]+$/.test(args[i])) names.push(args[i]);
      }
      if (!names.length) names.push('REPLY');
      const bad = names.find((n) => !/^[A-Za-z_]\w*$/.test(n));
      if (bad) return fail(`read: \`${bad}': not a valid identifier`);
      const assign = (line: string) => {
        const parts = line.trim().split(/\s+/);
        names.forEach((name, i) => setVariable(shell, name, i === names.length - 1 ? parts.slice(i).join(' ') : (parts[i] ?? '')));
      };
      if (depth > 0) {
        const line = inputLines.shift();
        if (line === undefined) {
          names.forEach((name) => setVariable(shell, name, ''));
          return { ok: false, code: 1 };
        }
        assign(line);
        return done();
      }
      if (stdin) {
        assign(lines(stdin)[0] ?? '');
        return done();
      }
      shell.session = {
        prompt: () => prompt,
        input: (line) => {
          shell.session = undefined;
          assign(line);
          return done();
        },
      };
      return done();
    },
  },
  true: { help: 'do nothing, successfully', run: () => ({ ok: true, code: 0 }) },
  false: { help: 'do nothing, unsuccessfully', run: () => ({ ok: false, code: 1 }) },
  exit: {
    help: 'stop the script: exit [code]',
    run: ({ shell, args }) => {
      const code = args[0] === undefined ? Number(shell.locals['?'] ?? 0) : Number(args[0]);
      if (!Number.isInteger(code)) return { err: `exit: ${args[0]}: numeric argument required`, ok: false, code: 2 };
      if (!depth) return fail('exit: this simulated terminal cannot be closed');
      signal = { kind: 'exit', code: code & 255 };
      return { ok: code === 0, code: code & 255 };
    },
  },
  return: {
    help: 'leave a function: return [code]',
    run: ({ shell, args }) => {
      const code = args[0] === undefined ? Number(shell.locals['?'] ?? 0) : Number(args[0]);
      if (!Number.isInteger(code)) return { err: `return: ${args[0]}: numeric argument required`, ok: false, code: 2 };
      if (!depth) return fail("return: can only `return' from a function or sourced script");
      signal = { kind: 'return', code: code & 255 };
      return { ok: code === 0, code: code & 255 };
    },
  },
  break: { help: 'leave a loop', run: () => (depth ? ((signal = { kind: 'break', code: 0 }), done()) : fail('break: only meaningful in a `for\', `while\', or `until\' loop')) },
  continue: { help: 'next loop iteration', run: () => (depth ? ((signal = { kind: 'continue', code: 0 }), done()) : fail('continue: only meaningful in a `for\', `while\', or `until\' loop')) },
  shift: {
    help: 'drop the first script argument',
    run: ({ shell, args }) => {
      const count = Number(args[0] ?? 1);
      const list = paramsOf(shell);
      if (!Number.isInteger(count) || count < 0 || count > list.length) return { ok: false, code: 1 };
      setParams(shell, list.slice(count));
      return done();
    },
  },
  local: {
    help: 'make a variable local to the function: local NAME=value',
    run: ({ shell, args }) => {
      const names = frames[frames.length - 1];
      if (!names) return fail('local: can only be used in a function');
      for (const arg of args) {
        const match = assignment.exec(arg);
        if (!match) return fail(`local: \`${arg}': not a valid identifier`);
        names.add(match[1]);
        const problem = setVariable(shell, match[1], match[2] ?? '');
        if (problem) return fail(`local: ${problem}`);
      }
      return done();
    },
  },
  let: {
    help: 'arithmetic: let i=i+1',
    run: ({ shell, args }) => {
      if (!args.length) return { err: 'let: expression expected', ok: false, code: 1 };
      let last = 0;
      try {
        for (const expression of args) {
          const update = /^([A-Za-z_]\w*)\s*(\+\+|--)$/.exec(expression);
          const assign = /^([A-Za-z_]\w*)\s*(=|\+=|-=|\*=|\/=|%=)\s*([\s\S]+)$/.exec(expression);
          if (update) {
            last = numberOf(shell)(update[1]) + (update[2] === '++' ? 1 : -1);
            const problem = setVariable(shell, update[1], String(last));
            if (problem) return fail(`let: ${problem}`);
          } else if (assign) {
            const [, name, op, rest] = assign;
            const value = calculate(shell, rest);
            last = op === '=' ? value : calculate(shell, `${numberOf(shell)(name)} ${op[0]} (${value})`);
            const problem = setVariable(shell, name, String(last));
            if (problem) return fail(`let: ${problem}`);
          } else last = calculate(shell, expression);
        }
      } catch (error) {
        if (error instanceof ScriptError) return fail(`let: ${error.message}`);
        throw error;
      }
      return { ok: last !== 0, code: last !== 0 ? 0 : 1 };
    },
  },
  expr: {
    help: 'evaluate an expression: expr 5 + 3',
    run: ({ shell, args }) => {
      try {
        const value = calculate(shell, args.join(' '));
        return { out: String(value), ok: value !== 0, code: value !== 0 ? 0 : 1 };
      } catch (error) {
        if (error instanceof ScriptError) return { err: `expr: ${error.message}`, ok: false, code: 2 };
        throw error;
      }
    },
  },
  seq: {
    help: 'print numbers: seq [first] [step] last',
    run: ({ args }) => {
      const numbers = args.map(Number);
      if (!args.length || args.length > 3 || numbers.some((n) => !Number.isFinite(n))) return fail(`seq: invalid argument${args.length ? `: '${args.find((_, i) => !Number.isFinite(numbers[i]))}'` : ''}`);
      const [first, step, last] = numbers.length === 1 ? [1, 1, numbers[0]] : numbers.length === 2 ? [numbers[0], 1, numbers[1]] : numbers;
      if (step === 0) return fail('seq: invalid zero increment');
      const out: number[] = [];
      for (let n = first; step > 0 ? n <= last : n >= last; n += step) {
        if (out.length >= 1000) break;
        out.push(n);
      }
      return done(out.join('\n'));
    },
  },
  sleep: { help: 'wait (simulated: no delay)', run: ({ args }) => (args[0] && !/^\d+(\.\d+)?$/.test(args[0]) ? fail(`sleep: invalid time interval '${args[0]}'`) : done()) },
  basename: { help: 'file name of a path', run: ({ args }) => (args[0] ? done(args[0].replace(/\/+$/, '').split('/').pop() || '/') : fail('basename: missing operand')) },
  dirname: {
    help: 'folder of a path',
    run: ({ args }) => {
      if (!args[0]) return fail('dirname: missing operand');
      const parts = args[0].replace(/\/+$/, '').split('/');
      parts.pop();
      return done(parts.join('/') || (args[0].startsWith('/') ? '/' : '.'));
    },
  },
  printf: {
    help: 'formatted output: printf "%s\\n" text',
    run: ({ args }) => {
      const [format, ...values] = args;
      if (format === undefined) return fail('printf: usage: printf format [arguments]');
      let at = 0;
      const once = () =>
        format.replace(/%([sdi%])|\\([nt\\])/g, (_, spec: string | undefined, escape: string | undefined) => {
          if (escape) return escape === 'n' ? '\n' : escape === 't' ? '\t' : '\\';
          if (spec === '%') return '%';
          const value = values[at++] ?? '';
          return spec === 's' ? value : String(Number.parseInt(value, 10) || 0);
        });
      let text = once();
      while (at < values.length && at > 0) text += once();
      return done(text.replace(/\n$/, ''));
    },
  },
};
