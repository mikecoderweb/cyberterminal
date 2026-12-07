import { done, fail, type Command, type Reply, type Shell } from './core';
import { file, getNode, type DirNode, type Tree } from './fs';

/**
 * SQLite simulyatori. Ma'lumotlar bazasi — oddiy `.db` fayl (ichida JSON), shuning uchun
 * mashq holati va server tekshiruvi boshqa fayllar kabi ishlaydi.
 */
export type Value = number | string | null | { f: number };
export type Table = { columns: string[]; rows: Value[][] };
export type Db = { tables: Record<string, Table> };

export const table = (columns: string[], rows: Value[][]): Table => ({ columns, rows });
export const sqlFolder = (dbs: Record<string, Db>, files: Tree = {}): Tree => ({
  ...files,
  ...Object.fromEntries(Object.entries(dbs).map(([name, db]) => [name, JSON.stringify(db)])),
});

class SqlError extends Error {}

type Tok = { t: 'num' | 'str' | 'id' | 'op'; v: string };
const KEYWORDS = new Set(['select', 'from', 'where', 'order', 'by', 'group', 'limit', 'join', 'inner', 'left', 'on', 'and', 'or', 'not', 'as', 'having', 'insert', 'into', 'values', 'update', 'set', 'delete', 'create', 'table', 'drop', 'distinct', 'asc', 'desc', 'like', 'in', 'is', 'null', 'between']);

function tokenize(text: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    if (/\s/.test(c)) i++;
    else if (c === "'") {
      let s = '';
      i++;
      while (i < text.length && !(text[i] === "'" && text[i + 1] !== "'")) {
        if (text[i] === "'") i++;
        s += text[i++];
      }
      if (i >= text.length) throw new SqlError('incomplete input');
      i++;
      out.push({ t: 'str', v: s });
    } else if (/\d/.test(c)) {
      const m = /^\d+(\.\d+)?/.exec(text.slice(i))!;
      out.push({ t: 'num', v: m[0] });
      i += m[0].length;
    } else if (/[A-Za-z_]/.test(c)) {
      const m = /^[A-Za-z_][\w]*/.exec(text.slice(i))!;
      out.push({ t: 'id', v: m[0] });
      i += m[0].length;
    } else if (/^(<=|>=|<>|!=)/.test(text.slice(i))) {
      out.push({ t: 'op', v: text.slice(i, i + 2) });
      i += 2;
    } else if ('=<>(),*.+-/;'.includes(c)) {
      out.push({ t: 'op', v: c });
      i++;
    } else throw new SqlError(`unrecognized token: "${c}"`);
  }
  return out;
}

type Expr =
  | { k: 'lit'; v: Value }
  | { k: 'col'; name: string }
  | { k: 'star' }
  | { k: 'fn'; name: string; args: Expr[]; distinct?: boolean }
  | { k: 'bin'; op: string; a: Expr; b: Expr }
  | { k: 'not'; a: Expr }
  | { k: 'in'; a: Expr; list: Expr[]; neg: boolean }
  | { k: 'null'; a: Expr; neg: boolean }
  | { k: 'between'; a: Expr; lo: Expr; hi: Expr; neg: boolean }
  | { k: 'like'; a: Expr; b: Expr; neg: boolean };

class Parser {
  i = 0;
  constructor(public toks: Tok[]) {}
  peek(o = 0) { return this.toks[this.i + o]; }
  near(): never {
    const t = this.peek();
    throw new SqlError(t ? `near "${t.v}": syntax error` : 'incomplete input');
  }
  word(w?: string) {
    const t = this.peek();
    return t?.t === 'id' && (!w || t.v.toLowerCase() === w);
  }
  eatWord(w: string) {
    if (this.word(w)) { this.i++; return true; }
    return false;
  }
  need(w: string) { if (!this.eatWord(w)) this.near(); }
  eatOp(o: string) {
    if (this.peek()?.t === 'op' && this.peek().v === o) { this.i++; return true; }
    return false;
  }
  needOp(o: string) { if (!this.eatOp(o)) this.near(); }
  ident(): string {
    const t = this.peek();
    if (t?.t !== 'id' || KEYWORDS.has(t.v.toLowerCase())) this.near();
    this.i++;
    return t.v;
  }
  expr(): Expr { return this.or(); }
  or(): Expr {
    let a = this.and();
    while (this.eatWord('or')) a = { k: 'bin', op: 'or', a, b: this.and() };
    return a;
  }
  and(): Expr {
    let a = this.not();
    while (this.eatWord('and')) a = { k: 'bin', op: 'and', a, b: this.not() };
    return a;
  }
  not(): Expr {
    if (this.eatWord('not')) return { k: 'not', a: this.not() };
    return this.cmp();
  }
  cmp(): Expr {
    const a = this.add();
    const t = this.peek();
    if (t?.t === 'op' && ['=', '!=', '<>', '<', '>', '<=', '>='].includes(t.v)) {
      this.i++;
      return { k: 'bin', op: t.v === '<>' ? '!=' : t.v, a, b: this.add() };
    }
    let neg = false;
    if (this.word('not') && ['like', 'in', 'between'].includes(this.peek(1)?.v.toLowerCase())) { this.i++; neg = true; }
    if (this.eatWord('like')) return { k: 'like', a, b: this.add(), neg };
    if (this.eatWord('between')) { const lo = this.add(); this.need('and'); return { k: 'between', a, lo, hi: this.add(), neg }; }
    if (this.eatWord('in')) {
      this.needOp('(');
      const list = [this.expr()];
      while (this.eatOp(',')) list.push(this.expr());
      this.needOp(')');
      return { k: 'in', a, list, neg };
    }
    if (this.eatWord('is')) {
      const n = this.eatWord('not');
      this.need('null');
      return { k: 'null', a, neg: n };
    }
    return a;
  }
  add(): Expr {
    let a = this.mul();
    while (this.peek()?.t === 'op' && (this.peek().v === '+' || this.peek().v === '-')) { const op = this.toks[this.i++].v; a = { k: 'bin', op, a, b: this.mul() }; }
    return a;
  }
  mul(): Expr {
    let a = this.primary();
    while (this.peek()?.t === 'op' && (this.peek().v === '*' || this.peek().v === '/')) { const op = this.toks[this.i++].v; a = { k: 'bin', op, a, b: this.primary() }; }
    return a;
  }
  primary(): Expr {
    const t = this.peek();
    if (!t) this.near();
    if (t.t === 'num') { this.i++; return { k: 'lit', v: Number(t.v) }; }
    if (t.t === 'str') { this.i++; return { k: 'lit', v: t.v }; }
    if (t.t === 'op' && t.v === '(') { this.i++; const e = this.expr(); this.needOp(')'); return e; }
    if (t.t === 'op' && t.v === '*') { this.i++; return { k: 'star' }; }
    if (t.t === 'op' && t.v === '-') { this.i++; return { k: 'bin', op: '-', a: { k: 'lit', v: 0 }, b: this.primary() }; }
    if (t.t === 'id') {
      if (t.v.toLowerCase() === 'null') { this.i++; return { k: 'lit', v: null }; }
      if (this.peek(1)?.v === '(' && this.peek(1).t === 'op') {
        this.i += 2;
        const distinct = this.eatWord('distinct');
        const args: Expr[] = [];
        if (!this.eatOp(')')) {
          args.push(this.expr());
          while (this.eatOp(',')) args.push(this.expr());
          this.needOp(')');
        }
        return { k: 'fn', name: t.v.toLowerCase(), args, distinct };
      }
      if (KEYWORDS.has(t.v.toLowerCase())) this.near();
      this.i++;
      if (this.peek()?.t === 'op' && this.peek().v === '.' && this.peek(1)?.t === 'id') {
        this.i++;
        return { k: 'col', name: `${t.v}.${this.toks[this.i++].v}` };
      }
      if (this.peek()?.t === 'op' && this.peek().v === '.' && this.peek(1)?.v === '*') { this.i += 2; return { k: 'star' }; }
      return { k: 'col', name: t.v };
    }
    return this.near();
  }
}

type Row = Record<string, Value>;
const AGG = new Set(['count', 'sum', 'avg', 'min', 'max']);
const isAgg = (e: Expr): boolean => e.k === 'fn' ? AGG.has(e.name) || e.args.some(isAgg) : e.k === 'bin' ? isAgg(e.a) || isAgg(e.b) : e.k === 'not' ? isAgg(e.a) : false;
const num = (v: Value): number => (v === null ? NaN : typeof v === 'object' ? v.f : typeof v === 'number' ? v : Number(v));
const plain = (v: Value) => (v !== null && typeof v === 'object' ? v.f : v);
const truthy = (v: Value) => v !== null && plain(v) !== 0 && plain(v) !== '';

function lookup(row: Row, name: string): Value {
  if (name.includes('.')) {
    const hit = Object.keys(row).find((k) => k.toLowerCase() === name.toLowerCase());
    if (!hit) throw new SqlError(`no such column: ${name}`);
    return row[hit];
  }
  const hits = Object.keys(row).filter((k) => k.slice(k.indexOf('.') + 1).toLowerCase() === name.toLowerCase());
  if (!hits.length) throw new SqlError(`no such column: ${name}`);
  if (hits.length > 1) throw new SqlError(`ambiguous column name: ${name}`);
  return row[hits[0]];
}

function compare(a: Value, b: Value): number {
  const x = plain(a);
  const y = plain(b);
  if (x === null || y === null) return x === y ? 0 : x === null ? -1 : 1;
  if (typeof x === 'number' && typeof y === 'number') return x - y;
  if (typeof x === 'number') return -1;
  if (typeof y === 'number') return 1;
  return String(x) < String(y) ? -1 : String(x) > String(y) ? 1 : 0;
}

function evaluate(e: Expr, rows: Row[]): Value {
  const row = rows[0] ?? {};
  switch (e.k) {
    case 'lit': return e.v;
    case 'col': return lookup(row, e.name);
    case 'star': throw new SqlError('near "*": syntax error');
    case 'not': { const v = evaluate(e.a, rows); return v === null ? null : truthy(v) ? 0 : 1; }
    case 'null': { const isNull = evaluate(e.a, rows) === null; return isNull !== e.neg ? 1 : 0; }
    case 'in': { const v = evaluate(e.a, rows); if (v === null) return null; const hit = e.list.some((x) => compare(evaluate(x, rows), v) === 0 && evaluate(x, rows) !== null); return hit !== e.neg ? 1 : 0; }
    case 'between': { const v = evaluate(e.a, rows); if (v === null) return null; const ok = compare(v, evaluate(e.lo, rows)) >= 0 && compare(v, evaluate(e.hi, rows)) <= 0; return ok !== e.neg ? 1 : 0; }
    case 'like': {
      const v = evaluate(e.a, rows);
      const p = evaluate(e.b, rows);
      if (v === null || p === null) return null;
      const re = new RegExp(`^${String(plain(p)).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.')}$`, 'i');
      return re.test(String(plain(v))) !== e.neg ? 1 : 0;
    }
    case 'bin': {
      if (e.op === 'and' || e.op === 'or') {
        const a = evaluate(e.a, rows);
        const b = evaluate(e.b, rows);
        if (e.op === 'and') return a !== null && !truthy(a) ? 0 : b !== null && !truthy(b) ? 0 : a === null || b === null ? null : 1;
        return truthy(a) || truthy(b) ? 1 : a === null || b === null ? null : 0;
      }
      const a = evaluate(e.a, rows);
      const b = evaluate(e.b, rows);
      if (a === null || b === null) return null;
      if (['=', '!=', '<', '>', '<=', '>='].includes(e.op)) {
        const c = compare(a, b);
        return ({ '=': c === 0, '!=': c !== 0, '<': c < 0, '>': c > 0, '<=': c <= 0, '>=': c >= 0 } as Record<string, boolean>)[e.op] ? 1 : 0;
      }
      const [x, y] = [num(a), num(b)];
      if (e.op === '/' && y === 0) return null;
      return e.op === '+' ? x + y : e.op === '-' ? x - y : e.op === '*' ? x * y : Number.isInteger(x) && Number.isInteger(y) ? Math.trunc(x / y) : x / y;
    }
    case 'fn': {
      const arg = e.args[0];
      if (AGG.has(e.name)) {
        if (e.name === 'count' && (!arg || arg.k === 'star')) return rows.length;
        if (!arg) throw new SqlError(`wrong number of arguments to function ${e.name}()`);
        let values = rows.map((r) => evaluate(arg, [r])).filter((v) => v !== null);
        if (e.distinct) values = values.filter((v, i) => values.findIndex((w) => compare(w, v) === 0) === i);
        if (e.name === 'count') return values.length;
        if (!values.length) return null;
        if (e.name === 'sum') return values.reduce<number>((s, v) => s + num(v), 0);
        if (e.name === 'avg') return { f: values.reduce<number>((s, v) => s + num(v), 0) / values.length };
        const sorted = [...values].sort(compare);
        return e.name === 'min' ? sorted[0] : sorted[sorted.length - 1];
      }
      const v = arg ? evaluate(arg, rows) : null;
      if (e.name === 'upper') return v === null ? null : String(plain(v)).toUpperCase();
      if (e.name === 'lower') return v === null ? null : String(plain(v)).toLowerCase();
      if (e.name === 'length') return v === null ? null : String(plain(v)).length;
      if (e.name === 'round') return v === null ? null : { f: Number(num(v).toFixed(e.args[1] ? num(evaluate(e.args[1], rows)) : 0)) };
      throw new SqlError(`no such function: ${e.name}`);
    }
  }
}

const show = (v: Value): string => (v === null ? '' : typeof v === 'object' ? (Number.isInteger(v.f) ? `${v.f}.0` : String(v.f)) : String(v));

type Settings = { headers: boolean; column: boolean };
type Result = { header?: string[]; rows: Value[][]; message?: string };

function from(db: Db, p: Parser): Row[] {
  const load = (name: string, alias: string): Row[] => {
    const found = Object.keys(db.tables).find((n) => n.toLowerCase() === name.toLowerCase());
    if (!found) throw new SqlError(`no such table: ${name}`);
    const t = db.tables[found];
    return t.rows.map((r) => Object.fromEntries(t.columns.map((c, i) => [`${alias}.${c}`, r[i]])));
  };
  const nameAlias = (): [string, string] => {
    const n = p.ident();
    p.eatWord('as');
    const next = p.peek();
    const a = next?.t === 'id' && !KEYWORDS.has(next.v.toLowerCase()) ? p.ident() : n;
    return [n, a];
  };
  let [n, a] = nameAlias();
  let rows = load(n, a);
  for (;;) {
    const left = p.word('left');
    if (left) p.i++;
    p.eatWord('inner');
    if (!p.eatWord('join')) {
      if (left) p.near();
      break;
    }
    [n, a] = nameAlias();
    const right = load(n, a);
    p.need('on');
    const cond = p.expr();
    const out: Row[] = [];
    const blank = Object.fromEntries(Object.keys(right[0] ?? {}).map((k) => [k, null]));
    for (const l of rows) {
      const hits = right.map((r) => ({ ...l, ...r })).filter((r) => truthy(evaluate(cond, [r])));
      if (hits.length) out.push(...hits);
      else if (left) out.push({ ...l, ...(right.length ? blank : {}) });
    }
    rows = out;
  }
  return rows;
}

function select(db: Db, p: Parser): Result {
  const distinct = p.eatWord('distinct');
  const items: { e: Expr; alias?: string; text: string }[] = [];
  do {
    const start = p.i;
    const e = p.expr();
    let alias: string | undefined;
    if (p.eatWord('as')) alias = p.ident();
    const text = p.toks.slice(start, p.i).map((t) => t.v).join('').replace(/\)$/, ')');
    items.push({ e, alias, text });
  } while (p.eatOp(','));
  let rows: Row[] = [{}];
  if (p.eatWord('from')) rows = from(db, p);
  if (p.eatWord('where')) {
    const cond = p.expr();
    rows = rows.filter((r) => truthy(evaluate(cond, [r])));
  }
  let groupBy: Expr[] | undefined;
  if (p.eatWord('group')) {
    p.need('by');
    groupBy = [p.expr()];
    while (p.eatOp(',')) groupBy.push(p.expr());
  }
  let having: Expr | undefined;
  if (p.eatWord('having')) having = p.expr();
  const order: { e: Expr; desc: boolean }[] = [];
  if (p.eatWord('order')) {
    p.need('by');
    do {
      const e = p.expr();
      const desc = p.eatWord('desc');
      if (!desc) p.eatWord('asc');
      order.push({ e, desc });
    } while (p.eatOp(','));
  }
  let limit: number | undefined;
  let offset = 0;
  if (p.eatWord('limit')) {
    limit = Number(p.toks[p.i++]?.v);
    if (p.eatWord('offset')) offset = Number(p.toks[p.i++]?.v);
  }
  p.eatOp(';');
  if (p.peek()) p.near();

  const star = items.length === 1 && items[0].e.k === 'star';
  const header: string[] = [];
  const keysOf = rows[0] ? Object.keys(rows[0]) : [];
  if (star) header.push(...keysOf.map((k) => k.slice(k.indexOf('.') + 1)));
  else for (const it of items) header.push(it.alias ?? (it.e.k === 'col' ? it.e.name.slice(it.e.name.indexOf('.') + 1) : it.text));
  const aggregated = groupBy || items.some((i) => isAgg(i.e));
  type Out = { cells: Value[]; keys: Value[] };
  let out: Out[];
  const project = (group: Row[]): Value[] => (star ? keysOf.map((k) => (group[0] ?? {})[k]) : items.map((i) => evaluate(i.e, group)));
  // ORDER BY ustuni SELECT ro'yxatidagi taxallus bo'lishi mumkin
  const aliasOf = (e: Expr, cells: Value[], group: Row[]): Value => {
    if (e.k === 'col') {
      const at = items.findIndex((i) => i.alias?.toLowerCase() === e.name.toLowerCase());
      if (at >= 0) return cells[at];
    }
    return evaluate(e, group);
  };
  const subst = (e: Expr): Expr => {
    if (e.k === 'col') return items.find((i) => i.alias?.toLowerCase() === e.name.toLowerCase())?.e ?? e;
    if (e.k === 'bin') return { ...e, a: subst(e.a), b: subst(e.b) };
    if (e.k === 'not') return { ...e, a: subst(e.a) };
    return e;
  };
  if (having) having = subst(having);
  if (aggregated) {
    const groups = new Map<string, Row[]>();
    for (const r of rows) {
      const key = JSON.stringify((groupBy ?? []).map((g) => plain(evaluate(g, [r]))));
      groups.set(key, [...(groups.get(key) ?? []), r]);
    }
    if (!groupBy && !groups.size) groups.set('', []);
    out = [...groups.values()].filter((g) => !having || truthy(evaluate(having, g))).map((g) => {
      const cells = project(g);
      return { cells, keys: order.map((o) => aliasOf(o.e, cells, g)) };
    });
  } else {
    out = rows.map((r) => {
      const cells = project([r]);
      return { cells, keys: order.map((o) => aliasOf(o.e, cells, [r])) };
    });
  }
  if (order.length) out.sort((a, b) => { for (const [i, o] of order.entries()) { const c = compare(a.keys[i], b.keys[i]); if (c) return o.desc ? -c : c; } return 0; });
  let result = out.map((o) => o.cells);
  if (distinct) result = result.filter((r, i) => result.findIndex((s) => s.every((v, j) => compare(v, r[j]) === 0)) === i);
  result = result.slice(offset, limit === undefined ? undefined : offset + limit);
  return { header, rows: result };
}

function statement(db: Db, text: string): Result {
  const p = new Parser(tokenize(text));
  const first = p.peek()?.v.toLowerCase();
  const tableOf = (name: string) => {
    const found = Object.keys(db.tables).find((n) => n.toLowerCase() === name.toLowerCase());
    if (!found) throw new SqlError(`no such table: ${name}`);
    return db.tables[found];
  };
  const rowOf = (t: Table, r: Value[]): Row => Object.fromEntries(t.columns.map((c, i) => [c, r[i]]));
  if (first === 'select') { p.i++; return select(db, p); }
  if (first === 'insert') {
    p.i++;
    p.need('into');
    const t = tableOf(p.ident());
    let cols = t.columns;
    if (p.eatOp('(')) {
      cols = [p.ident()];
      while (p.eatOp(',')) cols.push(p.ident());
      p.needOp(')');
      const bad = cols.find((c) => !t.columns.some((x) => x.toLowerCase() === c.toLowerCase()));
      if (bad) throw new SqlError(`table has no column named ${bad}`);
    }
    p.need('values');
    do {
      p.needOp('(');
      const vals = [evaluate(p.expr(), [])];
      while (p.eatOp(',')) vals.push(evaluate(p.expr(), []));
      p.needOp(')');
      if (vals.length !== cols.length) throw new SqlError(`${vals.length} values for ${cols.length} columns`);
      t.rows.push(t.columns.map((c) => { const at = cols.findIndex((x) => x.toLowerCase() === c.toLowerCase()); return at >= 0 ? vals[at] : null; }));
    } while (p.eatOp(','));
    return { rows: [], message: '' };
  }
  if (first === 'update') {
    p.i++;
    const t = tableOf(p.ident());
    p.need('set');
    const sets: [number, Expr][] = [];
    do {
      const c = p.ident();
      const at = t.columns.findIndex((x) => x.toLowerCase() === c.toLowerCase());
      if (at < 0) throw new SqlError(`no such column: ${c}`);
      p.needOp('=');
      sets.push([at, p.expr()]);
    } while (p.eatOp(','));
    const cond = p.eatWord('where') ? p.expr() : undefined;
    p.eatOp(';');
    if (p.peek()) p.near();
    for (const r of t.rows) {
      const row = rowOf(t, r);
      if (!cond || truthy(evaluate(cond, [row]))) for (const [at, e] of sets) r[at] = evaluate(e, [row]);
    }
    return { rows: [], message: '' };
  }
  if (first === 'delete') {
    p.i++;
    p.need('from');
    const t = tableOf(p.ident());
    const cond = p.eatWord('where') ? p.expr() : undefined;
    p.eatOp(';');
    if (p.peek()) p.near();
    t.rows = t.rows.filter((r) => cond && !truthy(evaluate(cond, [rowOf(t, r)])));
    return { rows: [], message: '' };
  }
  if (first === 'create') {
    p.i++;
    p.need('table');
    const name = p.ident();
    if (Object.keys(db.tables).some((n) => n.toLowerCase() === name.toLowerCase())) throw new SqlError(`table ${name} already exists`);
    p.needOp('(');
    const columns: string[] = [];
    do {
      columns.push(p.ident());
      while (p.peek() && !(p.peek().t === 'op' && (p.peek().v === ',' || p.peek().v === ')'))) p.i++;
    } while (p.eatOp(','));
    p.needOp(')');
    db.tables[name] = { columns, rows: [] };
    return { rows: [], message: '' };
  }
  if (first === 'drop') {
    p.i++;
    p.need('table');
    const name = p.ident();
    const found = Object.keys(db.tables).find((n) => n.toLowerCase() === name.toLowerCase());
    if (!found) throw new SqlError(`no such table: ${name}`);
    delete db.tables[found];
    return { rows: [], message: '' };
  }
  return p.near();
}

function render(r: Result, s: Settings): string {
  if (!r.header) return '';
  if (!s.column) return [...(s.headers ? [r.header.join('|')] : []), ...r.rows.map((row) => row.map(show).join('|'))].join('\n');
  const cells = r.rows.map((row) => row.map(show));
  const widths = r.header.map((h, i) => Math.max(h.length, ...cells.map((c) => c[i].length)));
  const line = (c: string[]) => c.map((x, i) => x.padEnd(widths[i])).join('  ').trimEnd();
  return [...(s.headers ? [line(r.header), widths.map((w) => '-'.repeat(w)).join('  ')] : []), ...cells.map(line)].join('\n');
}

const split = (text: string): string[] => {
  const out: string[] = [];
  let cur = '';
  let quote = false;
  for (const c of text) {
    if (c === "'") quote = !quote;
    if (c === ';' && !quote) { out.push(cur.trim()); cur = ''; } else cur += c;
  }
  if (cur.trim()) out.push(cur.trim());
  return out.filter(Boolean);
};

type Handle = { db: Db; path?: string; shell: Shell };
const writeBack = (h: Handle) => {
  if (!h.path) return;
  const node = getNode(h.shell.root, h.path);
  if (node?.type === 'file') node.content = JSON.stringify(h.db);
};

function dot(h: Handle, text: string, s: Settings): Reply | 'quit' {
  const [cmd, ...args] = text.split(/\s+/);
  const names = Object.keys(h.db.tables);
  if (cmd === '.quit' || cmd === '.exit') return 'quit';
  if (cmd === '.tables') return done(names.join('  ') || undefined);
  if (cmd === '.schema') {
    const list = args[0] ? names.filter((n) => n.toLowerCase() === args[0].toLowerCase()) : names;
    if (args[0] && !list.length) return done();
    return done(list.map((n) => `CREATE TABLE ${n}(${h.db.tables[n].columns.join(', ')});`).join('\n'));
  }
  if (cmd === '.headers') { s.headers = args[0] === 'on'; return done(); }
  if (cmd === '.mode') { s.column = args[0] === 'column'; return done(); }
  if (cmd === '.help') return done('.headers on|off   Turn display of headers on or off\n.mode column|list  Set output mode\n.quit              Exit this program\n.schema ?TABLE?    Show the CREATE statements\n.tables            List names of tables');
  return fail(`Error: unknown command or invalid arguments:  "${cmd.slice(1)}". Enter ".help" for help`);
}

function run(h: Handle, text: string, s: Settings): Reply | 'quit' {
  if (text.trim().startsWith('.')) return dot(h, text.trim(), s);
  const outputs: string[] = [];
  for (const stmt of split(text)) {
    try {
      const out = render(statement(h.db, stmt), s);
      if (out) outputs.push(out);
    } catch (error) {
      if (error instanceof SqlError) {
        writeBack(h);
        return { out: outputs.join('\n') || undefined, err: `Error: ${error.message}`, ok: false, code: 1 };
      }
      throw error;
    }
  }
  writeBack(h);
  return done(outputs.join('\n') || undefined);
}

export function readDb(shell: Shell, name: string): Db | undefined {
  const node = getNode(shell.root, `${shell.home}/${name}`);
  if (node?.type !== 'file') return undefined;
  try {
    return JSON.parse(node.content) as Db;
  } catch {
    return undefined;
  }
}

function sqlite3(shell: Shell, args: string[]): Reply {
  const s: Settings = { headers: false, column: false };
  const rest: string[] = [];
  for (const a of args) {
    if (a === '-header') s.headers = true;
    else if (a === '-column') s.column = true;
    else if (a === '-noheader') s.headers = false;
    else if (a === '-version') return done('3.45.1 2024-01-30 16:01:20');
    else rest.push(a);
  }
  const [name, query] = rest;
  let h: Handle;
  if (name) {
    const path = name.startsWith('/') ? name : `${shell.cwd}/${name}`;
    const node = getNode(shell.root, path);
    if (node && node.type !== 'file') return fail(`Error: unable to open database "${name}": unable to open database file`);
    let db: Db = { tables: {} };
    if (node?.type === 'file') {
      try {
        db = JSON.parse(node.content) as Db;
      } catch {
        if (node.content.trim()) return fail('Error: file is not a database');
      }
    } else {
      const parent = getNode(shell.root, path.slice(0, path.lastIndexOf('/')) || '/');
      if (parent?.type !== 'dir') return fail(`Error: unable to open database "${name}": unable to open database file`);
      (parent as DirNode).children.set(path.slice(path.lastIndexOf('/') + 1), file(JSON.stringify(db)));
    }
    h = { db, path, shell };
  } else h = { db: { tables: {} }, shell };
  if (query !== undefined) {
    const r = run(h, query, s);
    return r === 'quit' ? done() : r;
  }
  let pending = '';
  shell.session = {
    prompt: () => (pending ? '   ...> ' : 'sqlite> '),
    input: (line) => {
      const text = line.trim();
      if (!pending && !text) return done();
      if (!pending && text.startsWith('.')) {
        const r = dot(h, text, s);
        if (r === 'quit') { shell.session = undefined; return done(); }
        return r;
      }
      pending = pending ? `${pending} ${text}` : text;
      const quotes = (pending.match(/'/g) ?? []).length;
      if (!pending.trimEnd().endsWith(';') || quotes % 2) return done();
      const sql = pending;
      pending = '';
      const r = run(h, sql, s);
      return r === 'quit' ? done() : r;
    },
  };
  return done('SQLite version 3.45.1 2024-01-30 16:01:20\nEnter ".help" for usage hints.' + (name ? '' : '\nConnected to a transient in-memory database.'));
}

export const sql: Record<string, Command> = {
  sqlite3: { help: 'SQL database shell: sqlite3 file.db ["SELECT ..."]', run: ({ shell, args }) => sqlite3(shell, args) },
};
