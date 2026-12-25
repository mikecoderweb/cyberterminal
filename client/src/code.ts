// Qöllanmadagi misollarni terminal körinişida çiziş uçun: qator turi va ranglar. Taşqi kutubxonasiz.
export type Line = { kind: 'cmd' | 'code' | 'out' | 'note'; text: string };
export type Token = { type: 'comment' | 'string' | 'flag' | 'var' | 'number' | 'keyword' | 'op' | 'plain'; text: string };

const commands = new Set(
  ('pwd ls cd cat find grep which awk sed chmod chown ps top kill sudo apt apt-get useradd userdel passwd systemctl ip ping curl ss ufw whoami uname df free env ' +
    'nmap whois sherlock dig hydra use set run search exploit gobuster ffuf aws kubectl docker git nslookup netstat tcpdump ssh ssh-keygen ssh-copy-id echo bash ' +
    'file exiftool binwalk dd npm node sw_vers tail head wc dir type more findstr icacls tasklist taskkill ipconfig systeminfo iwconfig wifi-info ddos-info mitm-info attack-info tactics technique alerts mitigate certcheck arp vpn ss toptalkers sysctl ratelimit python3 sha256sum gpg ' +
    'for if then else fi done while touch mkdir cp mv rm sort uniq tar zip unzip man help export read source nc tshark john hashcat base64 strings subfinder shodan iptables').split(' '),
);
const isCommand = (line: string) => {
  const word = line.trim().split(/\s+/)[0];
  return commands.has(word) || /^[A-Z][a-z]+-[A-Z]\w+$/.test(word) || word.startsWith('./');
};
/** «Kod:», «Ism örniga yozildi:» yoki özbekça gap — bu kod emas, tuşuntiriş */
const isNote = (line: string) => {
  const s = line.trim();
  if (!s || isCommand(s)) return false;
  if (/^[^"'(){}=<>|;$[\]]+:$/.test(s)) return true;
  if (/^[^"'={}<>|;$]+:\s{2,}\S/.test(s) && /[öğşçÖĞŞÇ]/.test(s)) return true;
  return /\.$/.test(s) && /[öğşçÖĞŞÇ]/.test(s) && !/["={}<>;$]/.test(s);
};

export function parse(text: string): Line[] {
  const raw = text.split('\n');
  const terminal = raw.some((line) => isCommand(line));
  return raw.map((line) => {
    if (isNote(line)) return { kind: 'note', text: line };
    if (!terminal) return { kind: 'code', text: line };
    if (isCommand(line)) return { kind: 'cmd', text: line };
    if (!line.trim() || /^(\s|#)/.test(line)) return { kind: 'code', text: line };
    return { kind: 'out', text: line };
  });
}

/** Nusxaga faqat yoziladigan qism tuşadi: tuşuntiriş va terminal javobi emas */
export function copyable(lines: Line[]) {
  const code = lines.filter((l) => l.kind === 'cmd' || l.kind === 'code').map((l) => l.text).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return code || lines.map((l) => l.text).join('\n');
}

const pattern = /((?<=^|\s)(?:#|--(?=\s)|\/\/).*$)|("(?:\\.|[^"\\])*"|(?<![\p{L}])'(?:\\.|[^'\\])*')|((?<=\s)--?[A-Za-z][\w-]*)|(\$\{?[\w#@]+\}?)|(\b\d+(?:\.\d+)*\b)|(\b(?:SELECT|FROM|WHERE|AND|OR|ORDER|GROUP|BY|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|JOIN|ON|LIMIT|DESC|COUNT|const|let|function|return|if|then|fi|for|in|do|done|def|import|print|foreach|FROM|COPY|RUN|CMD)\b)|(\|\||&&|[|<>;=]|→)/gu;
const types = ['comment', 'string', 'flag', 'var', 'number', 'keyword', 'op'] as const;

export function tokens(line: string): Token[] {
  const out: Token[] = [];
  let at = 0;
  for (const match of line.matchAll(pattern)) {
    if (match.index > at) out.push({ type: 'plain', text: line.slice(at, match.index) });
    out.push({ type: types[match.slice(1).findIndex((g) => g !== undefined)], text: match[0] });
    at = match.index + match[0].length;
  }
  if (at < line.length) out.push({ type: 'plain', text: line.slice(at) });
  return out;
}
