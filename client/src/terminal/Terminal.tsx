import { FitAddon } from '@xterm/addon-fit';
import { Terminal as XTerm } from '@xterm/xterm';
import '@xterm/xterm/css/xterm.css';
import { useEffect, useRef, type CSSProperties } from 'react';
import { track } from '../funnel';
import { play } from '../sound';
import { isWindows } from './core';
import { complete, execute, promptText, type OS, type Result, type Shell } from './shell';

type Props = {
  shell: Shell;
  welcome: string;
  onCommand: (line: string, result: Result) => string | void;
  /** Bo'sh qatorda Enter bosilganda; true qaytarsa terminal boshqa vazifaga almashadi */
  onEmptyEnter: () => boolean;
  /** Bosh sahifadagi kichik terminal: sahifani o'ziga tortmaydi va pastroq */
  compact?: boolean;
  /** Tashqaridan terminalga matn yoki tugma yuborish uchun (masalan, "buyruqni qo'yish" tugmasi) */
  inject?: { current: ((text: string) => void) | null };
};

const looks: Record<OS, { title: string; background: string; foreground: string; cursor: string; banner: string }> = {
  mitm: { title: 'agent@cyber: ~ (mitm defence)', background: '#140a12', foreground: '#ffe6f2', cursor: '#f472b6', banner: 'MITM defence lab (simulated): mitm-info, arp, certcheck, vpn' },
  mitre: { title: 'agent@cyber: ~ (att&ck)', background: '#140b0b', foreground: '#ffeaea', cursor: '#f87171', banner: 'ATT&CK reference lab (v20.2): attack-info, tactics, technique, alerts, mitigate' },
  ddos: { title: 'agent@cyber: ~ (ddos defence)', background: '#140c08', foreground: '#ffe9df', cursor: '#ff7849', banner: 'DDoS defence lab (simulated): ddos-info, ss, toptalkers, sysctl, ratelimit' },
  wifi: { title: 'agent@cyber: ~ (wifi security)', background: '#070e18', foreground: '#dceaff', cursor: '#5ab0ff', banner: 'Wi-Fi security lab (simulated): iwconfig, iwlist, pwcheck, wifi-info\n' },
  core: { title: 'analyst@core: ~ (evidence)', background: '#070b07', foreground: '#e4f5e4', cursor: '#9fef00', banner: 'Cyber Core lab (simulated): ls, cat, grep, sha256sum\n' },
  arsenal: { title: 'agent@cyber: ~ (arsenal)', background: '#120b04', foreground: '#ffe9d1', cursor: '#ff9f43', banner: 'Security arsenal (simulated): ipconfig, hydra, sherlock, phoneinfoga\n' },
  machine: { title: 'agent@cyber: ~ (target 10.10.10.5)', background: '#04070a', foreground: '#e4ebf9', cursor: '#9fef00', banner: 'Target machine "Falcon" (simulated): ping, nmap, curl, gobuster, ssh\n' },
  appsec: { title: 'agent@cyber: ~/app (audit)', background: '#030605', foreground: '#e8eef7', cursor: '#ff5d73', banner: 'App security lab (simulated): ls, cat, grep, sed\n' },
  linux: { title: 'agent@cyber: ~', background: '#030605', foreground: '#d8f5e6', cursor: '#ffb547', banner: 'Linux cyber 6.8.0-kali x86_64\n' },
  macos: { title: 'agent — -zsh — 80×24', background: '#1e1e1e', foreground: '#f2f2f2', cursor: '#cbd5e1', banner: 'Last login: Sat Dec  5 21:45:02 on ttys000\n' },
  windows: { title: 'Command Prompt', background: '#0c0c0c', foreground: '#cccccc', cursor: '#cccccc', banner: 'Microsoft Windows [Version 10.0.26100.1]\n(c) Microsoft Corporation. All rights reserved.\n' },
  soc: { title: 'analyst@soc: ~ (logs)', background: '#10160a', foreground: '#ecf6d9', cursor: '#84cc16', banner: 'SOC log lab (simulated): grep, awk, sort, uniq, iptables\n' },
  web: { title: 'agent@cyber: ~ (web lab)', background: '#1a0e1c', foreground: '#f8e7fb', cursor: '#e879f9', banner: 'Web security lab (simulated): curl http://shop.local\n' },
  forensics: { title: 'analyst@forensics: ~ (evidence)', background: '#0f1417', foreground: '#e4eef2', cursor: '#22d3ee', banner: 'Forensics lab (simulated): file, xxd, strings, exiftool\n' },
  python: { title: "agent@py: ~ (python)", background: '#0a1220', foreground: '#dbe7fb', cursor: '#3b82f6', banner: "Python lab (simulated): python3 -c \"...\" or python3 script.py\n" },
  netbasics: { title: 'agent@cyber: ~ (network)', background: '#06170f', foreground: '#d9f7e8', cursor: '#34d399', banner: 'Networking lab (simulated): ip a, ping, dig, ss\n' },
  k8s: { title: 'agent@cyber: ~ (kubernetes)', background: '#0d0f1f', foreground: '#e2e5fb', cursor: '#818cf8', banner: 'Kubernetes lab (simulated): kubectl get pods\n' },
  npm: { title: 'agent@cyber: ~ (node)', background: '#170c0c', foreground: '#fbe3e3', cursor: '#f87171', banner: 'Node.js lab (simulated): node -v, npm init -y\n' },
  osint: { title: 'agent@cyber: ~ (osint)', background: '#0d1016', foreground: '#e6ebf2', cursor: '#38bdf8', banner: 'OSINT lab (simulated, practice targets only)\n' },
  webfuzz: { title: 'agent@cyber: ~ (webfuzz)', background: '#0d1016', foreground: '#e6ebf2', cursor: '#a3e635', banner: 'Web Fuzzing lab (simulated, practice targets only)\n' },
  hydra: { title: 'agent@cyber: ~ (hydra)', background: '#0d1016', foreground: '#e6ebf2', cursor: '#fb7185', banner: 'Hydra & Passwords lab (simulated, practice targets only)\n' },
  burp: { title: 'agent@cyber: ~ (burp)', background: '#0d1016', foreground: '#e6ebf2', cursor: '#fb923c', banner: 'Burp Suite lab (simulated, practice targets only)\n' },
  owasp: { title: 'agent@cyber: ~ (owasp)', background: '#0d1016', foreground: '#e6ebf2', cursor: '#c084fc', banner: 'OWASP Top 10 lab (simulated, practice targets only)\n' },
  wazuh: { title: 'agent@cyber: ~ (wazuh)', background: '#0d1016', foreground: '#e6ebf2', cursor: '#2dd4bf', banner: 'Wazuh SIEM lab (simulated, practice targets only)\n' },
  metasploit: { title: 'msfconsole', background: '#0d1016', foreground: '#e6ebf2', cursor: '#60a5fa', banner: 'Metasploit lab (simulated, practice targets only)\n' },
  cloud: { title: "auditor@aws: ~ (cloud lab)", background: '#1a1305', foreground: '#fdf0cf', cursor: '#f59e0b', banner: "Cloud security lab (simulated AWS): aws s3, iam, ec2\n" },
  ir: { title: "responder@srv: ~ (incident response)", background: '#1a0b0b', foreground: '#fde4e4', cursor: '#ef4444', banner: "Incident response lab (simulated): ps, grep, kill, ufw, rm\n" },
  netdef: { title: "analyst@net: ~ (network defence)", background: '#06161a', foreground: '#d8f6fb', cursor: '#06b6d4', banner: "Network defence lab (simulated): tshark, ufw, iptables\n" },
  hardening: { title: "admin@server: ~ (hardening)", background: '#1a1008', foreground: '#fdecd8', cursor: '#f97316', banner: "Linux hardening lab (simulated): sshd_config, chmod, ufw, systemctl\n" },
  crypto: { title: 'agent@cyber: ~ (crypto)', background: '#1a1608', foreground: '#fdf3d0', cursor: '#fbbf24', banner: 'Cryptography lab (simulated): sha256sum, md5sum, crack, pwcheck\n' },
  ssh: { title: 'agent@cyber: ~ (ssh)', background: '#0a1716', foreground: '#dff7f3', cursor: '#2dd4bf', banner: 'SSH lab (simulated): ssh, ssh-keygen, scp\n' },
  regex: { title: 'agent@cyber: ~ (regex)', background: '#16140a', foreground: '#fdf6d3', cursor: '#facc15', banner: 'Regex sandbox (simulated): grep, sed\n' },
  sql: { title: 'agent@cyber: ~ (sqlite)', background: '#120f1c', foreground: '#ece8fa', cursor: '#a78bfa', banner: 'SQL sandbox (simulated): sqlite3 shop.db\n' },
  nmap: { title: 'agent@cyber: ~ (network lab)', background: '#170d12', foreground: '#fbe8ee', cursor: '#f43f5e', banner: 'Network lab (simulated): nmap, nc, ping, tshark\n' },
  docker: { title: 'agent@cyber: ~ (docker)', background: '#0c1520', foreground: '#e2eefc', cursor: '#38bdf8', banner: 'Docker sandbox (simulated)\n' },
  bash: { title: 'agent@cyber: ~/scripts (bash)', background: '#0e1511', foreground: '#e3f1e8', cursor: '#4ade80', banner: 'Bash scripting sandbox (simulated)\n' },
  git: { title: 'agent@cyber: ~/project (git)', background: '#14110f', foreground: '#f1e9e2', cursor: '#fb923c', banner: 'Git practice sandbox (simulated)\n' },
  powershell: { title: 'Windows PowerShell', background: '#012456', foreground: '#eeedf0', cursor: '#fedb4c', banner: 'Windows PowerShell (simulated)\nCopyright (C) Microsoft Corporation. All rights reserved.\n' },
};

/** [yozuv, terminalga yuboriladigan belgi/ketma-ketlik] */
const QUICK: [string, string][] = [
  // Enter birinçi: telefonda qatorni surmasdan körinsin
  ['Enter', '\r'], ['Tab', '\t'], ['Ctrl+C', '\x03'], ['↑', '\x1b[A'], ['↓', '\x1b[B'], ['←', '\x1b[D'], ['→', '\x1b[C'],
  ['|', '|'], ['/', '/'], ['-', '-'], ['~', '~'], ['.', '.'], ['*', '*'], ['>', '>'], ['"', '"'],
];

export default function Terminal({ shell, welcome, onCommand, onEmptyEnter, compact, inject }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const handler = useRef(onCommand);
  handler.current = onCommand;
  const emptyEnter = useRef(onEmptyEnter);
  emptyEnter.current = onEmptyEnter;
  // Til almashganda terminal qayta ochilmasligi uchun welcome effect'ga bog'lanmaydi
  const greeting = useRef(welcome);
  greeting.current = welcome;
  const look = looks[shell.os];

  useEffect(() => {
    const term = new XTerm({
      cursorBlink: true,
      cursorStyle: isWindows(shell.os) ? 'underline' : 'block',
      fontFamily: '"JetBrains Mono", monospace',
      // Telefonda uzunroq qator sig'ishi uchun kichikroq shrift
      fontSize: window.innerWidth < 640 ? 13 : 15,
      scrollback: 2000,
      theme: {
        background: isWindows(shell.os) ? look.background : 'rgba(0,0,0,0)', foreground: look.foreground, cursor: look.cursor, cursorAccent: '#05080f', selectionBackground: '#3b4a75',
        black: '#1a2233', red: '#ff6b7a', green: '#4af0a0', yellow: '#ffd166', blue: '#6aa8ff', magenta: '#c792ea', cyan: '#5ee6e6', white: '#d6deeb',
        brightBlack: '#8a9bb8', brightRed: '#ff8b96', brightGreen: '#7dffc0', brightYellow: '#ffe08a', brightBlue: '#8fc1ff', brightMagenta: '#ddb3f8', brightCyan: '#8ff5f5', brightWhite: '#ffffff',
      },
      allowTransparency: true,
      lineHeight: 1.2,
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(box.current!);
    fit.fit();
    const observer = new ResizeObserver(() => fit.fit());
    observer.observe(box.current!);

    let line = '';
    let pos = 0;
    let cursorRow = 0; // kursor prompt boshlanganidan necha qator pastda
    let cursor = shell.history.length;
    const write = (text: string) => text && term.write(text.replace(/\n/g, '\r\n') + '\r\n');

    /** Prompt va qatorni qayta chizib, kursorni kerakli joyga qo'yadi */
    const draw = () => {
      const prompt = promptText(shell);
      const width = prompt.replace(/\x1b\[[\d;]*m/g, '').length;
      const cols = term.cols;
      const end = width + line.length;
      let output = `${cursorRow ? `\x1b[${cursorRow}A` : ''}\r\x1b[J${prompt}${line}`;
      if (end % cols === 0) output += '\r\n';
      const target = width + pos;
      const up = Math.floor(end / cols) - Math.floor(target / cols);
      cursorRow = Math.floor(target / cols);
      output += `${up ? `\x1b[${up}A` : ''}\r${target % cols ? `\x1b[${target % cols}C` : ''}`;
      term.write(output);
    };
    const set = (next: string, at = next.length) => {
      line = next;
      pos = at;
      draw();
    };
    const fresh = () => {
      cursorRow = 0;
      set('');
    };
    // term.reset() navbatni chetlab o'tadi, shuning uchun escape ketma-ketligi ishlatiladi
    const clear = () => term.write('\x1bc');

    const run = () => {
      const typed = line;
      if (!typed.trim() && !shell.session && emptyEnter.current()) return;
      set(typed);
      term.write('\r\n');
      if (typed.trim()) track('command');
      const result = execute(shell, typed);
      cursor = shell.history.length;
      if (result.clear) clear();
      write(result.output);
      const note = typed.trim() && !result.more && handler.current(result.command ?? typed.trim(), result);
      if (note) write(`\x1b[1;32m${note}\x1b[0m`);
      fresh();
    };

    const insert = (text: string) => set(line.slice(0, pos) + text + line.slice(pos), pos + text.length);

    // nano/vim tugmalari: yozilayotgan qator avval qo'shiladi, keyin tugma buyrug'i yuboriladi
    const control = (name: string) => () => {
      if (!shell.session) return;
      if (line) run();
      set(name);
      run();
    };

    const keys: Record<string, () => void> = {
      '\x0f': control('^O'),
      '\x18': control('^X'),
      '\x0b': control('^K'),
      '\x1b': control('<Esc>'),
      '\r': run,
      '\x7f': () => pos && set(line.slice(0, pos - 1) + line.slice(pos), pos - 1),
      '\x1b[3~': () => set(line.slice(0, pos) + line.slice(pos + 1), pos),
      '\x1b[D': () => pos && set(line, pos - 1),
      '\x1b[C': () => pos < line.length && set(line, pos + 1),
      '\x1b[H': () => set(line, 0),
      '\x01': () => set(line, 0),
      '\x1b[F': () => set(line),
      '\x05': () => set(line),
      '\x15': () => set(line.slice(pos), 0),
      '\x17': () => {
        const head = line.slice(0, pos).replace(/\S+\s*$/, '');
        set(head + line.slice(pos), head.length);
      },
      '\x1b[A': () => history(-1),
      '\x1b[B': () => history(1),
      '\t': () => {
        if (shell.session) return insert('  ');
        const head = complete(shell, line.slice(0, pos));
        set(head + line.slice(pos), head.length);
      },
      '\x03': () => {
        set(line);
        term.write('^C\r\n');
        if (shell.session?.continuation) execute(shell, '\x03');
        fresh();
      },
      '\x0c': () => {
        clear();
        cursorRow = 0;
        draw();
      },
    };
    function history(step: number) {
      cursor = Math.max(0, Math.min(shell.history.length, cursor + step));
      set(shell.history[cursor] ?? '');
    }

    write(look.banner);
    write(`\x1b[90m${greeting.current}\x1b[0m`);
    fresh();

    // Klaviatura ham, ekrandagi tez tugmalar ham shu yagona yo'ldan o'tadi
    const feed = (data: string) => {
      if (Object.hasOwn(keys, data)) keys[data]();
      else if (!data.startsWith('\x1b')) {
        // Joylashtirilgan bir necha qator ketma-ket bajariladi; boshqa boshqaruv belgilari tashlanadi
        data.split(/\r\n|\r|\n/).forEach((part, index) => {
          if (index > 0) run();
          const text = part.replace(/[\x00-\x1f\x7f]/g, '');
          if (text) insert(text);
        });
      }
    };
    // Klaviatura tovushi: faqat o'quvchi o'zi yozganda
    const input = term.onData((data) => {
      play(data === '\r' ? 'enter' : 'key');
      feed(data);
    });
    if (inject) inject.current = (data) => {
      feed(data);
      term.focus();
    };
    if (!compact) term.focus();

    return () => {
      if (inject) inject.current = null;
      input.dispose();
      observer.disconnect();
      term.dispose();
    };
  }, [shell, look]);

  return (
    <div className="term-window dark-scope min-w-0 overflow-hidden rounded-md" style={{ '--term': look.cursor, background: look.background } as CSSProperties}>
      <div className="flex items-center gap-2 border-b border-white/10 bg-black/40 px-3.5 py-2.5 font-mono text-xs text-muted">
        {!isWindows(shell.os) && ['#ff5f57', '#febc2e', '#28c840'].map((c) => <span key={c} aria-hidden className="size-3 shrink-0 rounded-full" style={{ background: c }} />)}
        <span className="ml-2 truncate rounded-t-lg border border-b-0 border-white/10 px-3 py-1 text-ink" style={{ boxShadow: 'inset 0 2px 0 var(--term)' }}>{look.title}</span>
        <span aria-hidden className="ml-auto flex shrink-0 items-center gap-1.5 text-[10px] tracking-widest uppercase">
          <span className="size-1.5 animate-pulse rounded-full" style={{ background: 'var(--term)' }} /> live
        </span>
      </div>
      <div className="term-screen">
        <div ref={box} className={compact ? 'h-56 p-3 lg:h-64' : 'h-[55dvh] min-h-64 p-3 md:h-[28rem] xl:h-[max(22rem,calc(100dvh-17rem))]'} />
      </div>
      <div aria-hidden className="flex items-center justify-between gap-3 border-t border-white/10 bg-black/40 px-3.5 py-1.5 font-mono text-[11px] text-muted">
        <span className="truncate"><span className="font-bold" style={{ color: 'var(--term)' }}>▍{shell.os.toUpperCase()}</span>  UTF-8 · sandbox</span>
        <span className="shrink-0">Tab ↹ · ↑↓ · Ctrl+C</span>
      </div>
      {/* Telefon klaviaturasida bu belgilar yo'q yoki yashirin: tez tugmalar (kompyuterda ko'rinmaydi) */}
      {inject && !compact && (
        <div className="flex gap-1.5 overflow-x-auto border-t border-white/10 bg-white/[0.03] p-2 lg:hidden" role="toolbar" aria-label="Terminal keys">
          {QUICK.map(([label, data]) => (
            <button
              key={label}
              type="button"
              // Tugma fokusni olmasin: telefon klaviaturasi yopilib ketmaydi
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                play(data === '\r' ? 'enter' : 'key');
                inject.current?.(data);
              }}
              className="min-w-10 shrink-0 cursor-pointer rounded-md border border-white/15 bg-white/[0.06] px-3 py-1.5 font-mono text-sm text-white active:bg-white/20"
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
