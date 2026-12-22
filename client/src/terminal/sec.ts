import { done, fail, lines, locate, type Command, type Context } from './core';
import { options, read } from './unix';

/**
 * Xavfsizlik yo'nalishlari uchun buyruqlar: xeshlar (sha256sum, md5sum), parol tekshiruvi va
 * lug'at hujumi (crack, pwcheck), tr, o'quv veb-ilova (curl http://shop.local) va IP bloklash (iptables, ufw).
 * Hammasi simulyatsiya: tarmoqqa haqiqiy so'rov yuborilmaydi.
 */

// ---------- Xeshlar (sinxron, brauzerda ham serverda ham ishlaydi) ----------
const utf8 = (text: string) => [...new TextEncoder().encode(text)];
const hex = (words: number[], little: boolean) =>
  words.map((w) => [0, 8, 16, 24].map((s) => ((little ? w >>> s : w >>> (24 - s)) & 255).toString(16).padStart(2, '0')).join('')).join('');
const rotl = (x: number, n: number) => (x << n) | (x >>> (32 - n));
const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

function pad(bytes: number[], little: boolean) {
  const out = [...bytes, 0x80];
  while (out.length % 64 !== 56) out.push(0);
  const bits = bytes.length * 8;
  const high = Math.floor(bits / 2 ** 32);
  const low = bits >>> 0;
  const tail = little ? [low, high] : [high, low];
  for (const word of tail) for (const s of little ? [0, 8, 16, 24] : [24, 16, 8, 0]) out.push((word >>> s) & 255);
  return out;
}

const MD5_K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0);
const MD5_S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];

export function md5(text: string): string {
  const data = pad(utf8(text), true);
  let [a0, b0, c0, d0] = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476];
  for (let off = 0; off < data.length; off += 64) {
    const m = Array.from({ length: 16 }, (_, i) => data[off + i * 4] | (data[off + i * 4 + 1] << 8) | (data[off + i * 4 + 2] << 16) | (data[off + i * 4 + 3] << 24));
    let [a, b, c, d] = [a0, b0, c0, d0];
    for (let i = 0; i < 64; i++) {
      let f: number;
      let g: number;
      if (i < 16) { f = (b & c) | (~b & d); g = i; }
      else if (i < 32) { f = (d & b) | (~d & c); g = (5 * i + 1) % 16; }
      else if (i < 48) { f = b ^ c ^ d; g = (3 * i + 5) % 16; }
      else { f = c ^ (b | ~d); g = (7 * i) % 16; }
      const next = d;
      d = c;
      c = b;
      b = (b + rotl((a + f + MD5_K[i] + m[g]) | 0, MD5_S[(i >> 4) * 4 + (i % 4)])) | 0;
      a = next;
    }
    a0 = (a0 + a) | 0; b0 = (b0 + b) | 0; c0 = (c0 + c) | 0; d0 = (d0 + d) | 0;
  }
  return hex([a0, b0, c0, d0], true);
}

const SHA_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

export function sha256(text: string): string {
  const data = pad(utf8(text), false);
  const h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  for (let off = 0; off < data.length; off += 64) {
    const w: number[] = Array.from({ length: 16 }, (_, i) => (data[off + i * 4] << 24) | (data[off + i * 4 + 1] << 16) | (data[off + i * 4 + 2] << 8) | data[off + i * 4 + 3]);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + SHA_K[i] + w[i]) | 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    [a, b, c, d, e, f, g, hh].forEach((v, i) => (h[i] = (h[i] + v) | 0));
  }
  return hex(h, false);
}

const hashSum = (name: string, algorithm: (text: string) => string): Command => ({
  help: `${name}: print the ${name.replace('sum', '').toUpperCase()} hash of files or input`,
  run: (context) => {
    const { texts, errors } = read(context, name, context.args);
    return { out: texts.map((t) => `${algorithm(t.path === '-' && t.text && !t.text.endsWith('\n') ? `${t.text}\n` : t.text)}  ${t.path}`).join('\n') || undefined, err: errors.join('\n') || undefined, ok: !errors.length };
  },
});

// ---------- Parollar ----------
const COMMON = ['123456', 'password', '12345678', 'qwerty', '123456789', 'letmein', 'admin', 'welcome', 'iloveyou', 'abc123', 'dragon', 'monkey', 'football'];

function strength(password: string) {
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) => re.test(password)).length;
  const common = COMMON.includes(password.toLowerCase());
  let score = Math.min(password.length, 16) + classes * 3;
  if (common) score = 0;
  if (/^(.)\1+$/.test(password)) score = Math.min(score, 4);
  return { score, common, classes, label: score >= 26 ? 'strong' : score >= 17 ? 'medium' : 'weak' };
}

export const pwcheck: Command = {
  help: 'pwcheck <password>: rate a password',
  run: ({ args }) => {
    const password = args.join(' ');
    if (!password) return fail('usage: pwcheck <password>');
    const r = strength(password);
    const tips = [r.common && 'it is in the list of most common passwords', password.length < 12 && 'use 12+ characters', r.classes < 3 && 'mix upper/lower case, digits and symbols'].filter(Boolean);
    return done([`Length: ${password.length}`, `Character types: ${r.classes}/4`, `Strength: ${r.label}`, ...tips.map((tip) => `tip: ${tip}`)].join('\n'));
  },
};

/** crack hashes.txt words.txt — "user:md5" yoki "user:salt:md5" (md5(salt+parol)) qatorlari uchun lug'at hujumi */
const crack: Command = {
  help: 'crack <hashes> <wordlist>: dictionary attack on md5 hashes (simulated)',
  run: (context) => {
    const [hashes, words] = context.args;
    if (!hashes || !words) return fail('usage: crack <hashes> <wordlist>');
    const a = read(context, 'crack', [hashes]);
    const b = read(context, 'crack', [words]);
    if (a.errors.length || b.errors.length) return fail([...a.errors, ...b.errors].join('\n'));
    const list = lines(b.texts[0].text).slice(0, 5000);
    const out = lines(a.texts[0].text).map((row) => {
      const parts = row.split(':');
      const [user, salt, hash] = parts.length === 3 ? parts : [parts[0], '', parts[1]];
      const hit = list.find((word) => md5(salt + word) === hash);
      return hit === undefined ? `${user}: not found` : `${user}:${hit}`;
    });
    return done(out.join('\n'));
  },
};


// ---------- Forensika: file, xxd, strings, exiftool ----------
const bytesOf = (text: string) => [...text].map((c) => c.charCodeAt(0) & 255);
const MAGIC: [string, string][] = [
  ['\x89PNG', 'PNG image data'], ['\xff\xd8\xff', 'JPEG image data'], ['MZ', 'PE32 executable (Windows)'], ['\x7fELF', 'ELF 64-bit LSB executable'],
  ['PK\x03\x04', 'Zip archive data'], ['%PDF', 'PDF document'], ['GIF8', 'GIF image data'],
];
const kindOf = (text: string) => MAGIC.find(([magic]) => text.startsWith(magic))?.[1] ?? (/^[\x09\x0a\x0d\x20-\x7e]*$/.test(text) ? 'ASCII text' : 'data');

function perFile(name: string, make: (path: string, text: string) => string): Command {
  return {
    help: '',
    run: (context) => {
      const { texts, errors } = read(context, name, context.args.filter((a) => !a.startsWith('-')));
      return { out: texts.map((t) => make(t.path, t.text)).join('\n') || undefined, err: errors.join('\n') || undefined, ok: !errors.length };
    },
  };
}

const file: Command = { ...perFile('file', (path, text) => `${path}: ${kindOf(text)}`), help: 'file: detect the real type of a file by its first bytes (not by its name)' };

const xxd: Command = {
  help: 'xxd: hex dump of a file (first 64 bytes)',
  run: (context) => {
    const { texts, errors } = read(context, 'xxd', context.args.filter((a) => !a.startsWith('-')));
    const dump = texts.flatMap((t) => {
      const bytes = bytesOf(t.text).slice(0, 64);
      const rows: string[] = [];
      for (let i = 0; i < bytes.length; i += 16) {
        const row = bytes.slice(i, i + 16);
        const hexes = row.map((b) => b.toString(16).padStart(2, '0'));
        const pairs = Array.from({ length: 8 }, (_, k) => (hexes[k * 2] ?? '') + (hexes[k * 2 + 1] ?? '')).join(' ');
        rows.push(`${i.toString(16).padStart(8, '0')}: ${pairs.padEnd(39)}  ${row.map((b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : '.')).join('')}`);
      }
      return rows;
    });
    return { out: dump.join('\n') || undefined, err: errors.join('\n') || undefined, ok: !errors.length };
  },
};

const strings: Command = {
  help: 'strings: print the readable text hidden inside binary files',
  run: (context) => {
    const { texts, errors } = read(context, 'strings', context.args.filter((a) => !a.startsWith('-')));
    const found = texts.flatMap((t) => t.text.match(/[\x20-\x7e]{4,}/g) ?? []);
    return { out: found.join('\n') || undefined, err: errors.join('\n') || undefined, ok: !errors.length };
  },
};

/** Fayl ichidagi "EXIF:kalit=qiymat" qatorlari metama'lumot sifatida o'qiladi */
const exiftool: Command = {
  help: 'exiftool: read the metadata (author, camera, GPS) stored inside a file',
  run: (context) => {
    const { texts, errors } = read(context, 'exiftool', context.args.filter((a) => !a.startsWith('-')));
    const out = texts.map((t) => {
      const rows = [`File Name                       : ${t.path}`, `File Type                       : ${kindOf(t.text).replace(/ image data| document/, '')}`];
      for (const m of t.text.matchAll(/EXIF:([^=\n]+)=([^\n]*)/g)) rows.push(`${m[1].padEnd(31)}: ${m[2]}`);
      return rows.join('\n');
    });
    return { out: out.join('\n') || undefined, err: errors.join('\n') || undefined, ok: !errors.length };
  },
};

export const forensics: Record<string, Command> = { file, xxd, strings, exiftool };

// ---------- tr ----------
const expand = (set: string) => set.replace(/(.)-(.)/g, (_, from: string, to: string) => {
  let out = '';
  for (let c = from.charCodeAt(0); c <= to.charCodeAt(0); c++) out += String.fromCharCode(c);
  return out;
});

const tr: Command = {
  help: 'tr [-d] SET1 [SET2]: translate or delete characters from input',
  run: ({ args, stdin }) => {
    const { error, flags, rest } = options('tr', args, 'd');
    if (error) return error;
    const [one, two] = rest.map(expand);
    if (!one) return fail('tr: missing operand');
    const text = stdin ?? '';
    if (flags.has('d')) return done([...text].filter((c) => !one.includes(c)).join('').replace(/\n$/, '') || undefined);
    if (two === undefined) return fail(`tr: missing operand after '${rest[0]}'`);
    const out = [...text].map((c) => {
      const i = one.indexOf(c);
      return i < 0 ? c : two[Math.min(i, two.length - 1)];
    }).join('');
    return done(out.replace(/\n$/, ''));
  },
};

export const crypto: Record<string, Command> = {
  sha256sum: hashSum('sha256sum', sha256),
  md5sum: hashSum('md5sum', md5),
  pwcheck,
  crack,
  tr,
};

// ---------- O'quv veb-ilova ----------
type Request = { host: string; path: string; query: Record<string, string>; method: string; headers: Record<string, string> };
const FLAGS = { robots: 'CT{r0b0ts_l34k}', sqli: 'CT{sql_1nj3ct_0wn3d}', idor: 'CT{1d0r_f0und}' };
const PRODUCTS = ['phone', 'laptop', 'headphones', 'keyboard', 'monitor'];
const USERS: Record<string, string> = { admin: 's3cret!', ann: 'ann123' };
const ORDERS = [
  { id: 1, owner: 'ann', item: 'phone' }, { id: 2, owner: 'ann', item: 'keyboard' }, { id: 3, owner: 'bob', item: 'monitor' },
  { id: 4, owner: 'bob', item: 'laptop' }, { id: 5, owner: 'ann', item: 'headphones' }, { id: 6, owner: 'carl', item: 'phone' },
  { id: 7, owner: 'admin', item: 'server-rack', note: FLAGS.idor }, { id: 8, owner: 'carl', item: 'monitor' },
];

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function respond(req: Request): { status: number; body: string; type: string } {
  const safe = req.host === 'safe.local';
  const html = (body: string, status = 200) => ({ status, body, type: 'text/html' });
  const json = (value: unknown, status = 200) => ({ status, body: JSON.stringify(value), type: 'application/json' });
  const { path, query } = req;
  if (path === '/') return html('<h1>Cyber Shop</h1>\n<a href="/search?q=phone">search</a> <a href="/login">login</a>');
  if (path === '/robots.txt') return { status: 200, type: 'text/plain', body: 'User-agent: *\nDisallow: /admin-backup\n' };
  if (path === '/admin-backup') return safe ? html('403 Forbidden', 403) : html(`<pre>backup.sql dump\nadmin token: ${FLAGS.robots}</pre>`);
  if (path === '/search') {
    const q = query.q ?? '';
    const shown = safe ? escapeHtml(q) : q;
    const found = PRODUCTS.filter((p) => q && p.includes(q.toLowerCase()));
    return html(`<h2>Results for: ${shown}</h2>\n<ul>${found.map((p) => `<li>${p}</li>`).join('')}</ul>`);
  }
  if (path === '/login') {
    const user = query.user ?? '';
    const pass = query.pass ?? '';
    if (!user && !pass) return html('<form>user, pass (GET /login?user=..&pass=..)</form>');
    if (safe) {
      const ok = Object.hasOwn(USERS, user) && USERS[user] === pass;
      return html(`Query: SELECT * FROM users WHERE name=? AND pass=? (parameters are bound)\n${ok ? `Welcome, ${escapeHtml(user)}!` : 'Login failed'}`, ok ? 200 : 401);
    }
    const sql = `SELECT * FROM users WHERE name='${user}' AND pass='${pass}'`;
    let who: string | undefined;
    if (!/'/.test(user + pass)) who = Object.hasOwn(USERS, user) && USERS[user] === pass ? user : undefined;
    else if (/'\s*or\s*('?1'?\s*=\s*'?1|'a'\s*=\s*'a)/i.test(user + pass) || /\bor\s+1\s*=\s*1/i.test(user + pass)) who = 'admin';
    else {
      const comment = /^(\w+)'\s*(--|#)/.exec(user);
      if (comment && Object.hasOwn(USERS, comment[1])) who = comment[1];
      else return html(`Query: ${sql}\nError: SQL syntax error near '${(user + pass).slice(0, 20)}'`, 500);
    }
    if (!who) return html(`Query: ${sql}\nLogin failed`, 401);
    return html(`Query: ${sql}\nWelcome, ${who}!${who === 'admin' ? ` Secret: ${FLAGS.sqli}` : ''}`);
  }
  const order = /^\/api\/orders\/(\d+)$/.exec(path);
  if (order) {
    const found = ORDERS.find((o) => o.id === Number(order[1]));
    const token = /^Bearer (\w+)$/.exec(req.headers.authorization ?? '')?.[1];
    if (!token) return json({ error: 'missing token' }, 401);
    if (!found) return json({ error: 'not found' }, 404);
    if (safe && found.owner !== token) return json({ error: 'forbidden: not your order' }, 403);
    return json(found);
  }
  return html('404 Not Found', 404);
}

const STATUS: Record<number, string> = { 200: 'OK', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 500: 'Internal Server Error' };

function curl(original: Command | undefined): Command {
  return {
    help: 'transfer a URL: curl [-i|-I] [-H header] http://shop.local/path (training site, simulated)',
    run: (context: Context) => {
      const args = [...context.args];
      const headers: Record<string, string> = {};
      let showHeaders = false;
      let headOnly = false;
      let url = '';
      for (let i = 0; i < args.length; i++) {
        const a = args[i];
        if (a === '-i') showHeaders = true;
        else if (a === '-I') headOnly = showHeaders = true;
        else if (a === '-s' || a === '-S' || a === '-sS') continue;
        else if (a === '-H') {
          const [key, ...value] = (args[++i] ?? '').split(':');
          if (key) headers[key.trim().toLowerCase()] = value.join(':').trim();
        } else if (!a.startsWith('-')) url = a;
      }
      if (!url) return fail('curl: try \'curl --help\' for more information');
      const match = /^(https?):\/\/([^/?#:]+)(?::\d+)?([^?#]*)(?:\?([^#]*))?/.exec(url);
      if (!match) return original ? original.run(context) : fail(`curl: (3) URL rejected: Malformed input to a URL function`);
      const host = match[2].toLowerCase();
      if (host !== 'shop.local' && host !== 'safe.local') return original ? original.run(context) : fail(`curl: (6) Could not resolve host: ${host}`);
      const query: Record<string, string> = {};
      for (const pair of (match[4] ?? '').split('&').filter(Boolean)) {
        const [k, ...v] = pair.split('=');
        try {
          query[decodeURIComponent(k)] = decodeURIComponent(v.join('=').replace(/\+/g, ' '));
        } catch {
          return fail('curl: (3) URL using bad/illegal format or missing URL');
        }
      }
      const res = respond({ host, path: match[3] || '/', query, method: 'GET', headers });
      const secure = host === 'safe.local';
      const head = [
        `HTTP/1.1 ${res.status} ${STATUS[res.status] ?? ''}`.trim(),
        `Server: ${secure ? 'nginx' : 'Apache/2.2.8 (Ubuntu)'}`,
        `Content-Type: ${res.type}`,
        ...(secure ? ['Content-Security-Policy: default-src \'self\'', 'X-Frame-Options: DENY', 'Strict-Transport-Security: max-age=31536000'] : []),
      ];
      if (headOnly) return done(head.join('\n'));
      return done((showHeaders ? `${head.join('\n')}\n\n` : '') + res.body);
    },
  };
}

export const web = (original: Command | undefined): Record<string, Command> => ({ curl: curl(original) });

// ---------- IP bloklash (SOC) ----------
const ip = /^\d{1,3}(\.\d{1,3}){3}$/;

export const firewall = (base: Record<string, Command>): Record<string, Command> => ({
  iptables: {
    help: 'packet filter (sudo): iptables -A INPUT -s IP -j DROP | iptables -L',
    run: (context) => {
      if (!context.root) return fail('iptables: Permission denied (you must be root; try sudo)');
      const { args, shell } = context;
      if (args[0] === '-L') {
        const rules = shell.firewall.rules.filter((r) => ip.test(r.split(' ')[0]));
        return done(['Chain INPUT (policy ACCEPT)', 'target     prot opt source', ...rules.map((r) => `${r.endsWith('DENY') ? 'DROP' : 'ACCEPT'}       all  --  ${r.split(' ')[0]}`), 'Chain FORWARD (policy ACCEPT)', 'Chain OUTPUT (policy ACCEPT)'].join('\n'));
      }
      const source = args[args.indexOf('-s') + 1];
      const target = args[args.indexOf('-j') + 1];
      if (args[0] === '-A' && args[1] === 'INPUT' && args.includes('-s') && args.includes('-j') && ip.test(source ?? '') && (target === 'DROP' || target === 'ACCEPT')) {
        shell.firewall.rules = [...shell.firewall.rules.filter((r) => r.split(' ')[0] !== source), `${source} ${target === 'DROP' ? 'DENY' : 'ALLOW'}`];
        return done();
      }
      return fail('iptables: usage: iptables -A INPUT -s <ip> -j DROP   or   iptables -L');
    },
  },
  ufw: {
    help: 'firewall (sudo): ufw deny from IP | ufw limit 22/tcp | ufw status',
    run: (context) => {
      const { args, shell } = context;
      if (args[0] === 'deny' && args[1] === 'from' && ip.test(args[2] ?? '')) {
        if (!context.root) return fail('ERROR: you need to be root to run this script');
        shell.firewall.enabled = true;
        shell.firewall.rules = [...shell.firewall.rules.filter((r) => r.split(' ')[0] !== args[2]), `${args[2]} DENY`];
        return done(`Rule added`);
      }
      if (args[0] === 'limit' && /^\d+(\/(tcp|udp))?$/.test(args[1] ?? '')) {
        if (!context.root) return fail('ERROR: you need to be root to run this script');
        shell.firewall.enabled = true;
        shell.firewall.rules = [...shell.firewall.rules.filter((r) => r.split(' ')[0] !== args[1]), `${args[1]} LIMIT`];
        return done('Rule added (more than 6 connections in 30 seconds are denied)');
      }
      return base.ufw.run(context);
    },
  },
});
