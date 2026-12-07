import { FitAddon } from '@xterm/addon-fit';
import { Terminal as XTerm } from '@xterm/xterm';
import '@xterm/xterm/css/xterm.css';
import { useEffect, useRef } from 'react';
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
};

const looks: Record<OS, { title: string; background: string; foreground: string; cursor: string; banner: string }> = {
  linux: { title: 'agent@cyber: ~', background: '#0a0f1c', foreground: '#e6edf7', cursor: '#39ff88', banner: 'Linux cyber 6.8.0-kali x86_64\n' },
  macos: { title: 'agent — -zsh — 80×24', background: '#1e1e1e', foreground: '#f2f2f2', cursor: '#cbd5e1', banner: 'Last login: Sat Dec  5 21:45:02 on ttys000\n' },
  windows: { title: 'Command Prompt', background: '#0c0c0c', foreground: '#cccccc', cursor: '#cccccc', banner: 'Microsoft Windows [Version 10.0.26100.1]\n(c) Microsoft Corporation. All rights reserved.\n' },
  soc: { title: 'analyst@soc: ~ (logs)', background: '#10160a', foreground: '#ecf6d9', cursor: '#84cc16', banner: 'SOC log lab (simulated): grep, awk, sort, uniq, iptables\n' },
  web: { title: 'agent@cyber: ~ (web lab)', background: '#1a0e1c', foreground: '#f8e7fb', cursor: '#e879f9', banner: 'Web security lab (simulated): curl http://shop.local\n' },
  forensics: { title: 'analyst@forensics: ~ (evidence)', background: '#0f1417', foreground: '#e4eef2', cursor: '#22d3ee', banner: 'Forensics lab (simulated): file, xxd, strings, exiftool\n' },
  python: { title: "agent@py: ~ (python)", background: '#0a1220', foreground: '#dbe7fb', cursor: '#3b82f6', banner: "Python lab (simulated): python3 -c \"...\" or python3 script.py\n" },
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

export default function Terminal({ shell, welcome, onCommand, onEmptyEnter, compact }: Props) {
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
      fontSize: 14,
      scrollback: 2000,
      theme: { background: look.background, foreground: look.foreground, cursor: look.cursor },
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

    const input = term.onData((data) => {
      if (Object.hasOwn(keys, data)) keys[data]();
      else if (!data.startsWith('\x1b')) {
        // Joylashtirilgan bir necha qator ketma-ket bajariladi; boshqa boshqaruv belgilari tashlanadi
        data.split(/\r\n|\r|\n/).forEach((part, index) => {
          if (index > 0) run();
          const text = part.replace(/[\x00-\x1f\x7f]/g, '');
          if (text) insert(text);
        });
      }
    });
    if (!compact) term.focus();

    return () => {
      input.dispose();
      observer.disconnect();
      term.dispose();
    };
  }, [shell, look]);

  return (
    <div className="overflow-hidden rounded-lg border border-white/15" style={{ background: look.background }}>
      <div className="flex items-center gap-2 border-b border-white/10 bg-white/5 px-3 py-2 font-mono text-xs text-muted">
        {shell.os === 'macos' && ['#ff5f57', '#febc2e', '#28c840'].map((c) => <span key={c} className="size-3 rounded-full" style={{ background: c }} />)}
        <span className={isWindows(shell.os) ? '' : 'mx-auto'}>{look.title}</span>
        {isWindows(shell.os) && <span aria-hidden className="ml-auto tracking-[0.6em]">—□✕</span>}
      </div>
      <div ref={box} className={compact ? 'h-56 p-2' : 'h-[28rem] p-2 xl:h-[max(24rem,calc(100vh-15rem))]'} />
    </div>
  );
}
