import { fail, lines, locate, writeFile, type Command } from './core';
import { options, read, reply } from './unix';

/**
 * Regex yo'nalishi uchun grep va sed: haqiqiy muntazam ifodalar (BRE/ERE/-P).
 * Brauzer va server qotib qolmasligi uchun uzun va "ichma-ich takrorlanuvchi" andozalar rad etiladi.
 */
type Mode = 'bre' | 'ere' | 'pcre';
const CLASSES: Record<string, string> = { alpha: 'a-zA-Z', digit: '0-9', alnum: 'a-zA-Z0-9', upper: 'A-Z', lower: 'a-z', space: '\\s', blank: ' \\t', punct: '!-\\/:-@\\[-`{-~', xdigit: '0-9a-fA-F' };

class RegexError extends Error {}

function translate(pattern: string, mode: Mode): string {
  if (pattern.length > 200) throw new RegexError('regular expression is too long for the simulator');
  if (/\([^()]*[+*][^()]*\)[+*{]|\\\([^()]*[+*][^()]*\\\)[+*]/.test(pattern)) throw new RegexError('regular expression is too complex for the simulator');
  let out = '';
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (c === '\\') {
      const n = pattern[++i];
      if (n === undefined) throw new RegexError('Trailing backslash');
      if (mode === 'bre' && '(){}|+?'.includes(n)) out += n;
      else if (n === '<' || n === '>') out += '\\b';
      else if (/[wWsSbB]/.test(n) || /[1-9]/.test(n)) out += `\\${n}`;
      else if (/[dD]/.test(n)) out += mode === 'pcre' ? `\\${n}` : n;
      else if (/[A-Za-z]/.test(n)) out += mode === 'pcre' && /[tnr]/.test(n) ? `\\${n}` : n;
      else out += `\\${n}`;
    } else if (c === '[') {
      let j = i + 1;
      let body = '';
      if (pattern[j] === '^') { body += '^'; j++; }
      if (pattern[j] === ']') { body += '\\]'; j++; }
      for (; j < pattern.length && pattern[j] !== ']'; j++) {
        const cls = /^\[:(\w+):\]/.exec(pattern.slice(j));
        if (cls) {
          if (!CLASSES[cls[1]]) throw new RegexError('Unmatched [, [^, [:, [., or [=');
          body += CLASSES[cls[1]];
          j += cls[0].length - 1;
        } else if (pattern[j] === '\\' && mode !== 'pcre') body += '\\\\';
        else if (pattern[j] === '[') body += '\\[';
        else body += pattern[j];
      }
      if (j >= pattern.length) throw new RegexError('Unmatched [, [^, [:, [., or [=');
      out += `[${body}]`;
      i = j;
    } else if (mode === 'bre' && '(){}|+?'.includes(c)) out += `\\${c}`;
    else out += c;
  }
  return out;
}

function compile(pattern: string, mode: Mode, flags: string): RegExp {
  try {
    return new RegExp(translate(pattern, mode), flags);
  } catch (error) {
    if (error instanceof RegexError) throw error;
    throw new RegexError(/\(/.test(pattern) ? 'Unmatched ( or \\(' : 'Invalid regular expression');
  }
}

const grepRun = (name: string, forceEre: boolean): Command['run'] => (context) => {
  const { error, flags, values, rest } = options(name, context.args, 'ivncowxEPFhHlq', 'e');
  if (error) return error;
  const patterns = values.e !== undefined ? [values.e] : rest.splice(0, 1);
  if (!patterns.length) return fail(`usage: ${name} [-EPivncowx] pattern [file ...]`);
  const mode: Mode = flags.has('P') ? 'pcre' : forceEre || flags.has('E') ? 'ere' : 'bre';
  let source: string;
  try {
    source = flags.has('F') ? patterns[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : translate(patterns[0], mode);
    if (flags.has('w')) source = `(?<!\\w)(?:${source})(?!\\w)`;
    if (flags.has('x')) source = `^(?:${source})$`;
  } catch (e) {
    return fail(`${name}: ${(e as Error).message}`);
  }
  let re: RegExp;
  try {
    re = new RegExp(source, flags.has('i') ? 'gi' : 'g');
  } catch {
    return fail(`${name}: ${/\(/.test(patterns[0]) ? 'Unmatched ( or \\(' : 'Invalid regular expression'}`);
  }
  const { texts, errors } = read(context, name, rest);
  const out: string[] = [];
  let found = false;
  const prefixed = (flags.has('H') || rest.length > 1) && !flags.has('h');
  for (const { path, text } of texts) {
    let count = 0;
    const prefix = prefixed ? `${path}:` : '';
    for (const [i, line] of lines(text).entries()) {
      re.lastIndex = 0;
      const hit = re.test(line) !== flags.has('v');
      if (!hit) continue;
      count++;
      found = true;
      if (flags.has('c') || flags.has('l') || flags.has('q')) continue;
      const number = flags.has('n') ? `${i + 1}:` : '';
      if (flags.has('o') && !flags.has('v')) {
        re.lastIndex = 0;
        for (const m of line.matchAll(re)) if (m[0]) out.push(`${prefix}${number}${m[0]}`);
      } else out.push(`${prefix}${number}${line}`);
    }
    if (flags.has('c')) out.push(`${prefix}${count}`);
    if (flags.has('l') && count) out.push(path);
  }
  return flags.has('q') ? { ok: found && !errors.length } : reply(out, errors, found && !errors.length);
};

/** s/ifoda/almashtirish/bayroqlar: ajratuvchi har qanday belgi bo'lishi mumkin */
function splitSubstitute(body: string): { re: string; rep: string; flags: string } | undefined {
  const d = body[0];
  const parts: string[] = [];
  let cur = '';
  for (let i = 1; i < body.length; i++) {
    if (body[i] === '\\' && i + 1 < body.length) {
      cur += body[i + 1] === d ? d : `\\${body[i + 1]}`;
      i++;
    } else if (body[i] === d && parts.length < 2) {
      parts.push(cur);
      cur = '';
    } else cur += body[i];
  }
  parts.push(cur);
  return parts.length === 3 ? { re: parts[0], rep: parts[1], flags: parts[2] } : undefined;
}

const sedRun: Command['run'] = (context) => {
  const { error, flags, values, rest } = options('sed', context.args, 'nEirs', 'e');
  if (error) return error;
  const script = values.e ?? rest.shift();
  if (script === undefined) return fail('usage: sed [-nEi] script [file ...]');
  const m = /^(?:(\d+)|\/((?:[^/\\]|\\.)*)\/)?\s*([sdp])(.*)$/s.exec(script.trim());
  if (!m) return fail(`sed: -e expression #1, char 1: unknown command: \`${script[0] ?? ''}'`);
  const [, lineNo, addrRe, cmd, body] = m;
  const mode: Mode = flags.has('E') || flags.has('r') ? 'ere' : 'bre';
  let address: RegExp | undefined;
  let substitute: { re: RegExp; rep: string; global: boolean; print: boolean } | undefined;
  try {
    if (addrRe !== undefined) address = compile(addrRe, mode, '');
    if (cmd === 's') {
      const parts = splitSubstitute(body);
      if (!parts || !/^[gIip]*$/.test(parts.flags)) return fail("sed: -e expression #1, char 0: unterminated `s' command");
      const rep = parts.rep.replace(/\$/g, '$$$$').replace(/\\([1-9])/g, '$$$1').replace(/(?<!\\)&/g, '$$&').replace(/\\&/g, '&');
      substitute = { re: compile(parts.re, mode, parts.flags.match(/[Ii]/) ? 'gi' : 'g'), rep, global: parts.flags.includes('g'), print: parts.flags.includes('p') };
    }
  } catch (e) {
    return fail(`sed: -e expression #1: ${(e as Error).message}`);
  }
  const edit = (all: string[]) =>
    all.flatMap((line, i) => {
      const selected = lineNo ? i + 1 === Number(lineNo) : address ? ((address.lastIndex = 0), address.test(line)) : true;
      if (!selected) return flags.has('n') ? [] : [line];
      if (cmd === 'd') return [];
      if (cmd === 'p') return flags.has('n') ? [line] : [line, line];
      const s = substitute!;
      s.re.lastIndex = 0;
      const changed = s.global ? line.replace(s.re, s.rep) : line.replace(new RegExp(s.re.source, s.re.flags.replace('g', '')), s.rep);
      if (flags.has('n')) return s.print && changed !== line ? [changed] : [];
      return s.print && changed !== line ? [changed, changed] : [changed];
    });
  if (flags.has('i')) {
    if (!rest.length) return fail('sed: no input files');
    const errors: string[] = [];
    for (const path of rest) {
      const { node } = locate(context.shell, path);
      if (node?.type !== 'file') {
        errors.push(`sed: can't read ${path}: No such file or directory`);
        continue;
      }
      const result = edit(lines(node.content));
      if (!writeFile(context.shell, path, result.length ? result.join('\n') + '\n' : '', false, context.root)) errors.push(`sed: ${path}: Permission denied`);
    }
    return reply([], errors);
  }
  const { texts, errors } = read(context, 'sed', rest);
  return reply(edit(texts.flatMap((t) => lines(t.text))), errors);
};

export const rx: Record<string, Command> = {
  grep: { help: 'search with regex: grep [-EPiovncwx] pattern file', run: grepRun('grep', false) },
  egrep: { help: 'grep -E', run: grepRun('egrep', true) },
  sed: { help: "edit with regex: sed -E 's/(a)(b)/\\2\\1/g' file, -n, -i", run: sedRun },
};
