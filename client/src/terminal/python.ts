import { done, fail, locate, writeFile, type Command, type Shell } from './core';
import { md5, sha256 } from './sec';

/**
 * Kichik Python interpretatori (o'quv simulyatsiyasi): print, o'zgaruvchilar, if/for/while, def, list/dict,
 * f-string, open(), hashlib va base64. Butun Python emas: faqat xavfsizlik skriptlari uchun kerakli qismi.
 */
class PyError extends Error {
  constructor(public kind: string, message: string, public line = 0) {
    super(message);
  }
}
class Flt { constructor(public v: number) {} }
class Bytes { constructor(public s: string) {} }
class Tuple { constructor(public a: unknown[]) {} }
class Dict { m = new Map<string | number, unknown>(); }
class Hash { constructor(public hex: string) {} }
class Fn { constructor(public name: string, public params: { name: string; dflt?: Node }[], public body: Node[], public env: Scope) {} }
class Native { constructor(public name: string, public fn: (args: unknown[], kw: Record<string, unknown>) => unknown) {} }
class FileObj { constructor(public path: string, public text: string, public write: boolean, public buf = '') {} }
class Module { constructor(public name: string, public attrs: Record<string, unknown>) {} }
class Method { constructor(public self: unknown, public name: string) {} }

type Node = { t: string; line: number; [k: string]: any };

// ---------- tokenlar ----------
type Tok = { k: 'num' | 'str' | 'name' | 'op' | 'nl' | 'indent' | 'dedent' | 'end'; v: string; line: number; f?: boolean; b?: boolean };
const OPS = ['**=', '//=', '==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '%=', '//', '**', '->', '+', '-', '*', '/', '%', '<', '>', '=', '(', ')', '[', ']', '{', '}', ',', ':', '.', ';'];

function tokenize(src: string): Tok[] {
  const toks: Tok[] = [];
  const stack = [0];
  let depth = 0;
  const rows = src.replace(/\r/g, '').split('\n');
  for (let n = 0; n < rows.length; n++) {
    let row = rows[n];
    const line = n + 1;
    if (!depth) {
      const m = /^(\s*)/.exec(row)!;
      if (/^\s*(#.*)?$/.test(row)) continue;
      const indent = m[1].replace(/\t/g, '    ').length;
      if (indent > stack.at(-1)!) {
        stack.push(indent);
        toks.push({ k: 'indent', v: '', line });
      } else {
        while (indent < stack.at(-1)!) {
          stack.pop();
          toks.push({ k: 'dedent', v: '', line });
        }
        if (indent !== stack.at(-1)) throw new PyError('IndentationError', 'unindent does not match any outer indentation level', line);
      }
      row = row.slice(m[1].length);
    }
    let i = 0;
    while (i < row.length) {
      const c = row[i];
      if (c === ' ' || c === '\t') { i++; continue; }
      if (c === '#') break;
      let m: RegExpExecArray | null;
      if ((m = /^(?:[rRbBfF]{0,2})("""|'''|"|')/.exec(row.slice(i)))) {
        const prefix = m[0].slice(0, m[0].length - m[1].length).toLowerCase();
        const q = m[1];
        let j = i + m[0].length;
        let text = '';
        for (;;) {
          if (j >= row.length) throw new PyError('SyntaxError', 'unterminated string literal', line);
          if (row.startsWith(q, j)) { j += q.length; break; }
          if (row[j] === '\\' && !prefix.includes('r')) {
            const e = row[j + 1];
            text += ({ n: '\n', t: '\t', '\\': '\\', "'": "'", '"': '"', r: '\r', '0': '\0' } as Record<string, string>)[e] ?? '\\' + e;
            j += 2;
          } else text += row[j++];
        }
        toks.push({ k: 'str', v: text, line, f: prefix.includes('f'), b: prefix.includes('b') });
        i = j;
      } else if ((m = /^(\d+\.\d*|\.\d+|\d+)(e[+-]?\d+)?/i.exec(row.slice(i)))) {
        toks.push({ k: 'num', v: m[0], line });
        i += m[0].length;
      } else if ((m = /^[A-Za-z_]\w*/.exec(row.slice(i)))) {
        toks.push({ k: 'name', v: m[0], line });
        i += m[0].length;
      } else {
        const op = OPS.find((o) => row.startsWith(o, i));
        if (!op) throw new PyError('SyntaxError', `invalid character '${c}'`, line);
        if ('([{'.includes(op)) depth++;
        if (')]}'.includes(op)) depth = Math.max(0, depth - 1);
        toks.push({ k: 'op', v: op, line });
        i += op.length;
      }
    }
    if (!depth) toks.push({ k: 'nl', v: '', line });
  }
  const last = rows.length;
  while (stack.length > 1) { stack.pop(); toks.push({ k: 'dedent', v: '', line: last }); }
  toks.push({ k: 'end', v: '', line: last });
  return toks;
}

// ---------- parser ----------
const KEYWORDS = new Set(['if', 'elif', 'else', 'for', 'while', 'def', 'return', 'import', 'from', 'in', 'not', 'and', 'or', 'is', 'None', 'True', 'False', 'pass', 'break', 'continue', 'try', 'except', 'with', 'as', 'raise']);

function parse(toks: Tok[]): Node[] {
  let p = 0;
  const peek = () => toks[p];
  const at = (v: string) => (toks[p].k === 'op' || toks[p].k === 'name') && toks[p].v === v;
  const eat = (v: string) => {
    if (!at(v)) throw new PyError('SyntaxError', `invalid syntax (expected '${v}')`, toks[p].line);
    return toks[p++];
  };
  const accept = (v: string) => (at(v) ? (p++, true) : false);
  const bad = (): never => { throw new PyError('SyntaxError', 'invalid syntax', toks[p].line); };

  function block(): Node[] {
    eat(':');
    if (peek().k !== 'nl') return [statement()];
    p++;
    if (peek().k !== 'indent') throw new PyError('IndentationError', 'expected an indented block', peek().line);
    p++;
    const body: Node[] = [];
    while (peek().k !== 'dedent' && peek().k !== 'end') body.push(statement());
    if (peek().k === 'dedent') p++;
    return body;
  }

  function statement(): Node {
    const tk = peek();
    const line = tk.line;
    if (tk.k === 'name') {
      switch (tk.v) {
        case 'if': {
          p++;
          const branches: { cond: Node; body: Node[] }[] = [{ cond: expr(), body: block() }];
          let other: Node[] | undefined;
          for (;;) {
            if (at('elif')) { p++; branches.push({ cond: expr(), body: block() }); }
            else if (at('else')) { p++; other = block(); break; }
            else break;
          }
          return { t: 'if', line, branches, other };
        }
        case 'while': { p++; const cond = expr(); return { t: 'while', line, cond, body: block() }; }
        case 'for': {
          p++;
          const target = targetList();
          eat('in');
          const iter = exprList();
          return { t: 'for', line, target, iter, body: block() };
        }
        case 'def': {
          p++;
          const name = toks[p++].v;
          eat('(');
          const params: { name: string; dflt?: Node }[] = [];
          while (!at(')')) {
            const pn = toks[p++].v;
            params.push({ name: pn, dflt: accept('=') ? expr() : undefined });
            if (!accept(',')) break;
          }
          eat(')');
          return { t: 'def', line, name, params, body: block() };
        }
        case 'try': {
          p++;
          const body = block();
          const handlers: { kind?: string; as?: string; body: Node[] }[] = [];
          while (at('except')) {
            p++;
            let kind: string | undefined, as: string | undefined;
            if (!at(':')) { kind = toks[p++].v; if (accept('as')) as = toks[p++].v; }
            handlers.push({ kind, as, body: block() });
          }
          return { t: 'try', line, body, handlers };
        }
        case 'with': {
          p++;
          const ctx = expr();
          eat('as');
          const name = toks[p++].v;
          return { t: 'with', line, ctx, name, body: block() };
        }
        case 'return': { p++; const value = peek().k === 'nl' ? undefined : exprList(); end(); return { t: 'return', line, value }; }
        case 'pass': p++; end(); return { t: 'pass', line };
        case 'break': p++; end(); return { t: 'break', line };
        case 'continue': p++; end(); return { t: 'continue', line };
        case 'import': {
          p++;
          const name = toks[p++].v;
          const as = accept('as') ? toks[p++].v : name;
          end();
          return { t: 'import', line, name, as };
        }
        case 'from': {
          p++;
          const mod = toks[p++].v;
          eat('import');
          const names: string[] = [];
          do names.push(toks[p++].v); while (accept(','));
          end();
          return { t: 'from', line, mod, names };
        }
      }
    }
    // ifoda yoki tayinlash
    const first = exprList();
    if (peek().k === 'op' && ['=', '+=', '-=', '*=', '/=', '%=', '//=', '**='].includes(peek().v)) {
      const op = toks[p++].v;
      const value = exprList();
      end();
      if (op === '=') {
        let node: Node = { t: 'assign', line, target: first, value };
        while (at('=')) { p++; node = { t: 'assign', line, target: node.value, value: exprList() }; }
        return node;
      }
      return { t: 'aug', line, op: op.slice(0, -1), target: first, value };
    }
    end();
    return { t: 'expr', line, value: first };
  }
  function end() {
    if (accept(';')) return;
    if (peek().k === 'nl') p++;
    else if (peek().k !== 'end' && peek().k !== 'dedent') bad();
  }
  function targetList(): Node {
    const items = [primary()];
    while (accept(',')) items.push(primary());
    return items.length === 1 ? items[0] : { t: 'tuple', line: toks[p].line, items };
  }
  function exprList(): Node {
    const line = toks[p].line;
    const items = [expr()];
    let tuple = false;
    while (at(',')) {
      p++;
      tuple = true;
      if (peek().k === 'nl' || at('=') || at(')')) break;
      items.push(expr());
    }
    return tuple ? { t: 'tuple', line, items } : items[0];
  }

  function expr(): Node {
    const line = toks[p].line;
    const value = orTest();
    if (at('if')) {
      p++;
      const cond = orTest();
      eat('else');
      return { t: 'ternary', line, cond, a: value, b: expr() };
    }
    return value;
  }
  function orTest(): Node {
    let l = andTest();
    while (at('or')) { const line = toks[p++].line; l = { t: 'or', line, a: l, b: andTest() }; }
    return l;
  }
  function andTest(): Node {
    let l = notTest();
    while (at('and')) { const line = toks[p++].line; l = { t: 'and', line, a: l, b: notTest() }; }
    return l;
  }
  function notTest(): Node {
    if (at('not')) { const line = toks[p++].line; return { t: 'not', line, a: notTest() }; }
    return comparison();
  }
  function comparison(): Node {
    let l = arith();
    for (;;) {
      const line = toks[p].line;
      let op: string | undefined;
      if (peek().k === 'op' && ['==', '!=', '<', '>', '<=', '>='].includes(peek().v)) op = toks[p++].v;
      else if (at('in')) { p++; op = 'in'; }
      else if (at('not') && toks[p + 1].v === 'in') { p += 2; op = 'not in'; }
      else if (at('is')) { p++; op = accept('not') ? 'is not' : 'is'; }
      if (!op) return l;
      l = { t: 'cmp', line, op, a: l, b: arith() };
    }
  }
  function arith(): Node {
    let l = term();
    while (peek().k === 'op' && (peek().v === '+' || peek().v === '-')) { const tk = toks[p++]; l = { t: 'bin', line: tk.line, op: tk.v, a: l, b: term() }; }
    return l;
  }
  function term(): Node {
    let l = unary();
    while (peek().k === 'op' && ['*', '/', '//', '%'].includes(peek().v)) { const tk = toks[p++]; l = { t: 'bin', line: tk.line, op: tk.v, a: l, b: unary() }; }
    return l;
  }
  function unary(): Node {
    if (peek().k === 'op' && (peek().v === '-' || peek().v === '+')) { const tk = toks[p++]; return { t: 'neg', line: tk.line, plus: tk.v === '+', a: unary() }; }
    return power();
  }
  function power(): Node {
    const l = primary();
    if (at('**')) { const tk = toks[p++]; return { t: 'bin', line: tk.line, op: '**', a: l, b: unary() }; }
    return l;
  }
  function primary(): Node {
    let node = atom();
    for (;;) {
      const line = toks[p].line;
      if (at('(')) {
        p++;
        const args: Node[] = [];
        const kw: [string, Node][] = [];
        while (!at(')')) {
          if (peek().k === 'name' && toks[p + 1].v === '=' && toks[p + 1].k === 'op') { const k = toks[p].v; p += 2; kw.push([k, expr()]); }
          else args.push(expr());
          if (!accept(',')) break;
        }
        eat(')');
        node = { t: 'call', line, fn: node, args, kw };
      } else if (at('[')) {
        p++;
        let lo: Node | undefined, hi: Node | undefined, slice = false;
        if (!at(':')) lo = expr();
        if (accept(':')) { slice = true; if (!at(']')) hi = expr(); }
        eat(']');
        node = slice ? { t: 'slice', line, obj: node, lo, hi } : { t: 'index', line, obj: node, idx: lo };
      } else if (at('.')) {
        p++;
        node = { t: 'attr', line, obj: node, name: toks[p++].v };
      } else return node;
    }
  }
  function atom(): Node {
    const tk = toks[p++];
    const line = tk.line;
    if (tk.k === 'num') return { t: 'const', line, v: /[.eE]/.test(tk.v) ? new Flt(Number(tk.v)) : Number(tk.v) };
    if (tk.k === 'str') {
      let text = tk.v;
      let f = !!tk.f;
      const b = !!tk.b;
      while (peek().k === 'str') { text += toks[p].v; f = f || !!toks[p].f; p++; }
      if (b) return { t: 'const', line, v: new Bytes(text) };
      return f ? { t: 'fstr', line, parts: fparts(text, line) } : { t: 'const', line, v: text };
    }
    if (tk.k === 'name') {
      if (tk.v === 'True') return { t: 'const', line, v: true };
      if (tk.v === 'False') return { t: 'const', line, v: false };
      if (tk.v === 'None') return { t: 'const', line, v: null };
      if (KEYWORDS.has(tk.v)) { p--; return bad(); }
      return { t: 'name', line, name: tk.v };
    }
    if (tk.v === '(') {
      if (at(')')) { p++; return { t: 'tuple', line, items: [] }; }
      const first = expr();
      if (at('for')) return comp(first, line, ')');
      if (at(',')) {
        const items = [first];
        while (accept(',')) { if (at(')')) break; items.push(expr()); }
        eat(')');
        return { t: 'tuple', line, items };
      }
      eat(')');
      return first;
    }
    if (tk.v === '[') {
      if (at(']')) { p++; return { t: 'list', line, items: [] }; }
      const first = expr();
      if (at('for')) return comp(first, line, ']');
      const items = [first];
      while (accept(',')) { if (at(']')) break; items.push(expr()); }
      eat(']');
      return { t: 'list', line, items };
    }
    if (tk.v === '{') {
      const pairs: [Node, Node][] = [];
      while (!at('}')) { const k = expr(); eat(':'); pairs.push([k, expr()]); if (!accept(',')) break; }
      eat('}');
      return { t: 'dict', line, pairs };
    }
    p--;
    return bad();
  }
  function comp(element: Node, line: number, close: string): Node {
    eat('for');
    const target = targetList();
    eat('in');
    const iter = orTest();
    const cond = accept('if') ? orTest() : undefined;
    eat(close);
    return { t: 'comp', line, element, target, iter, cond };
  }
  function fparts(text: string, line: number): ({ s: string } | { e: Node; fmt?: string })[] {
    const parts: ({ s: string } | { e: Node; fmt?: string })[] = [];
    let i = 0, lit = '';
    while (i < text.length) {
      if (text[i] === '{' && text[i + 1] === '{') { lit += '{'; i += 2; }
      else if (text[i] === '}' && text[i + 1] === '}') { lit += '}'; i += 2; }
      else if (text[i] === '{') {
        let j = i + 1, d = 1;
        while (j < text.length && d) { if (text[j] === '{') d++; if (text[j] === '}') d--; j++; }
        if (d) throw new PyError('SyntaxError', "f-string: expecting '}'", line);
        let inner = text.slice(i + 1, j - 1);
        let fmt: string | undefined;
        const colon = inner.lastIndexOf(':');
        if (colon > 0 && !/[\]\)'"]\s*$/.test(inner.slice(colon + 1)) && /^[<>^]?\d*(\.\d+)?[dfsx]?$/.test(inner.slice(colon + 1))) { fmt = inner.slice(colon + 1); inner = inner.slice(0, colon); }
        if (lit) { parts.push({ s: lit }); lit = ''; }
        const sub = parse(tokenize(inner.trim()));
        parts.push({ e: (sub[0] as Node).value, fmt });
        i = j;
      } else lit += text[i++];
    }
    if (lit) parts.push({ s: lit });
    return parts;
  }

  const prog: Node[] = [];
  while (peek().k !== 'end') {
    if (peek().k === 'nl') { p++; continue; }
    prog.push(statement());
  }
  return prog;
}

// ---------- qiymatlar ----------
const isNum = (v: unknown): v is number | Flt => typeof v === 'number' || v instanceof Flt;
const nv = (v: unknown) => (v instanceof Flt ? v.v : (v as number));
const typeName = (v: unknown): string =>
  v === null ? 'NoneType' : typeof v === 'boolean' ? 'bool' : typeof v === 'number' ? 'int' : v instanceof Flt ? 'float' : typeof v === 'string' ? 'str' : Array.isArray(v) ? 'list' : v instanceof Tuple ? 'tuple' : v instanceof Dict ? 'dict' : v instanceof Bytes ? 'bytes' : 'object';

function fmtFloat(x: number): string {
  if (Number.isInteger(x) && Math.abs(x) < 1e16) return x.toFixed(1);
  return String(x);
}
function repr(v: unknown): string {
  if (typeof v === 'string') return `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`;
  if (v instanceof Bytes) return `b'${v.s.replace(/\n/g, '\\n')}'`;
  return str(v);
}
function str(v: unknown): string {
  if (v === null) return 'None';
  if (v === true) return 'True';
  if (v === false) return 'False';
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return String(v);
  if (v instanceof Flt) return fmtFloat(v.v);
  if (v instanceof Bytes) return repr(v);
  if (Array.isArray(v)) return `[${v.map(repr).join(', ')}]`;
  if (v instanceof Tuple) return v.a.length === 1 ? `(${repr(v.a[0])},)` : `(${v.a.map(repr).join(', ')})`;
  if (v instanceof Dict) return `{${[...v.m].map(([k, x]) => `${repr(k)}: ${repr(x)}`).join(', ')}}`;
  if (v instanceof Fn) return `<function ${v.name}>`;
  return '<object>';
}
const truthy = (v: unknown): boolean =>
  v === null || v === undefined ? false : typeof v === 'boolean' ? v : isNum(v) ? nv(v) !== 0 : typeof v === 'string' ? v.length > 0 : Array.isArray(v) ? v.length > 0 : v instanceof Tuple ? v.a.length > 0 : v instanceof Dict ? v.m.size > 0 : v instanceof Bytes ? v.s.length > 0 : true;
const eq = (a: unknown, b: unknown): boolean => {
  if (isNum(a) && isNum(b)) return nv(a) === nv(b);
  if (typeof a === 'boolean' && isNum(b)) return Number(a) === nv(b);
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => eq(x, b[i]));
  if (a instanceof Tuple && b instanceof Tuple) return eq(a.a, b.a);
  if (a instanceof Bytes && b instanceof Bytes) return a.s === b.s;
  return a === b;
};
function iterate(v: unknown, line: number): unknown[] {
  if (Array.isArray(v)) return v;
  if (v instanceof Tuple) return v.a;
  if (typeof v === 'string') return [...v];
  if (v instanceof Dict) return [...v.m.keys()];
  if (v instanceof Bytes) return [...v.s].map((c) => c.charCodeAt(0));
  throw new PyError('TypeError', `'${typeName(v)}' object is not iterable`, line);
}

type Scope = { vars: Map<string, unknown>; parent?: Scope };
class Return { constructor(public v: unknown) {} }
class Break {}
class Continue {}

export type PyResult = { out: string; error?: string };

export function runPython(shell: Shell, source: string, name: string): PyResult {
  const out: string[] = [];
  let steps = 0;
  const globals: Scope = { vars: new Map() };

  const lookup = (scope: Scope, key: string): Scope | undefined => (scope.vars.has(key) ? scope : scope.parent ? lookup(scope.parent, key) : undefined);
  const readPath = (path: string, line: number): string => {
    const { node } = locate(shell, path);
    if (!node) throw new PyError('FileNotFoundError', `[Errno 2] No such file or directory: '${path}'`, line);
    if (node.type === 'dir') throw new PyError('IsADirectoryError', `[Errno 21] Is a directory: '${path}'`, line);
    return node.content;
  };

  const hashObj = (algo: 'sha256' | 'md5') => new Native(algo, (args) => {
    const data = args[0];
    if (!(data instanceof Bytes)) throw new PyError('TypeError', 'Strings must be encoded before hashing');
    return new Hash(algo === 'sha256' ? sha256(data.s) : md5(data.s));
  });
  const b64 = typeof btoa === 'function' ? { enc: (s: string) => btoa(unescape(encodeURIComponent(s))), dec: (s: string) => decodeURIComponent(escape(atob(s))) } : { enc: (s: string) => Buffer.from(s).toString('base64'), dec: (s: string) => Buffer.from(s, 'base64').toString() };
  const modules: Record<string, Module> = {
    hashlib: new Module('hashlib', { sha256: hashObj('sha256'), md5: hashObj('md5') }),
    base64: new Module('base64', {
      b64encode: new Native('b64encode', (a) => new Bytes(b64.enc((a[0] as Bytes).s))),
      b64decode: new Native('b64decode', (a) => new Bytes(b64.dec(a[0] instanceof Bytes ? a[0].s : String(a[0])))),
    }),
  };

  const fail2 = (kind: string, message: string, line: number): never => { throw new PyError(kind, message, line); };
  const index = (obj: unknown, idx: unknown, line: number): unknown => {
    if (obj instanceof Dict) {
      const k = idx as string | number;
      if (!obj.m.has(k)) fail2('KeyError', repr(idx), line);
      return obj.m.get(k);
    }
    const list = obj instanceof Tuple ? obj.a : Array.isArray(obj) ? obj : typeof obj === 'string' ? [...obj] : obj instanceof Bytes ? [...obj.s].map((c) => c.charCodeAt(0)) : fail2('TypeError', `'${typeName(obj)}' object is not subscriptable`, line);
    if (!isNum(idx)) return fail2('TypeError', 'indices must be integers', line);
    const i = nv(idx) < 0 ? list.length + nv(idx) : nv(idx);
    if (i < 0 || i >= list.length) fail2('IndexError', `${typeName(obj)} index out of range`, line);
    return list[i];
  };

  function call(fn: unknown, args: unknown[], kw: Record<string, unknown>, line: number): unknown {
    if (fn instanceof Native) return fn.fn(args, kw);
    if (fn instanceof Method) return callMethod(fn.self, fn.name, args, kw, line);
    if (fn instanceof Fn) {
      const scope: Scope = { vars: new Map(), parent: fn.env };
      fn.params.forEach((param, i) => {
        if (i < args.length) scope.vars.set(param.name, args[i]);
        else if (param.name in kw) scope.vars.set(param.name, kw[param.name]);
        else if (param.dflt) scope.vars.set(param.name, evalNode(param.dflt, fn.env));
        else fail2('TypeError', `${fn.name}() missing required argument: '${param.name}'`, line);
      });
      if (args.length > fn.params.length) fail2('TypeError', `${fn.name}() takes ${fn.params.length} positional arguments but ${args.length} were given`, line);
      try {
        execBlock(fn.body, scope);
      } catch (e) {
        if (e instanceof Return) return e.v;
        throw e;
      }
      return null;
    }
    return fail2('TypeError', `'${typeName(fn)}' object is not callable`, line);
  }

  function callMethod(self: unknown, name: string, a: unknown[], kw: Record<string, unknown>, line: number): unknown {
    const bad = () => fail2('AttributeError', `'${typeName(self)}' object has no attribute '${name}'`, line);
    if (typeof self === 'string') {
      const s = self;
      switch (name) {
        case 'upper': return s.toUpperCase();
        case 'lower': return s.toLowerCase();
        case 'strip': return a[0] ? s.replace(new RegExp(`^[${esc(a[0] as string)}]+|[${esc(a[0] as string)}]+$`, 'g'), '') : s.trim();
        case 'lstrip': return s.trimStart();
        case 'rstrip': return s.trimEnd();
        case 'split': return a[0] === undefined || a[0] === null ? s.split(/\s+/).filter(Boolean) : s.split(a[0] as string);
        case 'splitlines': return s.split('\n').filter((_, i, all) => i < all.length - 1 || all[i] !== '');
        case 'join': return iterate(a[0], line).map((x) => (typeof x === 'string' ? x : fail2('TypeError', `sequence item: expected str instance, ${typeName(x)} found`, line))).join(s);
        case 'replace': return s.split(a[0] as string).join(a[1] as string);
        case 'startswith': return s.startsWith(a[0] as string);
        case 'endswith': return s.endsWith(a[0] as string);
        case 'find': return s.indexOf(a[0] as string);
        case 'count': return a[0] ? s.split(a[0] as string).length - 1 : s.length + 1;
        case 'isdigit': return /^\d+$/.test(s);
        case 'isalpha': return /^[A-Za-z]+$/.test(s);
        case 'encode': return new Bytes(s);
        case 'title': return s.replace(/\b\w/g, (c) => c.toUpperCase());
        case 'format': { let i = 0; return s.replace(/\{\}/g, () => str(a[i++])); }
        default: return bad();
      }
    }
    if (self instanceof Bytes) {
      if (name === 'decode') return self.s;
      if (name === 'hex') return [...self.s].map((c) => c.charCodeAt(0).toString(16).padStart(2, '0')).join('');
      return bad();
    }
    if (Array.isArray(self)) {
      switch (name) {
        case 'append': self.push(a[0]); return null;
        case 'extend': self.push(...iterate(a[0], line)); return null;
        case 'pop': return self.length ? self.splice(a[0] === undefined ? self.length - 1 : nv(a[0]), 1)[0] : fail2('IndexError', 'pop from empty list', line);
        case 'sort': sortList(self, kw); return null;
        case 'reverse': self.reverse(); return null;
        case 'index': { const i = self.findIndex((x) => eq(x, a[0])); return i < 0 ? fail2('ValueError', `${repr(a[0])} is not in list`, line) : i; }
        case 'count': return self.filter((x) => eq(x, a[0])).length;
        default: return bad();
      }
    }
    if (self instanceof Dict) {
      switch (name) {
        case 'get': return self.m.has(a[0] as string) ? self.m.get(a[0] as string) : a[1] ?? null;
        case 'keys': return [...self.m.keys()];
        case 'values': return [...self.m.values()];
        case 'items': return [...self.m].map(([k, v]) => new Tuple([k, v]));
        case 'pop': { const v = self.m.get(a[0] as string); self.m.delete(a[0] as string); return v ?? a[1] ?? null; }
        case 'update': (a[0] as Dict).m.forEach((v, k) => self.m.set(k, v)); return null;
        default: return bad();
      }
    }
    if (self instanceof Hash) {
      if (name === 'hexdigest') return self.hex;
      return bad();
    }
    if (self instanceof FileObj) {
      switch (name) {
        case 'read': return self.text;
        case 'readlines': return self.text.split('\n').filter((_, i, all) => i < all.length - 1 || all[i] !== '').map((l) => l + '\n');
        case 'write': self.buf += str(a[0]); return (a[0] as string).length;
        case 'close':
          if (self.write && !writeFile(shell, self.path, self.buf, false)) fail2('PermissionError', `[Errno 13] Permission denied: '${self.path}'`, line);
          return null;
        default: return bad();
      }
    }
    return bad();
  }
  const esc = (s: string) => s.replace(/[\]\\^-]/g, '\\$&');
  const cmpVals = (x: unknown, y: unknown): number => {
    if (isNum(x) && isNum(y)) return nv(x) - nv(y);
    if (typeof x === 'string' && typeof y === 'string') return x < y ? -1 : x > y ? 1 : 0;
    if (x instanceof Tuple && y instanceof Tuple) { for (let i = 0; i < Math.min(x.a.length, y.a.length); i++) { const c = cmpVals(x.a[i], y.a[i]); if (c) return c; } return x.a.length - y.a.length; }
    return fail2('TypeError', `'<' not supported between instances of '${typeName(x)}' and '${typeName(y)}'`, 0);
  };
  const sortList = (list: unknown[], kw: Record<string, unknown>) => {
    const key = kw.key;
    const keyed = list.map((v) => ({ v, k: key ? call(key, [v], {}, 0) : v }));
    keyed.sort((p, q) => cmpVals(p.k, q.k));
    if (truthy(kw.reverse)) keyed.reverse();
    keyed.forEach((e, i) => (list[i] = e.v));
  };

  const builtins: Record<string, unknown> = {
    print: new Native('print', (args, kw) => {
      out.push(args.map(str).join(typeof kw.sep === 'string' ? kw.sep : ' ') + (typeof kw.end === 'string' ? kw.end : '\n'));
      return null;
    }),
    len: new Native('len', ([v]) => {
      if (typeof v === 'string') return v.length;
      if (Array.isArray(v)) return v.length;
      if (v instanceof Tuple) return v.a.length;
      if (v instanceof Dict) return v.m.size;
      if (v instanceof Bytes) return v.s.length;
      return fail2('TypeError', `object of type '${typeName(v)}' has no len()`, 0);
    }),
    range: new Native('range', (a) => {
      const [lo, hi, st] = a.length === 1 ? [0, nv(a[0]), 1] : [nv(a[0]), nv(a[1]), a[2] === undefined ? 1 : nv(a[2])];
      const r: number[] = [];
      for (let i = lo; st > 0 ? i < hi : i > hi; i += st) { r.push(i); if (r.length > 100000) break; }
      return r;
    }),
    int: new Native('int', ([v]) => {
      if (typeof v === 'string') { if (!/^\s*[+-]?\d+\s*$/.test(v)) fail2('ValueError', `invalid literal for int() with base 10: ${repr(v)}`, 0); return parseInt(v, 10); }
      return isNum(v) ? Math.trunc(nv(v)) : typeof v === 'boolean' ? Number(v) : fail2('TypeError', 'int() argument must be a string or a number', 0);
    }),
    float: new Native('float', ([v]) => (typeof v === 'string' && !Number.isNaN(Number(v)) && v.trim() ? new Flt(Number(v)) : isNum(v) ? new Flt(nv(v)) : fail2('ValueError', `could not convert string to float: ${repr(v)}`, 0))),
    str: new Native('str', ([v]) => str(v)),
    bool: new Native('bool', ([v]) => truthy(v)),
    list: new Native('list', ([v]) => (v === undefined ? [] : [...iterate(v, 0)])),
    dict: new Native('dict', () => new Dict()),
    sorted: new Native('sorted', ([v], kw) => { const l = [...iterate(v, 0)]; sortList(l, kw); return l; }),
    reversed: new Native('reversed', ([v]) => [...iterate(v, 0)].reverse()),
    sum: new Native('sum', ([v]) => { const l = iterate(v, 0); const fl = l.some((x) => x instanceof Flt); const t = l.reduce<number>((s, x) => s + nv(x), 0); return fl ? new Flt(t) : t; }),
    min: new Native('min', (a) => (a.length === 1 ? iterate(a[0], 0) : a).reduce((m, x) => (cmpVals(x, m) < 0 ? x : m))),
    max: new Native('max', (a) => (a.length === 1 ? iterate(a[0], 0) : a).reduce((m, x) => (cmpVals(x, m) > 0 ? x : m))),
    abs: new Native('abs', ([v]) => (v instanceof Flt ? new Flt(Math.abs(v.v)) : Math.abs(v as number))),
    round: new Native('round', ([v, d]) => (d === undefined ? Math.round(nv(v)) : new Flt(Number(nv(v).toFixed(nv(d)))))),
    enumerate: new Native('enumerate', ([v]) => iterate(v, 0).map((x, i) => new Tuple([i, x]))),
    zip: new Native('zip', (a) => { const ls = a.map((x) => iterate(x, 0)); return Array.from({ length: Math.min(...ls.map((l) => l.length)) }, (_, i) => new Tuple(ls.map((l) => l[i]))); }),
    any: new Native('any', ([v]) => iterate(v, 0).some(truthy)),
    all: new Native('all', ([v]) => iterate(v, 0).every(truthy)),
    type: new Native('type', ([v]) => `<class '${typeName(v)}'>`),
    ord: new Native('ord', ([v]) => (v as string).charCodeAt(0)),
    chr: new Native('chr', ([v]) => String.fromCharCode(nv(v))),
    open: new Native('open', ([path, mode]) => {
      const m = (mode as string) ?? 'r';
      if (m.includes('w') || m.includes('a')) return new FileObj(path as string, m.includes('a') ? (() => { try { return readPath(path as string, 0); } catch { return ''; } })() : '', true);
      return new FileObj(path as string, readPath(path as string, 0), false);
    }),
  };

  const arith = (op: string, a: unknown, b: unknown, line: number): unknown => {
    if (op === '+') {
      if (typeof a === 'string' && typeof b === 'string') return a + b;
      if (Array.isArray(a) && Array.isArray(b)) return [...a, ...b];
      if (a instanceof Bytes && b instanceof Bytes) return new Bytes(a.s + b.s);
      if (typeof a === 'string' || typeof b === 'string') return fail2('TypeError', `can only concatenate str (not "${typeName(typeof a === 'string' ? b : a)}") to str`, line);
    }
    if (op === '*') {
      if (typeof a === 'string' && typeof b === 'number') return a.repeat(Math.max(0, b));
      if (Array.isArray(a) && typeof b === 'number') return Array.from({ length: Math.max(0, b) }, () => a).flat();
    }
    if (op === '%' && typeof a === 'string') {
      const vals = b instanceof Tuple ? b.a : [b];
      let i = 0;
      return a.replace(/%([sd%])/g, (_, c) => (c === '%' ? '%' : c === 'd' ? String(Math.trunc(nv(vals[i++]))) : str(vals[i++])));
    }
    if (!(isNum(a) || typeof a === 'boolean') || !(isNum(b) || typeof b === 'boolean')) return fail2('TypeError', `unsupported operand type(s) for ${op}: '${typeName(a)}' and '${typeName(b)}'`, line);
    const x = typeof a === 'boolean' ? Number(a) : nv(a);
    const y = typeof b === 'boolean' ? Number(b) : nv(b);
    const fl = a instanceof Flt || b instanceof Flt;
    let r: number;
    switch (op) {
      case '+': r = x + y; break;
      case '-': r = x - y; break;
      case '*': r = x * y; break;
      case '/': if (y === 0) fail2('ZeroDivisionError', 'division by zero', line); return new Flt(x / y);
      case '//': if (y === 0) fail2('ZeroDivisionError', 'integer division or modulo by zero', line); r = Math.floor(x / y); break;
      case '%': if (y === 0) fail2('ZeroDivisionError', 'integer modulo by zero', line); r = x - Math.floor(x / y) * y; break;
      case '**': r = x ** y; break;
      default: return fail2('SyntaxError', 'invalid operator', line);
    }
    return fl ? new Flt(r) : r;
  };

  const assign = (target: Node, value: unknown, scope: Scope) => {
    if (target.t === 'name') scope.vars.set(target.name, value);
    else if (target.t === 'tuple' || target.t === 'list') {
      const vals = iterate(value, target.line);
      if (vals.length !== target.items.length) fail2('ValueError', `not enough values to unpack (expected ${target.items.length}, got ${vals.length})`, target.line);
      target.items.forEach((t: Node, i: number) => assign(t, vals[i], scope));
    } else if (target.t === 'index') {
      const obj = evalNode(target.obj, scope);
      const idx = evalNode(target.idx, scope);
      if (obj instanceof Dict) obj.m.set(idx as string, value);
      else if (Array.isArray(obj)) { const i = nv(idx) < 0 ? obj.length + nv(idx) : nv(idx); if (i < 0 || i >= obj.length) fail2('IndexError', 'list assignment index out of range', target.line); obj[i] = value; }
      else fail2('TypeError', `'${typeName(obj)}' object does not support item assignment`, target.line);
    } else fail2('SyntaxError', 'cannot assign to expression', target.line);
  };

  function evalNode(n: Node, scope: Scope): unknown {
    if (++steps > 300000) throw new PyError('RuntimeError', 'too many steps (is there an endless loop?)', n.line);
    switch (n.t) {
      case 'const': return n.v;
      case 'name': {
        const s = lookup(scope, n.name);
        if (s) return s.vars.get(n.name);
        if (n.name in builtins) return builtins[n.name];
        return fail2('NameError', `name '${n.name}' is not defined`, n.line);
      }
      case 'fstr': return n.parts.map((part: any) => {
        if ('s' in part) return part.s;
        const v = evalNode(part.e, scope);
        const f = part.fmt as string | undefined;
        if (!f) return str(v);
        const m = /^([<>^]?)(\d*)(?:\.(\d+))?([dfsx]?)$/.exec(f)!;
        let text = m[4] === 'f' ? nv(v).toFixed(m[3] ? Number(m[3]) : 6) : m[4] === 'x' ? nv(v).toString(16) : str(v);
        if (m[2]) text = m[1] === '<' || (!m[1] && typeof v === 'string') ? text.padEnd(Number(m[2])) : m[1] === '^' ? text.padStart((Number(m[2]) + text.length) >> 1).padEnd(Number(m[2])) : text.padStart(Number(m[2]));
        return text;
      }).join('');
      case 'tuple': return new Tuple(n.items.map((i: Node) => evalNode(i, scope)));
      case 'list': return n.items.map((i: Node) => evalNode(i, scope));
      case 'dict': { const d = new Dict(); for (const [k, v] of n.pairs) d.m.set(evalNode(k, scope) as string, evalNode(v, scope)); return d; }
      case 'comp': {
        const inner: Scope = { vars: new Map(), parent: scope };
        const res: unknown[] = [];
        for (const item of iterate(evalNode(n.iter, scope), n.line)) {
          assign(n.target, item, inner);
          if (n.cond && !truthy(evalNode(n.cond, inner))) continue;
          res.push(evalNode(n.element, inner));
        }
        return res;
      }
      case 'ternary': return truthy(evalNode(n.cond, scope)) ? evalNode(n.a, scope) : evalNode(n.b, scope);
      case 'or': { const a = evalNode(n.a, scope); return truthy(a) ? a : evalNode(n.b, scope); }
      case 'and': { const a = evalNode(n.a, scope); return truthy(a) ? evalNode(n.b, scope) : a; }
      case 'not': return !truthy(evalNode(n.a, scope));
      case 'neg': { const v = evalNode(n.a, scope); return n.plus ? v : v instanceof Flt ? new Flt(-v.v) : -(v as number); }
      case 'bin': return arith(n.op, evalNode(n.a, scope), evalNode(n.b, scope), n.line);
      case 'cmp': {
        const a = evalNode(n.a, scope), b = evalNode(n.b, scope);
        switch (n.op) {
          case '==': return eq(a, b);
          case '!=': return !eq(a, b);
          case 'is': return a === b;
          case 'is not': return a !== b;
          case 'in': case 'not in': {
            const found = typeof b === 'string' ? typeof a === 'string' && b.includes(a) : b instanceof Dict ? b.m.has(a as string) : iterate(b, n.line).some((x) => eq(x, a));
            return n.op === 'in' ? found : !found;
          }
          default: { const c = cmpVals(a, b); return n.op === '<' ? c < 0 : n.op === '>' ? c > 0 : n.op === '<=' ? c <= 0 : c >= 0; }
        }
      }
      case 'index': return index(evalNode(n.obj, scope), evalNode(n.idx, scope), n.line);
      case 'slice': {
        const o = evalNode(n.obj, scope);
        const list = typeof o === 'string' ? o : Array.isArray(o) ? o : fail2('TypeError', `'${typeName(o)}' object is not subscriptable`, n.line);
        const lo = n.lo ? nv(evalNode(n.lo, scope)) : 0;
        const hi = n.hi ? nv(evalNode(n.hi, scope)) : list.length;
        return list.slice(lo, hi);
      }
      case 'attr': {
        const o = evalNode(n.obj, scope);
        if (o instanceof Module) return n.name in o.attrs ? o.attrs[n.name] : fail2('AttributeError', `module '${o.name}' has no attribute '${n.name}'`, n.line);
        return new Method(o, n.name);
      }
      case 'call': {
        const fn = evalNode(n.fn, scope);
        const args = n.args.map((a: Node) => evalNode(a, scope));
        const kw: Record<string, unknown> = {};
        for (const [k, v] of n.kw) kw[k] = evalNode(v, scope);
        try {
          return call(fn, args, kw, n.line);
        } catch (e) {
          if (e instanceof PyError && !e.line) e.line = n.line;
          throw e;
        }
      }
    }
    return fail2('SyntaxError', `unsupported expression ${n.t}`, n.line);
  }

  function execBlock(body: Node[], scope: Scope) {
    for (const stmt of body) exec(stmt, scope);
  }
  function exec(n: Node, scope: Scope) {
    if (++steps > 300000) throw new PyError('RuntimeError', 'too many steps (is there an endless loop?)', n.line);
    switch (n.t) {
      case 'expr': evalNode(n.value, scope); return;
      case 'assign': assign(n.target, evalNode(n.value, scope), scope); return;
      case 'aug': {
        const cur = evalNode(n.target, scope);
        assign(n.target, arith(n.op, cur, evalNode(n.value, scope), n.line), scope);
        return;
      }
      case 'if': {
        for (const b of n.branches) if (truthy(evalNode(b.cond, scope))) return execBlock(b.body, scope);
        if (n.other) execBlock(n.other, scope);
        return;
      }
      case 'while':
        while (truthy(evalNode(n.cond, scope))) {
          try { execBlock(n.body, scope); } catch (e) { if (e instanceof Break) break; if (e instanceof Continue) continue; throw e; }
        }
        return;
      case 'for':
        for (const item of iterate(evalNode(n.iter, scope), n.line)) {
          assign(n.target, item, scope);
          try { execBlock(n.body, scope); } catch (e) { if (e instanceof Break) break; if (e instanceof Continue) continue; throw e; }
        }
        return;
      case 'def': scope.vars.set(n.name, new Fn(n.name, n.params, n.body, scope)); return;
      case 'return': throw new Return(n.value ? evalNode(n.value, scope) : null);
      case 'break': throw new Break();
      case 'continue': throw new Continue();
      case 'pass': return;
      case 'import': {
        const m = modules[n.name];
        if (!m) fail2('ModuleNotFoundError', `No module named '${n.name}'`, n.line);
        scope.vars.set(n.as, m);
        return;
      }
      case 'from': {
        const m = modules[n.mod];
        if (!m) fail2('ModuleNotFoundError', `No module named '${n.mod}'`, n.line);
        for (const nm of n.names) scope.vars.set(nm, m.attrs[nm] ?? fail2('ImportError', `cannot import name '${nm}' from '${n.mod}'`, n.line));
        return;
      }
      case 'try':
        try {
          execBlock(n.body, scope);
        } catch (e) {
          if (!(e instanceof PyError)) throw e;
          const h = n.handlers.find((x: any) => !x.kind || x.kind === e.kind || x.kind === 'Exception');
          if (!h) throw e;
          if (h.as) scope.vars.set(h.as, e.message);
          execBlock(h.body, scope);
        }
        return;
      case 'with': {
        const f = evalNode(n.ctx, scope);
        scope.vars.set(n.name, f);
        execBlock(n.body, scope);
        if (f instanceof FileObj && f.write && !writeFile(shell, f.path, f.buf, false)) fail2('PermissionError', `[Errno 13] Permission denied: '${f.path}'`, n.line);
        return;
      }
    }
    fail2('SyntaxError', `unsupported statement ${n.t}`, n.line);
  }

  try {
    const program = parse(tokenize(source));
    execBlock(program, globals);
    return { out: out.join('') };
  } catch (e) {
    if (e instanceof PyError) {
      return { out: out.join(''), error: `Traceback (most recent call last):\n  File "${name}", line ${e.line || 1}\n${e.kind}: ${e.message}` };
    }
    if (e instanceof Return || e instanceof Break || e instanceof Continue) return { out: out.join(''), error: "SyntaxError: 'return' or 'break' outside function or loop" };
    throw e;
  }
}

const python: Command = {
  help: 'run Python: python3 script.py | python3 -c "code"',
  run: ({ shell, args }) => {
    let source: string;
    let name = '<string>';
    if (args[0] === '-c') {
      if (args[1] === undefined) return fail('python3: Argument expected for the -c option');
      source = args[1];
      name = '<string>';
    } else if (args[0]) {
      const { node } = locate(shell, args[0]);
      if (!node || node.type !== 'file') return fail(`python3: can't open file '${args[0]}': [Errno 2] No such file or directory`);
      source = node.content;
      name = args[0];
    } else return fail('python3: interactive mode is not available here. Use python3 script.py or python3 -c "print(1)"');
    const result = runPython(shell, source, name);
    const text = result.out.replace(/\n$/, '');
    if (result.error) return { out: text || undefined, err: result.error, ok: false, code: 1 };
    return done(text || undefined);
  },
};
export const pythonCommands: Record<string, Command> = { python3: python, python };
