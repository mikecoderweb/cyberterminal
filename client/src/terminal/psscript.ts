import { MAX_TEXT, lines, locate, type Command, type Shell } from './core';
import { type FsNode } from './fs';
import { powershell } from './powershell';
import { fromWindows, toWindows } from './windows';

/**
 * PowerShell skript mexanizmi: o'zgaruvchilar, if/foreach/for/while, funksiyalar va obyektli quvur
 * (Where-Object, ForEach-Object, Select-Object, Sort-Object, Measure-Object, Group-Object).
 * Oddiy cmdlet'lar (Get-Date, Set-Content...) mavjud matnli jadvaldan chaqiriladi.
 */
export class PsError extends Error {}

export class PsObj {
  constructor(public props: Record<string, Value>, public kind?: 'file' | 'proc') {}
  get(name: string): Value {
    const key = Object.keys(this.props).find((k) => k.toLowerCase() === name.toLowerCase());
    return key === undefined ? null : this.props[key];
  }
}
export type Value = string | number | boolean | null | Value[] | PsObj;

// ---------- lexer ----------

type Tok = { t: 'num' | 'str' | 'dstr' | 'var' | 'word' | 'param' | 'op' | 'nl' | 'eof'; v: string; space: boolean; pos: number };

const KEYWORDS = new Set(['if', 'elseif', 'else', 'foreach', 'for', 'while', 'function', 'return', 'break', 'continue', 'in']);
const OPS = new Set(['eq', 'ne', 'gt', 'lt', 'ge', 'le', 'like', 'notlike', 'match', 'notmatch', 'contains', 'notcontains', 'in', 'notin', 'and', 'or', 'not', 'xor', 'replace', 'split', 'join', 'f', 'ceq', 'cne', 'ieq', 'is']);

function lex(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  let space = true;
  const push = (t: Tok['t'], v: string, pos: number) => {
    out.push({ t, v, space, pos });
    space = false;
  };
  while (i < src.length) {
    const c = src[i];
    if (c === ' ' || c === '\t' || c === '\r') { i++; space = true; continue; }
    if (c === '`' && src[i + 1] === '\n') { i += 2; space = true; continue; }
    if (c === '#') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (c === '\n') { push('nl', '\n', i); i++; space = true; continue; }
    const start = i;
    if (c === "'") {
      let s = '';
      i++;
      while (i < src.length && !(src[i] === "'" && src[i + 1] !== "'")) { if (src[i] === "'") i++; s += src[i++]; }
      if (i >= src.length) throw new PsError('The string is missing the terminator: \'.');
      i++;
      push('str', s, start);
    } else if (c === '"') {
      let s = '';
      i++;
      let depth = 0;
      while (i < src.length && !(src[i] === '"' && depth === 0 && src[i + 1] !== '"')) {
        if (src[i] === '"' && src[i + 1] === '"' && depth === 0) { s += '"'; i += 2; continue; }
        if (src[i] === '$' && src[i + 1] === '(') depth++;
        else if (src[i] === ')' && depth) depth--;
        if (src[i] === '`' && depth === 0) { s += src[i] + (src[i + 1] ?? ''); i += 2; continue; }
        s += src[i++];
      }
      if (i >= src.length) throw new PsError('The string is missing the terminator: ".');
      i++;
      push('dstr', s, start);
    } else if (c === '$') {
      const m = /^\$(?:(env:\w+)|\{([^}]*)\}|(_|\w+)|(\())/.exec(src.slice(i));
      if (!m) throw new PsError('Unexpected token \'$\' in expression or statement.');
      if (m[4]) { push('op', '$(', start); i += 2; } else { push('var', m[1] ?? m[2] ?? m[3], start); i += m[0].length; }
    } else if (/\d/.test(c) && /^\d+(\.\d+)?(?![\w\\/-]|\.[^.])/.test(src.slice(i))) {
      const m = /^\d+(\.\d+)?/.exec(src.slice(i))!;
      push('num', m[0], start);
      i += m[0].length;
    } else if (/\w/.test(c) && out[out.length - 1]?.t === 'op' && out[out.length - 1].v === '.' && !space) {
      const m = /^\w+/.exec(src.slice(i))!;
      push('word', m[0], start);
      i += m[0].length;
    } else if (c === '*' && space && /[\w.]/.test(src[i + 1] ?? '') && ['word', 'param'].includes(out[out.length - 1]?.t ?? '')) {
      const m = /^[^\s|;(){},"']+/.exec(src.slice(i))!;
      push('word', m[0], start);
      i += m[0].length;
    } else if (c === '-' && /[A-Za-z]/.test(src[i + 1] ?? '')) {
      const m = /^-([A-Za-z]+):?/.exec(src.slice(i))!;
      push('param', m[1], start);
      i += m[0].length;
    } else if (src.startsWith('..', i)) { push('op', '..', start); i += 2; }
    else if (src.startsWith('::', i)) { push('op', '::', start); i += 2; }
    else if (/^(\+\+|--|\+=|-=|\*=|\/=)/.test(src.slice(i))) { push('op', src.slice(i, i + 2), start); i += 2; }
    else if (c === '@' && (src[i + 1] === '(' || src[i + 1] === '{')) { push('op', `@${src[i + 1]}`, start); i += 2; }
    else if ('(){}[],;|=+-*/%!.?:<>&'.includes(c) && !(c === '.' && !space && false) && !(/[A-Za-z_./\\~*]/.test(c) && false)) {
      // nuqta: oldingi qiymatga yopishgan bo'lsa a'zo, aks holda yo'l boshi
      const previous = out[out.length - 1];
      if (c === '.' && (space || !previous || ['op'].includes(previous.t) && !')]}'.includes(previous.v)) && /[\w.\\/~]/.test(src[i + 1] ?? '')) {
        const m = /^[^\s|;(){},"']+/.exec(src.slice(i))!;
        push('word', m[0], start);
        i += m[0].length;
      } else { push('op', c, start); i++; }
    } else {
      const m = /^[^\s|;(){},"'=\[\]]+/.exec(src.slice(i));
      if (!m) throw new PsError(`Unexpected token '${c}' in expression or statement.`);
      push('word', m[0], start);
      i += m[0].length;
    }
  }
  push('eof', '', src.length);
  return out;
}

// ---------- AST ----------

type Arg = { param?: string; value?: Expr };
type Stage = { kind: 'expr'; e: Expr } | { kind: 'cmd'; name: string; args: Arg[] };
type Pipeline = Stage[];
type Expr =
  | { k: 'lit'; v: Value }
  | { k: 'var'; name: string }
  | { k: 'interp'; src: string }
  | { k: 'arr'; items: Expr[] }
  | { k: 'hash'; pairs: [Expr, Expr][] }
  | { k: 'sub'; pipe: Pipeline | Stmt[] }
  | { k: 'bin'; op: string; a: Expr; b: Expr }
  | { k: 'un'; op: string; a: Expr }
  | { k: 'index'; a: Expr; i: Expr }
  | { k: 'member'; a: Expr; name: string; args?: Expr[] }
  | { k: 'static'; type: string; name: string; args?: Expr[] }
  | { k: 'range'; a: Expr; b: Expr }
  | { k: 'cast'; type: string; a: Expr }
  | { k: 'block'; body: Stmt[] };
type Stmt =
  | { k: 'pipe'; pipe: Pipeline }
  | { k: 'assign'; target: Expr; op: string; value: Pipeline }
  | { k: 'incr'; name: string; by: number }
  | { k: 'if'; branches: [Expr | null, Stmt[]][] }
  | { k: 'foreach'; name: string; list: Pipeline; body: Stmt[] }
  | { k: 'for'; init?: Stmt; cond?: Pipeline; step?: Stmt; body: Stmt[] }
  | { k: 'while'; cond: Pipeline; body: Stmt[] }
  | { k: 'func'; name: string; params: string[]; body: Stmt[] }
  | { k: 'flow'; kind: 'return' | 'break' | 'continue'; value?: Pipeline };

class Parser {
  i = 0;
  constructor(public toks: Tok[]) {}
  get cur() { return this.toks[this.i]; }
  peek(n = 1) { return this.toks[this.i + n]; }
  err(): never {
    const t = this.cur;
    throw new PsError(t.t === 'eof' ? 'Missing closing token or incomplete expression.' : `Unexpected token '${t.v}' in expression or statement.`);
  }
  isOp(v: string) { return this.cur.t === 'op' && this.cur.v === v; }
  eatOp(v: string) { if (this.isOp(v)) { this.i++; return true; } return false; }
  needOp(v: string) { if (!this.eatOp(v)) this.err(); }
  isWord(v: string) { return this.cur.t === 'word' && this.cur.v.toLowerCase() === v; }
  skipNl() { while (this.cur.t === 'nl' || this.isOp(';')) this.i++; }

  program(): Stmt[] {
    const out: Stmt[] = [];
    this.skipNl();
    while (this.cur.t !== 'eof') { out.push(this.statement()); this.skipNl(); }
    return out;
  }
  block(): Stmt[] {
    this.skipNl();
    this.needOp('{');
    const out: Stmt[] = [];
    this.skipNl();
    while (!this.isOp('}')) {
      if (this.cur.t === 'eof') this.err();
      out.push(this.statement());
      this.skipNl();
    }
    this.i++;
    return out;
  }
  statement(): Stmt {
    const t = this.cur;
    if (t.t === 'word') {
      const w = t.v.toLowerCase();
      if (w === 'if') {
        this.i++;
        const branches: [Expr | null, Stmt[]][] = [];
        this.needOp('(');
        const cond = this.expr();
        this.needOp(')');
        branches.push([cond, this.block()]);
        for (;;) {
          const save = this.i;
          this.skipNl();
          if (this.isWord('elseif')) {
            this.i++;
            this.needOp('(');
            const c = this.expr();
            this.needOp(')');
            branches.push([c, this.block()]);
          } else if (this.isWord('else')) {
            this.i++;
            branches.push([null, this.block()]);
            break;
          } else { this.i = save; break; }
        }
        return { k: 'if', branches };
      }
      if (w === 'foreach' && this.peek().t === 'op' && this.peek().v === '(') {
        this.i += 2;
        if (this.cur.t !== 'var') this.err();
        const name = this.cur.v;
        this.i++;
        if (!this.isWord('in')) this.err();
        this.i++;
        const list = this.pipeline();
        this.needOp(')');
        return { k: 'foreach', name, list, body: this.block() };
      }
      if (w === 'for') {
        this.i++;
        this.needOp('(');
        const init = this.isOp(';') ? undefined : this.statement();
        this.needOp(';');
        const cond = this.isOp(';') ? undefined : this.pipeline();
        this.needOp(';');
        const step = this.isOp(')') ? undefined : this.statement();
        this.needOp(')');
        return { k: 'for', init, cond, step, body: this.block() };
      }
      if (w === 'while') {
        this.i++;
        this.needOp('(');
        const cond = this.pipeline();
        this.needOp(')');
        return { k: 'while', cond, body: this.block() };
      }
      if (w === 'function') {
        this.i++;
        const name = this.cur.v;
        this.i++;
        const params: string[] = [];
        if (this.eatOp('(')) {
          while (!this.isOp(')')) { if (this.cur.t === 'var') params.push(this.cur.v); this.i++; }
          this.i++;
        }
        const body = this.block();
        const first = body[0];
        if (first?.k === 'pipe' && first.pipe[0]?.kind === 'cmd' && first.pipe[0].name.toLowerCase() === 'param') {
          for (const a of first.pipe[0].args) if (a.value?.k === 'var') params.push(a.value.name);
          body.shift();
        }
        return { k: 'func', name, params, body };
      }
      if (w === 'return' || w === 'break' || w === 'continue') {
        this.i++;
        const ends = this.cur.t === 'nl' || this.cur.t === 'eof' || this.isOp(';') || this.isOp('}');
        return { k: 'flow', kind: w, value: w === 'return' && !ends ? this.pipeline() : undefined };
      }
    }
    // $x = ..., $x += ..., $x++
    if (t.t === 'var') {
      const next = this.peek();
      if (next.t === 'op' && ['=', '+=', '-=', '*=', '/='].includes(next.v)) {
        this.i += 2;
        this.skipNlInline();
        return { k: 'assign', target: { k: 'var', name: t.v }, op: next.v, value: this.pipeline() };
      }
      if (next.t === 'op' && (next.v === '++' || next.v === '--')) {
        this.i += 2;
        return { k: 'incr', name: t.v, by: next.v === '++' ? 1 : -1 };
      }
    }
    return { k: 'pipe', pipe: this.pipeline() };
  }
  skipNlInline() { while (this.cur.t === 'nl') this.i++; }

  pipeline(): Pipeline {
    const stages: Stage[] = [this.stage(true)];
    while (this.isOp('|')) {
      this.i++;
      this.skipNlInline();
      stages.push(this.stage(false));
    }
    return stages;
  }
  /** Buyruq (cmdlet nomi bilan boshlansa) yoki ifoda */
  stage(first: boolean): Stage {
    const t = this.cur;
    const commandStart = t.t === 'word' || (!first && t.t === 'op' && (t.v === '%' || t.v === '?')) || (t.t === 'op' && t.v === '&');
    if (commandStart && !(t.t === 'word' && KEYWORDS.has(t.v.toLowerCase()) && !['foreach'].includes(t.v.toLowerCase()))) {
      if (t.t === 'op' && t.v === '&') this.i++;
      const nameTok = this.cur;
      this.i++;
      const name = nameTok.t === 'op' ? (nameTok.v === '%' ? 'ForEach-Object' : 'Where-Object') : nameTok.v;
      const args: Arg[] = [];
      while (!['nl', 'eof'].includes(this.cur.t) && !this.isOp('|') && !this.isOp(';') && !this.isOp(')') && !this.isOp('}')) {
        const a = this.cur;
        if (a.t === 'param') { this.i++; args.push({ param: a.v.toLowerCase() }); continue; }
        if (a.t === 'word') { this.i++; args.push({ value: { k: 'lit', v: a.v } }); continue; }
        if (a.t === 'op' && a.v === ',') { this.i++; continue; }
        args.push({ value: this.unary() });
      }
      return { kind: 'cmd', name, args };
    }
    return { kind: 'expr', e: this.expr() };
  }

  // ifodalar (past ustuvorlik -> yuqori)
  expr(): Expr { return this.logical(); }
  logical(): Expr {
    let a = this.comparison();
    for (;;) {
      const t = this.cur;
      if (t.t === 'param' && ['and', 'or', 'xor'].includes(t.v.toLowerCase())) { this.i++; a = { k: 'bin', op: t.v.toLowerCase(), a, b: this.comparison() }; } else return a;
    }
  }
  comparison(): Expr {
    let a = this.arrayExpr();
    for (;;) {
      const t = this.cur;
      if (t.t === 'param' && OPS.has(t.v.toLowerCase()) && !['and', 'or', 'xor', 'not'].includes(t.v.toLowerCase())) { this.i++; a = { k: 'bin', op: t.v.toLowerCase(), a, b: this.arrayExpr() }; } else return a;
    }
  }
  arrayExpr(): Expr {
    const first = this.rangeExpr();
    if (!this.isOp(',')) return first;
    const items = [first];
    while (this.eatOp(',')) items.push(this.rangeExpr());
    return { k: 'arr', items };
  }
  rangeExpr(): Expr {
    const a = this.additive();
    if (this.eatOp('..')) return { k: 'range', a, b: this.additive() };
    return a;
  }
  additive(): Expr {
    let a = this.multiplicative();
    while ((this.isOp('+') || this.isOp('-')) ) { const op = this.cur.v; this.i++; a = { k: 'bin', op, a, b: this.multiplicative() }; }
    return a;
  }
  multiplicative(): Expr {
    let a = this.unary();
    while (this.isOp('*') || this.isOp('/') || this.isOp('%')) { const op = this.cur.v; this.i++; a = { k: 'bin', op, a, b: this.unary() }; }
    return a;
  }
  unary(): Expr {
    if (this.eatOp('!')) return { k: 'un', op: 'not', a: this.unary() };
    if (this.cur.t === 'param' && this.cur.v.toLowerCase() === 'not') { this.i++; return { k: 'un', op: 'not', a: this.unary() }; }
    if (this.isOp('-')) { this.i++; return { k: 'un', op: 'neg', a: this.unary() }; }
    if (this.isOp('+')) { this.i++; return this.unary(); }
    return this.postfix();
  }
  postfix(): Expr {
    let e = this.primary();
    for (;;) {
      if (this.isOp('.') && !this.cur.space) {
        this.i++;
        const name = this.cur.v;
        if (!['word', 'var'].includes(this.cur.t) && this.cur.t !== 'str') this.err();
        this.i++;
        if (this.isOp('(') && !this.cur.space) { this.i++; e = { k: 'member', a: e, name, args: this.callArgs() }; } else e = { k: 'member', a: e, name };
      } else if (this.isOp('[') && !this.cur.space) {
        this.i++;
        const idx = this.expr();
        this.needOp(']');
        e = { k: 'index', a: e, i: idx };
      } else return e;
    }
  }
  callArgs(): Expr[] {
    const args: Expr[] = [];
    while (!this.isOp(')')) {
      args.push(this.rangeExpr());
      if (!this.eatOp(',') && !this.isOp(')')) this.err();
    }
    this.i++;
    return args;
  }
  primary(): Expr {
    const t = this.cur;
    switch (t.t) {
      case 'num': this.i++; return { k: 'lit', v: Number(t.v) };
      case 'str': this.i++; return { k: 'lit', v: t.v };
      case 'dstr': this.i++; return { k: 'interp', src: t.v };
      case 'var': this.i++; return { k: 'var', name: t.v };
      case 'word': this.i++; return { k: 'lit', v: t.v };
      case 'param': this.i++; return { k: 'lit', v: `-${t.v}` };
      case 'op': break;
      default: this.err();
    }
    if (t.v === '(') {
      this.i++;
      this.skipNl();
      const body = this.statements(')');
      return { k: 'sub', pipe: body };
    }
    if (t.v === '$(') { this.i++; return { k: 'sub', pipe: this.statements(')') }; }
    if (t.v === '@(') { this.i++; return { k: 'arr', items: [{ k: 'sub', pipe: this.statements(')') }] }; }
    if (t.v === '@{') {
      this.i++;
      const pairs: [Expr, Expr][] = [];
      this.skipNl();
      while (!this.isOp('}')) {
        const key = this.cur;
        this.i++;
        this.needOp('=');
        pairs.push([{ k: 'lit', v: key.v }, this.expr()]);
        this.skipNl();
      }
      this.i++;
      return { k: 'hash', pairs };
    }
    if (t.v === '{') {
      return { k: 'block', body: this.block() };
    }
    if (t.v === '[') {
      this.i++;
      const type = this.cur.v;
      this.i++;
      this.needOp(']');
      if (this.eatOp('::')) {
        const name = this.cur.v;
        this.i++;
        if (this.isOp('(')) { this.i++; return { k: 'static', type: type.toLowerCase(), name, args: this.callArgs() }; }
        return { k: 'static', type: type.toLowerCase(), name };
      }
      return { k: 'cast', type: type.toLowerCase(), a: this.unary() };
    }
    return this.err();
  }
  statements(close: string): Stmt[] {
    const out: Stmt[] = [];
    this.skipNl();
    while (!this.isOp(close)) {
      if (this.cur.t === 'eof') this.err();
      out.push(this.statement());
      this.skipNl();
    }
    this.i++;
    return out;
  }
}

// ---------- baholash ----------

type Scope = { vars: Map<string, Value>; parent?: Scope };
type Ctx = { shell: Shell; scope: Scope; out: Value[]; steps: { n: number }; depth: number };
type Flow = { kind: 'return' | 'break' | 'continue' };

const MAX_STEPS = 20000;
const MAX_DEPTH = 20;
const states = new WeakMap<Shell, { globals: Scope; funcs: Map<string, { params: string[]; body: Stmt[] }> }>();
const stateOf = (shell: Shell) => {
  let s = states.get(shell);
  if (!s) states.set(shell, (s = { globals: { vars: new Map() }, funcs: new Map() }));
  return s;
};

const lookup = (scope: Scope, name: string): Value => {
  for (let s: Scope | undefined = scope; s; s = s.parent) if (s.vars.has(name.toLowerCase())) return s.vars.get(name.toLowerCase())!;
  return null;
};
const assign = (scope: Scope, name: string, value: Value) => {
  const key = name.toLowerCase();
  for (let s: Scope | undefined = scope; s; s = s.parent) if (s.vars.has(key)) { s.vars.set(key, value); return; }
  scope.vars.set(key, value);
};

const truthy = (v: Value): boolean => (Array.isArray(v) ? v.length > 0 : v instanceof PsObj ? true : typeof v === 'string' ? v !== '' : typeof v === 'number' ? v !== 0 : !!v);
const flat = (v: Value): Value[] => (Array.isArray(v) ? v.flatMap(flat) : v === null ? [] : [v]);
const str = (v: Value): string =>
  v === null ? '' : typeof v === 'boolean' ? (v ? 'True' : 'False') : Array.isArray(v) ? v.map(str).join(' ') : v instanceof PsObj ? `@{${Object.entries(v.props).map(([k, x]) => `${k}=${str(x)}`).join('; ')}}` : String(v);
const num = (v: Value): number => {
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (v === null || v === '') return 0;
  const n = Number(v);
  if (Number.isNaN(n)) throw new PsError(`Cannot convert value "${str(v)}" to type "System.Int32". Error: "The input string '${str(v)}' was not in a correct format."`);
  return n;
};
const cmp = (a: Value, b: Value): number => {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'number' && typeof b === 'string' && b.trim() !== '' && !Number.isNaN(Number(b))) return a - Number(b);
  const [x, y] = [str(a).toLowerCase(), str(b).toLowerCase()];
  return x < y ? -1 : x > y ? 1 : 0;
};
const wild = (pattern: string) => new RegExp(`^${pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.')}$`, 'i');
const regex = (pattern: string, flags = 'i') => {
  if (pattern.length > 200 || /\([^()]*[+*][^()]*\)[+*{]/.test(pattern)) throw new PsError('The regular expression is too complex for the simulator.');
  try {
    return new RegExp(pattern, flags);
  } catch {
    throw new PsError(`Cannot parse the regular expression '${pattern}'.`);
  }
};

function tick(ctx: Ctx) {
  if (++ctx.steps.n > MAX_STEPS) throw new PsError('The script exceeded the simulator step limit.');
}

function interpolate(ctx: Ctx, src: string): string {
  let out = '';
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '`') {
      const n = src[++i];
      out += n === 'n' ? '\n' : n === 't' ? '\t' : n === 'r' ? '' : (n ?? '');
    } else if (c === '$' && src[i + 1] === '(') {
      let depth = 0;
      let j = i + 1;
      for (; j < src.length; j++) { if (src[j] === '(') depth++; else if (src[j] === ')' && --depth === 0) break; }
      const inner = src.slice(i + 2, j);
      out += str(evalStatements(ctx, new Parser(lex(inner)).program(), true));
      i = j;
    } else if (c === '$') {
      const m = /^\$(?:\{([^}]*)\}|(env:\w+)|(_|\w+))/.exec(src.slice(i));
      if (!m) { out += c; continue; }
      out += str(readVar(ctx, m[1] ?? m[2] ?? m[3]));
      i += m[0].length - 1;
    } else out += c;
  }
  return out;
}

function readVar(ctx: Ctx, name: string): Value {
  const lower = name.toLowerCase();
  if (lower === 'true') return true;
  if (lower === 'false') return false;
  if (lower === 'null') return null;
  if (lower.startsWith('env:')) {
    const key = name.slice(4);
    const env: Record<string, string> = { USERNAME: 'agent', COMPUTERNAME: 'CYBER', USERPROFILE: 'C:\\Users\\agent', ...ctx.shell.env };
    const found = Object.keys(env).find((k) => k.toLowerCase() === key.toLowerCase());
    return found ? env[found] : null;
  }
  if (lower === 'pwd') return toWindows(ctx.shell.cwd);
  if (lower === 'home') return 'C:\\Users\\agent';
  return lookup(ctx.scope, name);
}

function member(ctx: Ctx, target: Value, name: string, args?: Value[]): Value {
  const n = name.toLowerCase();
  if (args === undefined) {
    if (Array.isArray(target)) {
      if (n === 'count' || n === 'length') return target.length;
      return target.map((x) => member(ctx, x, name)).filter((x) => x !== null);
    }
    if (target instanceof PsObj) return target.get(name);
    if (typeof target === 'string' && n === 'length') return target.length;
    if (n === 'count') return target === null ? 0 : 1;
    return null;
  }
  const s = typeof target === 'string' ? target : undefined;
  if (s !== undefined) {
    const [a, b] = args;
    switch (n) {
      case 'toupper': return s.toUpperCase();
      case 'tolower': return s.toLowerCase();
      case 'trim': return s.trim();
      case 'trimstart': return s.trimStart();
      case 'trimend': return s.trimEnd();
      case 'contains': return s.includes(str(a));
      case 'startswith': return s.toLowerCase().startsWith(str(a).toLowerCase());
      case 'endswith': return s.toLowerCase().endsWith(str(a).toLowerCase());
      case 'replace': return s.split(str(a)).join(str(b));
      case 'split': return s.split(str(a));
      case 'substring': return s.substr(num(a), b === undefined ? undefined : num(b));
      case 'indexof': return s.indexOf(str(a));
      case 'padleft': return s.padStart(num(a), b === undefined ? ' ' : str(b));
      case 'padright': return s.padEnd(num(a), b === undefined ? ' ' : str(b));
      case 'tostring': return s;
      default: break;
    }
  }
  if (Array.isArray(target)) {
    if (n === 'contains') return target.some((x) => cmp(x, args[0]) === 0);
    if (n === 'indexof') return target.findIndex((x) => cmp(x, args[0]) === 0);
  }
  if (n === 'tostring') return str(target);
  if (typeof target === 'number') {
    if (n === 'tostring') return String(target);
  }
  throw new PsError(`Method invocation failed because [${typeof target === 'string' ? 'System.String' : 'System.Object'}] does not contain a method named '${name}'.`);
}

function binary(ctx: Ctx, op: string, a: Value, b: Value): Value {
  const listOp = Array.isArray(a) && ['eq', 'ne', 'gt', 'lt', 'ge', 'le', 'like', 'notlike', 'match', 'notmatch'].includes(op);
  if (listOp) return (a as Value[]).filter((x) => truthy(binary(ctx, op, x, b)));
  switch (op) {
    case '+':
      if (Array.isArray(a)) return [...a, ...(Array.isArray(b) ? b : [b])];
      if (typeof a === 'string') return a + str(b);
      return num(a) + num(b);
    case '-': return num(a) - num(b);
    case '*':
      if (typeof a === 'string') return a.repeat(Math.max(0, Math.min(num(b), 1000)));
      return num(a) * num(b);
    case '/': { const d = num(b); if (d === 0) throw new PsError('Attempted to divide by zero.'); return num(a) / d; }
    case '%': { const d = num(b); if (d === 0) throw new PsError('Attempted to divide by zero.'); return num(a) % d; }
    case 'eq': case 'ieq': case 'ceq': return cmp(a, b) === 0;
    case 'ne': case 'cne': return cmp(a, b) !== 0;
    case 'gt': return cmp(a, b) > 0;
    case 'lt': return cmp(a, b) < 0;
    case 'ge': return cmp(a, b) >= 0;
    case 'le': return cmp(a, b) <= 0;
    case 'like': return wild(str(b)).test(str(a));
    case 'notlike': return !wild(str(b)).test(str(a));
    case 'match': return regex(str(b)).test(str(a));
    case 'notmatch': return !regex(str(b)).test(str(a));
    case 'contains': return flat(a).some((x) => cmp(x, b) === 0);
    case 'notcontains': return !flat(a).some((x) => cmp(x, b) === 0);
    case 'in': return flat(b).some((x) => cmp(x, a) === 0);
    case 'notin': return !flat(b).some((x) => cmp(x, a) === 0);
    case 'and': return truthy(a) && truthy(b);
    case 'or': return truthy(a) || truthy(b);
    case 'xor': return truthy(a) !== truthy(b);
    case 'replace': {
      const [pattern, rep = ''] = Array.isArray(b) ? b : [b];
      return str(a).replace(regex(str(pattern), 'gi'), str(rep).replace(/\$(\d)/g, '$$$1'));
    }
    case 'split': return str(a).split(regex(str(b), 'i'));
    case 'join': return flat(a).map(str).join(str(b));
    case 'f': return str(b === null ? '' : b) && format(str(a), Array.isArray(b) ? b : [b]);
    default: throw new PsError(`Unsupported operator -${op}`);
  }
}

const format = (template: string, args: Value[]) => template.replace(/\{(\d+)(?::([^}]*))?\}/g, (_, i: string, spec?: string) => {
  const v = args[Number(i)] ?? null;
  if (spec && /^[NnFf]\d*$/.test(spec) && typeof v === 'number') return v.toFixed(Number(spec.slice(1) || 2));
  if (spec && /^0+$/.test(spec)) return String(v).padStart(spec.length, '0');
  return str(v);
});

function evalExpr(ctx: Ctx, e: Expr): Value {
  tick(ctx);
  switch (e.k) {
    case 'lit': return e.v;
    case 'var': return readVar(ctx, e.name);
    case 'interp': return interpolate(ctx, e.src);
    case 'arr': return e.items.flatMap((item) => { const v = evalExpr(ctx, item); return Array.isArray(v) ? v : [v]; });
    case 'hash': return new PsObj(Object.fromEntries(e.pairs.map(([k, v]) => [str(evalExpr(ctx, k)), evalExpr(ctx, v)])));
    case 'sub': {
      const result = Array.isArray(e.pipe) && e.pipe.length && 'k' in e.pipe[0] ? evalStatements(ctx, e.pipe as Stmt[], true) : evalPipeline(ctx, e.pipe as Pipeline);
      return result;
    }
    case 'un': {
      const v = evalExpr(ctx, e.a);
      return e.op === 'not' ? !truthy(v) : -num(v);
    }
    case 'bin': {
      if (e.op === 'and') return truthy(evalExpr(ctx, e.a)) && truthy(evalExpr(ctx, e.b));
      if (e.op === 'or') return truthy(evalExpr(ctx, e.a)) || truthy(evalExpr(ctx, e.b));
      return binary(ctx, e.op, evalExpr(ctx, e.a), evalExpr(ctx, e.b));
    }
    case 'range': {
      const [a, b] = [num(evalExpr(ctx, e.a)), num(evalExpr(ctx, e.b))];
      if (Math.abs(b - a) > 10000) throw new PsError('The range is too large for the simulator.');
      return a <= b ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : Array.from({ length: a - b + 1 }, (_, i) => a - i);
    }
    case 'index': {
      const target = evalExpr(ctx, e.a);
      const idx = evalExpr(ctx, e.i);
      if (target instanceof PsObj) return target.get(str(idx));
      const list = Array.isArray(target) ? target : typeof target === 'string' ? [...target] : [];
      const k = num(idx);
      return list[k < 0 ? list.length + k : k] ?? null;
    }
    case 'member': return member(ctx, evalExpr(ctx, e.a), e.name, e.args?.map((a) => evalExpr(ctx, a)));
    case 'static': {
      const args = (e.args ?? []).map((a) => num(evalExpr(ctx, a)));
      if (e.type === 'math') {
        const f: Record<string, (...x: number[]) => number> = { round: (x, d = 0) => Number(x.toFixed(d)), floor: Math.floor, ceiling: Math.ceil, sqrt: Math.sqrt, abs: Math.abs, pow: Math.pow, max: Math.max, min: Math.min };
        const fn = f[e.name.toLowerCase()];
        if (fn) return fn(...args);
        if (e.name.toLowerCase() === 'pi') return Math.PI;
      }
      throw new PsError(`Unable to find type or method [${e.type}]::${e.name}.`);
    }
    case 'cast': {
      const v = evalExpr(ctx, e.a);
      if (['int', 'int32', 'long'].includes(e.type)) return Math.trunc(num(v));
      if (['double', 'float', 'decimal'].includes(e.type)) return num(v);
      if (e.type === 'string') return str(v);
      if (e.type === 'bool') return truthy(v);
      if (e.type === 'array') return Array.isArray(v) ? v : [v];
      if (e.type === 'pscustomobject' || e.type === 'ordered') return v;
      throw new PsError(`Cannot convert the value to type "${e.type}".`);
    }
    case 'block': throw new PsError('A script block is not valid here.');
  }
}

// ---------- quvur ----------

const items = (v: Value): Value[] => (Array.isArray(v) ? v : v === null ? [] : [v]);

function fileObject(name: string, node: FsNode, full: string): PsObj {
  const dot = name.lastIndexOf('.');
  return new PsObj({
    Mode: node.type === 'dir' ? 'd----' : '-a---',
    Length: node.type === 'file' ? node.content.length : null,
    Name: name,
    Extension: node.type === 'file' && dot > 0 ? name.slice(dot) : '',
    FullName: toWindows(full),
    PSIsContainer: node.type === 'dir',
  }, 'file');
}

function nativeGetChildItem(ctx: Ctx, args: Arg[]): Value {
  let path = '.';
  let recurse = false;
  let force = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.param === 'recurse') recurse = true;
    else if (a.param === 'force') force = true;
    else if (a.param === 'path') { const v = args[++i]?.value; if (v) path = str(evalExpr(ctx, v)); }
    else if (a.param === 'name' || a.param === 'file' || a.param === 'directory') continue;
    else if (a.value) path = str(evalExpr(ctx, a.value));
  }
  let pattern: RegExp | undefined;
  const slash = Math.max(path.lastIndexOf('\\'), path.lastIndexOf('/'));
  if (/[*?]/.test(path.slice(slash + 1))) {
    pattern = wild(path.slice(slash + 1));
    path = slash >= 0 ? path.slice(0, slash) || '.' : '.';
  }
  const { full, node } = locate(ctx.shell, fromWindows(path));
  if (!node) throw new PsError(`Get-ChildItem : Cannot find path '${path}' because it does not exist.`);
  const out: Value[] = [];
  const walk = (n: FsNode, at: string) => {
    if (n.type !== 'dir') return;
    for (const [name, child] of [...n.children].sort(([x], [y]) => x.localeCompare(y))) {
      if (child.hidden && !force) continue;
      if (pattern && !pattern.test(name)) continue;
      out.push(fileObject(name, child, `${at}/${name}`.replace(/\/+/g, '/')));
      if (recurse) walk(child, `${at}/${name}`);
    }
  };
  if (node.type === 'dir') walk(node, full);
  else out.push(fileObject(full.split('/').pop()!, node, full));
  return out;
}

function nativeContent(ctx: Ctx, args: Arg[]): Value {
  const target = args.find((a) => a.value && !a.param)?.value;
  const named = args.findIndex((a) => a.param === 'path');
  const expr = named >= 0 ? args[named + 1]?.value : target;
  if (!expr) throw new PsError("Get-Content : Missing an argument for parameter 'Path'.");
  const path = str(evalExpr(ctx, expr));
  const { node } = locate(ctx.shell, fromWindows(path));
  if (!node) throw new PsError(`Get-Content : Cannot find path '${path}' because it does not exist.`);
  if (node.type !== 'file') throw new PsError(`Get-Content : '${path}' is a directory.`);
  return lines(node.content);
}

function runBlock(ctx: Ctx, block: Expr | undefined, it: Value): Value[] {
  if (block?.k !== 'block') throw new PsError('A script block is required.');
  const scope: Scope = { vars: new Map([['_', it]]), parent: ctx.scope };
  const inner: Ctx = { ...ctx, scope, out: [] };
  execBody(inner, block.body);
  return inner.out;
}
const blockOf = (args: Arg[]) => args.find((a) => a.value?.k === 'block')?.value;
const valueArgs = (ctx: Ctx, args: Arg[]) => args.filter((a) => a.value && a.value.k !== 'block' && !a.param).map((a) => evalExpr(ctx, a.value!));
const paramValue = (ctx: Ctx, args: Arg[], name: string): Value | undefined => {
  const at = args.findIndex((a) => a.param === name);
  return at >= 0 && args[at + 1]?.value ? evalExpr(ctx, args[at + 1].value!) : undefined;
};

const sortKey = (v: Value, prop?: string) => (prop && v instanceof PsObj ? v.get(prop) : v);

function selectObject(ctx: Ctx, input: Value[], args: Arg[]): Value[] {
  const first = paramValue(ctx, args, 'first');
  const last = paramValue(ctx, args, 'last');
  const skip = paramValue(ctx, args, 'skip');
  const expand = paramValue(ctx, args, 'expandproperty');
  let list = input;
  if (args.some((a) => a.param === 'unique')) list = list.filter((v, i) => list.findIndex((w) => cmp(w, v) === 0) === i);
  if (skip !== undefined) list = list.slice(num(skip));
  if (first !== undefined) list = list.slice(0, num(first));
  if (last !== undefined) list = list.slice(-num(last));
  if (expand !== undefined) return list.map((v) => (v instanceof PsObj ? v.get(str(expand)) : v));
  const names = args.filter((a, i) => a.value && !a.param && !['first', 'last', 'skip', 'expandproperty'].includes(args[i - 1]?.param ?? '')).flatMap((a) => flat(evalExpr(ctx, a.value!))).map(str);
  if (!names.length) return list;
  return list.map((v) => (v instanceof PsObj ? new PsObj(Object.fromEntries(names.map((n) => [v.get(n) === null && !Object.keys(v.props).some((k) => k.toLowerCase() === n.toLowerCase()) ? n : (Object.keys(v.props).find((k) => k.toLowerCase() === n.toLowerCase()) ?? n), v.get(n)]))) : v));
}

function measure(ctx: Ctx, input: Value[], args: Arg[]): Value[] {
  const prop = paramValue(ctx, args, 'property');
  const values = input.map((v) => sortKey(v, prop === undefined ? undefined : str(prop)));
  const nums = values.filter((v) => typeof v === 'number') as number[];
  const props: Record<string, Value> = { Count: input.length };
  if (args.some((a) => a.param === 'sum')) props.Sum = nums.reduce((s, n) => s + n, 0);
  if (args.some((a) => a.param === 'average')) props.Average = nums.length ? nums.reduce((s, n) => s + n, 0) / nums.length : null;
  if (args.some((a) => a.param === 'maximum')) props.Maximum = nums.length ? Math.max(...nums) : null;
  if (args.some((a) => a.param === 'minimum')) props.Minimum = nums.length ? Math.min(...nums) : null;
  return [new PsObj(props)];
}

function groupObject(ctx: Ctx, input: Value[], args: Arg[]): Value[] {
  const prop = valueArgs(ctx, args)[0];
  const groups = new Map<string, Value[]>();
  for (const v of input) {
    const key = str(sortKey(v, prop === undefined ? undefined : str(prop)));
    groups.set(key, [...(groups.get(key) ?? []), v]);
  }
  return [...groups].map(([name, group]) => new PsObj({ Count: group.length, Name: name, Group: group }));
}

function stageRun(ctx: Ctx, stage: Stage, input: Value[] | undefined): Value[] {
  tick(ctx);
  if (stage.kind === 'expr') {
    const value = evalExpr(ctx, stage.e);
    return items(value);
  }
  const name = stage.name.toLowerCase();
  const args = stage.args;
  const list = input ?? [];
  switch (name) {
    case 'foreach-object': case '%': case 'foreach': case 'foreach-object:': {
      const block = blockOf(args);
      const member = args.find((a) => a.param === 'membername')?.value;
      if (!block && member) return list.map((v) => member_(ctx, v, str(evalExpr(ctx, member))));
      return list.flatMap((v) => runBlock(ctx, block, v));
    }
    case 'where-object': case 'where': case '?': {
      const block = blockOf(args);
      if (block) return list.filter((v) => { const r = runBlock(ctx, block, v); return r.length ? truthy(r[r.length - 1]) : false; });
      // Where-Object Prop -gt value
      const [prop, , val] = [args[0]?.value && str(evalExpr(ctx, args[0].value)), args[1]?.param, args[2]?.value && evalExpr(ctx, args[2].value)];
      const op = args[1]?.param ?? 'eq';
      return list.filter((v) => truthy(binary(ctx, op, sortKey(v, prop ?? undefined), val ?? null)));
    }
    case 'select-object': case 'select': return selectObject(ctx, list, args);
    case 'sort-object': case 'sort': {
      const prop = valueArgs(ctx, args)[0];
      const desc = args.some((a) => a.param === 'descending');
      let out = [...list].sort((a, b) => cmp(sortKey(a, prop === undefined ? undefined : str(prop)), sortKey(b, prop === undefined ? undefined : str(prop))) * (desc ? -1 : 1));
      if (args.some((a) => a.param === 'unique')) out = out.filter((v, i) => out.findIndex((w) => cmp(w, v) === 0) === i);
      return out;
    }
    case 'measure-object': case 'measure': return measure(ctx, list, args);
    case 'group-object': case 'group': return groupObject(ctx, list, args);
    case 'write-host': case 'write-output': case 'echo': case 'write': return [valueArgs(ctx, args).map(str).join(' ') || (input ? list.map(str).join('\n') : '')];
    case 'out-null': return [];
    case 'out-string': return [list.map(str).join('\n')];
    case 'format-table': case 'ft': case 'format-list': case 'fl': return list;
    case 'get-childitem': case 'ls': case 'dir': case 'gci': return items(nativeGetChildItem(ctx, args));
    case 'get-content': case 'cat': case 'gc': case 'type': return items(nativeContent(ctx, args));
    case 'get-process': case 'ps': case 'gps': {
      const wanted = valueArgs(ctx, args)[0];
      return ctx.shell.processes.filter((p) => wanted === undefined || wild(str(wanted)).test(p.name)).map((p) => new PsObj({ Id: p.pid, Name: p.name, CPU: p.cpu }, 'proc'));
    }
    case 'param': return [];
    default: break;
  }
  const fn = stateOf(ctx.shell).funcs.get(name);
  if (fn) return callFunction(ctx, fn, args);
  const cmd: Command | undefined = Object.hasOwn(powershell, name) ? powershell[name] : undefined;
  if (!cmd) throw new PsError(`The term '${stage.name}' is not recognized as a name of a cmdlet, function, script file, or executable program.\nCheck the spelling of the name, or if a path was included, verify that the path is correct and try again.`);
  // Oddiy cmdlet: matnli mexanizm
  const textArgs: string[] = [];
  for (const a of args) {
    if (a.param) textArgs.push(`-${a.param}`);
    else if (a.value) textArgs.push(...flat(evalExpr(ctx, a.value)).map(str));
  }
  const reply = cmd.run({ shell: ctx.shell, args: textArgs, stdin: input ? list.map(str).join('\n') : undefined, tty: false });
  if (reply.err) throw new PsError(reply.err);
  return reply.out ? lines(reply.out) : [];
}

const member_ = (ctx: Ctx, v: Value, name: string) => member(ctx, v, name);

function callFunction(ctx: Ctx, fn: { params: string[]; body: Stmt[] }, args: Arg[]): Value[] {
  if (ctx.depth >= MAX_DEPTH) throw new PsError('The script exceeded the maximum function call depth.');
  const scope: Scope = { vars: new Map(), parent: ctx.scope };
  const positional = args.filter((a) => a.value).map((a) => evalExpr(ctx, a.value!));
  fn.params.forEach((p, i) => scope.vars.set(p.toLowerCase(), positional[i] ?? null));
  scope.vars.set('args', positional);
  const inner: Ctx = { ...ctx, scope, out: [], depth: ctx.depth + 1 };
  const flow = execBody(inner, fn.body);
  void flow;
  return inner.out;
}

function evalPipeline(ctx: Ctx, pipe: Pipeline): Value {
  let data: Value[] | undefined;
  pipe.forEach((stage) => {
    data = stageRun(ctx, stage, data);
  });
  const result = data ?? [];
  return result.length === 1 ? result[0] : result;
}

// ---------- operatorlar ----------

function execBody(ctx: Ctx, body: Stmt[]): Flow | undefined {
  for (const stmt of body) {
    const flow = exec(ctx, stmt);
    if (flow) return flow;
  }
  return undefined;
}

function exec(ctx: Ctx, s: Stmt): Flow | undefined {
  tick(ctx);
  switch (s.k) {
    case 'pipe': {
      let data: Value[] | undefined;
      s.pipe.forEach((stage) => { data = stageRun(ctx, stage, data); });
      ctx.out.push(...(data ?? []));
      return undefined;
    }
    case 'assign': {
      const value = evalPipeline(ctx, s.value);
      const name = (s.target as { name: string }).name;
      if (s.op === '=') assign(ctx.scope, name, value);
      else assign(ctx.scope, name, binary(ctx, s.op[0], lookup(ctx.scope, name), value));
      return undefined;
    }
    case 'incr': assign(ctx.scope, s.name, num(lookup(ctx.scope, s.name)) + s.by); return undefined;
    case 'if':
      for (const [cond, body] of s.branches) {
        if (cond === null || truthy(evalExpr(ctx, cond))) return execBody(ctx, body);
      }
      return undefined;
    case 'foreach': {
      for (const v of items(evalPipeline(ctx, s.list))) {
        assign(ctx.scope, s.name, v);
        const flow = execBody(ctx, s.body);
        if (flow?.kind === 'break') break;
        if (flow?.kind === 'return') return flow;
      }
      return undefined;
    }
    case 'for': {
      if (s.init) exec(ctx, s.init);
      while (!s.cond || truthy(evalPipeline(ctx, s.cond))) {
        const flow = execBody(ctx, s.body);
        if (flow?.kind === 'break') break;
        if (flow?.kind === 'return') return flow;
        if (s.step) exec(ctx, s.step);
        tick(ctx);
      }
      return undefined;
    }
    case 'while': {
      while (truthy(evalPipeline(ctx, s.cond))) {
        const flow = execBody(ctx, s.body);
        if (flow?.kind === 'break') break;
        if (flow?.kind === 'return') return flow;
        tick(ctx);
      }
      return undefined;
    }
    case 'func': stateOf(ctx.shell).funcs.set(s.name.toLowerCase(), { params: s.params, body: s.body }); return undefined;
    case 'flow': {
      if (s.kind === 'return' && s.value) ctx.out.push(...items(evalPipeline(ctx, s.value)));
      return { kind: s.kind };
    }
  }
}

function evalStatements(ctx: Ctx, body: Stmt[], collect: boolean): Value {
  const inner: Ctx = collect ? { ...ctx, out: [] } : ctx;
  execBody(inner, body);
  return inner.out.length === 1 ? inner.out[0] : inner.out;
}

// ---------- chiqarish ----------

const cell = (v: Value): string => (v === null ? '' : typeof v === 'number' && !Number.isInteger(v) ? String(Math.round(v * 1e6) / 1e6) : str(v));

export function formatValues(values: Value[]): string {
  const rows: string[] = [];
  let group: PsObj[] = [];
  const flush = () => {
    if (!group.length) return;
    const kind = group[0].kind;
    const columns = kind === 'file' ? ['Mode', 'Length', 'Name'] : kind === 'proc' ? ['Id', 'Name', 'CPU'] : Object.keys(group[0].props);
    const table = group.map((o) => columns.map((c) => cell(o.get(c))));
    const widths = columns.map((c, i) => Math.max(c.length, ...table.map((r) => r[i].length)));
    const right = (i: number) => group.every((o) => typeof o.get(columns[i]) === 'number' || o.get(columns[i]) === null) && kind !== undefined || group.every((o) => typeof o.get(columns[i]) === 'number');
    const line = (cells: string[]) => cells.map((c, i) => (i === cells.length - 1 ? c : right(i) ? c.padStart(widths[i]) : c.padEnd(widths[i]))).join('  ').trimEnd();
    rows.push('', line(columns), line(widths.map((w) => '-'.repeat(w))), ...table.map(line), '');
    group = [];
  };
  for (const v of values.flatMap(flat)) {
    if (v instanceof PsObj) group.push(v);
    else { flush(); rows.push(str(v)); }
  }
  flush();
  return rows.join('\n').replace(/^\n+/, '').replace(/\n{3,}/g, '\n\n').replace(/\n+$/, '');
}

// ---------- tashqi interfeys ----------

/** Qator oddiy cmdlet emas, skript konstruksiyasi bo'lsa true */
export function psNeedsScript(line: string, shell?: Shell): boolean {
  const text = line.trim();
  if (/^submit\s/i.test(text)) return false;
  if (shell && stateOf(shell).funcs.has(text.split(/\s+/)[0].toLowerCase())) return true;
  return (
    /^\$/.test(text) || /^(foreach|if|while|for|function|return|\d|['"]|-not\b|@\(|@\{|\[|\()/i.test(text) ||
    /\|\s*(where-object|foreach-object|where|foreach|group-object|measure-object|%|\?)\b|\|\s*[%?]\s/i.test(text) ||
    /\|\s*(select-object|select|sort-object|sort)\s+[A-Za-z]/i.test(text) || /[{}]/.test(text) || /\$\(/.test(text) || /^\w[\w-]*\s.*\s-(eq|ne|gt|lt|ge|le|like|match)\s/i.test(text)
  );
}

/** Qavslar, qo'shtirnoq yoki { } yopilmagan bo'lsa true: foydalanuvchi qator davom ettiradi */
export function psUnfinished(text: string): boolean {
  try {
    const toks = lex(text);
    let depth = 0;
    for (const t of toks) if (t.t === 'op' && ['(', '{', '[', '$(', '@(', '@{'].includes(t.v)) depth++; else if (t.t === 'op' && [')', '}', ']'].includes(t.v)) depth--;
    return depth > 0 || /\|\s*$/.test(text.trim());
  } catch (error) {
    return error instanceof PsError && /missing the terminator/.test(error.message);
  }
}

export function psRun(shell: Shell, text: string): { output: string; ok: boolean } {
  const state = stateOf(shell);
  const ctx: Ctx = { shell, scope: state.globals, out: [], steps: { n: 0 }, depth: 0 };
  try {
    const program = new Parser(lex(text)).program();
    execBody(ctx, program);
    const output = formatValues(ctx.out);
    return { output: output.length > MAX_TEXT ? output.slice(0, MAX_TEXT) : output, ok: true };
  } catch (error) {
    if (error instanceof PsError) {
      const partial = formatValues(ctx.out);
      return { output: [partial, error.message].filter(Boolean).join('\n'), ok: false };
    }
    throw error;
  }
}
