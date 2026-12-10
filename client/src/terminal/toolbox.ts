// Xavfsizlik vositalari simulyatori. Hech narsa tarmoqqa chiqmaydi: nishonlar o'ylab topilgan, javoblar tayyor
import { done, fail, type Command, type Shell } from './core';

/** [argumentlarda bo'lishi shart bo'lgan bo'laklar, javob] — birinchi mos kelgani ishlaydi */
type Rule = [RegExp[], string];
const tool = (help: string, usage: string, rules: Rule[]): Command => ({
  help,
  run: ({ args }) => {
    const line = args.join(' ');
    const hit = rules.find(([needs]) => needs.every((need) => need.test(line)));
    return hit ? done(hit[1]) : fail(`${usage}\n(lab: only the practice targets work here)`);
  },
});

// ---------- OSINT: ochiq manbalardan ma'lumot (acme.example o'ylab topilgan kompaniya) ----------
export const osint: Record<string, Command> = {
  whois: tool('who owns a domain: whois domain', 'usage: whois acme.example', [
    [[/^acme\.example$/], 'Domain Name: ACME.EXAMPLE\nRegistrar: Example Registrar LLC\nCreation Date: 2015-04-02\nRegistrant Organization: Acme Ltd\nRegistrant Email: admin@acme.example\nName Server: NS1.ACME.EXAMPLE'],
  ]),
  dig: tool('ask DNS: dig domain TYPE', 'usage: dig acme.example MX|TXT|NS', [
    [[/acme\.example/, /\bMX\b/i], 'acme.example.  3600  IN  MX  10 mail.acme.example.'],
    [[/acme\.example/, /\bTXT\b/i], 'acme.example.  3600  IN  TXT  "v=spf1 include:mail.acme.example -all"\nacme.example.  3600  IN  TXT  "note=CT{txt_r3c0rds_t4lk}"'],
    [[/acme\.example/, /\bNS\b/i], 'acme.example.  3600  IN  NS  ns1.acme.example.'],
    [[/acme\.example/], 'acme.example.  3600  IN  A  203.0.113.20'],
  ]),
  subfinder: tool('find subdomains: subfinder -d domain', 'usage: subfinder -d acme.example', [
    [[/-d\s+acme\.example/], 'www.acme.example\nmail.acme.example\nvpn.acme.example\ndev.acme.example\nold-admin.acme.example\n[INF] Found 5 subdomains'],
  ]),
  theHarvester: tool('collect e-mails: theHarvester -d domain -b source', 'usage: theHarvester -d acme.example -b all', [
    [[/-d\s+acme\.example/, /-b\s+\S+/], '[*] Emails found: 3\nadmin@acme.example\nj.smith@acme.example\nhr@acme.example\n[*] Hosts found: 2\nwww.acme.example:203.0.113.20\nvpn.acme.example:203.0.113.21'],
  ]),
  sherlock: tool('find a username on websites: sherlock name', 'usage: sherlock jsmith_acme', [
    [[/^jsmith_acme$/], '[+] GitHub: https://github.example/jsmith_acme\n[+] Forum: https://forum.example/u/jsmith_acme\n[+] Photos: https://photos.example/jsmith_acme\n[*] Search completed with 3 results'],
  ]),
  exiftool: tool('read metadata: exiftool file', 'usage: exiftool team.jpg', [
    [[/team\.jpg/], 'File Name   : team.jpg\nCamera      : PhoneX 12\nAuthor      : j.smith\nGPS         : 41.311, 69.240\nCreate Date : 2026:03:14 09:12:00'],
  ]),
  waybackurls: tool('old pages from web archives: waybackurls domain', 'usage: waybackurls acme.example', [
    [[/^acme\.example$/], 'https://acme.example/\nhttps://acme.example/about\nhttps://acme.example/backup-2019.zip\nhttps://acme.example/test/phpinfo.php'],
  ]),
  shodan: tool('search exposed devices: shodan host IP', 'usage: shodan host 203.0.113.20', [
    [[/^host\s+203\.0\.113\.20$/], '203.0.113.20\nOrganization: Acme Ltd\nPorts:\n  22/tcp  OpenSSH 8.9\n  80/tcp  nginx 1.18.0\n  3306/tcp MySQL 5.7 (exposed!)'],
  ]),
};

// ---------- Web fuzzing: yashirin sahifa va parametrlarni qidirish ----------
const found = '/index.html           (Status: 200)\n/admin                (Status: 301)\n/backup               (Status: 200)\n/uploads              (Status: 301)\n/robots.txt           (Status: 200)';
export const webfuzz: Record<string, Command> = {
  gobuster: tool('brute-force paths: gobuster dir -u URL -w list', 'usage: gobuster dir -u http://shop.local -w common.txt', [
    [[/^dir\b/, /-u\s+\S*shop\.local/, /-w\s+\S+/, /-x\s+\S+/], '/config.php.bak       (Status: 200)\n/login.php            (Status: 200)\n/notes.txt            (Status: 200)'],
    [[/^dir\b/, /-u\s+\S*shop\.local/, /-w\s+\S+/], found],
    [[/^vhost\b/, /-u\s+\S*shop\.local/, /-w\s+\S+/], 'Found: dev.shop.local (Status: 200)\nFound: staging.shop.local (Status: 403)'],
    [[/^dns\b/, /-d\s+shop\.local/, /-w\s+\S+/], 'Found: api.shop.local\nFound: mail.shop.local'],
  ]),
  dirb: tool('scan folders: dirb URL', 'usage: dirb http://shop.local', [
    [[/shop\.local/], '---- Scanning URL: http://shop.local/ ----\n+ http://shop.local/admin (CODE:301)\n+ http://shop.local/backup (CODE:200)\n+ http://shop.local/server-status (CODE:403)\nFOUND: 3'],
  ]),
  ffuf: tool('fuzz anything marked FUZZ: ffuf -u URL/FUZZ -w list', 'usage: ffuf -u http://shop.local/FUZZ -w common.txt', [
    [[/-u\s+\S*shop\.local\S*\?FUZZ=/, /-w\s+\S+/], 'debug    [Status: 200, Size: 912]  <- hidden parameter!\n:: Progress: [2000/2000] ::'],
    [[/-u\s+\S*shop\.local\S*FUZZ/, /-w\s+\S+/, /-fc\s+301/], 'backup       [Status: 200, Size: 4211]\nrobots.txt   [Status: 200, Size: 62]'],
    [[/-u\s+\S*shop\.local\S*FUZZ/, /-w\s+\S+/], 'admin        [Status: 301, Size: 178]\nbackup       [Status: 200, Size: 4211]\nrobots.txt   [Status: 200, Size: 62]\n:: Progress: [2000/2000] ::'],
  ]),
  nikto: tool('check a web server for known problems: nikto -h URL', 'usage: nikto -h http://shop.local', [
    [[/-h\s+\S*shop\.local/], '- Nikto (simulated)\n+ Server: Apache/2.4.49 (outdated)\n+ The X-Frame-Options header is not present.\n+ /backup/: Directory indexing found.\n+ /config.php.bak: Backup file may contain passwords.'],
  ]),
  whatweb: tool('identify technologies: whatweb URL', 'usage: whatweb http://shop.local', [
    [[/shop\.local/], 'http://shop.local [200 OK] Apache[2.4.49], PHP[7.4.3], Title[Acme Shop], X-Powered-By[PHP/7.4.3]'],
  ]),
  curl: tool('fetch a page: curl URL', 'usage: curl http://shop.local/robots.txt', [
    [[/shop\.local\/robots\.txt/], 'User-agent: *\nDisallow: /admin\nDisallow: /secret-panel-7f3a'],
    [[/shop\.local\/secret-panel-7f3a/], 'Welcome to the hidden panel. CT{r0b0ts_txt_l34ks}'],
    [[/shop\.local\/config\.php\.bak/], '<?php\n$db_user = "root";\n$db_pass = "CT{b4ckup_f1l3s}";'],
    [[/shop\.local\/\?debug=/], 'DEBUG MODE ON\ntoken: CT{h1dd3n_p4r4m}'],
    [[/shop\.local/], '<h1>Acme Shop</h1>'],
  ]),
};

// ---------- Hydra va parollar: faqat laboratoriya serveri ----------
export const hydra: Record<string, Command> = {
  hydra: tool('test logins: hydra -l user -P list service://host', 'usage: hydra -l admin -P passwords.txt ssh://10.0.0.9', [
    [[/-L\s+\S+/, /-P\s+\S+/, /ssh/, /10\.0\.0\.9/], '[22][ssh] host: 10.0.0.9   login: backup   password: backup123\n[22][ssh] host: 10.0.0.9   login: admin    password: dragon\n2 valid passwords found'],
    [[/-l\s+admin/, /-P\s+\S+/, /ssh/, /10\.0\.0\.9/], '[DATA] attacking ssh://10.0.0.9:22/\n[22][ssh] host: 10.0.0.9   login: admin   password: dragon\n1 of 1 target successfully completed, 1 valid password found'],
    [[/-l\s+ftpuser/, /-P\s+\S+/, /ftp/, /10\.0\.0\.9/], '[21][ftp] host: 10.0.0.9   login: ftpuser   password: letmein\n1 valid password found'],
    [[/-l\s+admin/, /-P\s+\S+/, /10\.0\.0\.9/, /http-post-form/], '[80][http-post-form] host: 10.0.0.9   login: admin   password: sunshine\n1 valid password found'],
  ]),
  hashid: tool('recognise a hash type: hashid HASH', 'usage: hashid 5f4dcc3b5aa765d61d8327deb882cf99', [
    [[/^[a-f0-9]{32}$/i], 'Analyzing...\n[+] MD5\n[+] NTLM'],
    [[/^[a-f0-9]{64}$/i], 'Analyzing...\n[+] SHA-256'],
  ]),
  john: tool('crack hashes with a word list: john --wordlist=list hashes.txt', 'usage: john --wordlist=passwords.txt hashes.txt', [
    [[/--show/, /hashes\.txt/], 'admin:password\nann:qwerty\n2 password hashes cracked, 0 left'],
    [[/--wordlist=\S+/, /hashes\.txt/], 'Loaded 2 password hashes (Raw-MD5)\npassword         (admin)\nqwerty           (ann)\nSession completed.'],
  ]),
  hashcat: tool('fast cracking: hashcat -m 0 hashes.txt list', 'usage: hashcat -m 0 hashes.txt passwords.txt', [
    [[/-m\s*0\b/, /hashes\.txt/, /\.txt.*\.txt/], '5f4dcc3b5aa765d61d8327deb882cf99:password\nd8578edf8458ce06fbc5bb76a58c5ca4:qwerty\nStatus: Cracked'],
  ]),
  crunch: tool('generate a word list: crunch min max characters', 'usage: crunch 4 4 0123456789', [
    [[/^4\s+4\s+0123456789/], 'Crunch will now generate 10000 lines\n0000\n0001\n0002\n...\n9999'],
  ]),
  fail2ban: tool('see blocked addresses: fail2ban status sshd', 'usage: fail2ban status sshd', [
    [[/^status\s+sshd$/], 'Status for the jail: sshd\n|- Currently failed: 3\n`- Banned IP list: 198.51.100.66'],
  ]),
};

// ---------- Burp Suite: grafik dastur, bu yerda uning bo'limlari buyruq ko'rinishida ----------
export const burp: Record<string, Command> = {
  burp: tool('Burp Suite tabs as commands: burp proxy|history|show|repeater|intruder|decoder|scope', 'usage: burp proxy on | history | show 2 | repeater 2 id=2 | intruder 3 passwords.txt | decoder base64 TEXT | scope add shop.local', [
    [[/^proxy\s+on$/], 'Proxy listening on 127.0.0.1:8080\nSet your browser to use this proxy.'],
    [[/^intercept\s+on$/], 'Intercept is ON. Requests now wait for you before reaching the server.'],
    [[/^scope\s+add\s+shop\.local$/], 'Added http://shop.local to target scope.'],
    [[/^history$/], '#  METHOD  URL                       STATUS\n1  GET     /                         200\n2  GET     /account?id=1             200\n3  POST    /login                    401\n4  GET     /api/session              200'],
    [[/^show\s+2$/], 'GET /account?id=1 HTTP/1.1\nHost: shop.local\nCookie: session=abc123\n\nHTTP/1.1 200 OK\n{"id": 1, "name": "you", "balance": 10}'],
    [[/^show\s+3$/], 'POST /login HTTP/1.1\nHost: shop.local\n\nusername=admin&password=test\n\nHTTP/1.1 401 Unauthorized'],
    [[/^show\s+4$/], 'GET /api/session HTTP/1.1\nHost: shop.local\n\nHTTP/1.1 200 OK\n{"token": "Q1R7YjY0X2lzX25vdF9lbmNyeXB0aW9ufQ=="}'],
    [[/^repeater\s+2\s+id=2$/], 'GET /account?id=2 HTTP/1.1\n\nHTTP/1.1 200 OK\n{"id": 2, "name": "admin", "note": "CT{1d0r_f0und}"}\n^ You can read another user: broken access control.'],
    [[/^intruder\s+3\s+passwords\.txt$/], 'PAYLOAD     STATUS  LENGTH\n123456      401     52\nqwerty      401     52\nsunshine    302     0     <- different!\ndragon      401     52'],
    [[/^decoder\s+base64\s+Q1R7YjY0X2lzX25vdF9lbmNyeXB0aW9ufQ==$/], 'CT{b64_is_not_encryption}'],
    [[/^decoder\s+url\s+\S*%\S+$/], 'Decoded: <script>'],
  ]),
};

// ---------- OWASP Top 10:2025, DVWA uslubidagi mashq sayti ----------
export const owasp: Record<string, Command> = {
  curl: tool('send a request to the lab: curl "URL"', 'usage: curl http://dvwa.local', [
    [[/dvwa\.local\/user\?id=2/], '{"id":2,"name":"admin","salary":9000}\nYou are logged in as user 1 — yet you see user 2.'],
    [[/-I\b/, /dvwa\.local/], 'HTTP/1.1 200 OK\nServer: Apache/2.4.49\nX-Powered-By: PHP/5.6.40\n(no Content-Security-Policy, no X-Frame-Options)'],
    [[/dvwa\.local\/package\.json/], '{ "dependencies": { "log4j-like-lib": "1.0.0", "jquery": "1.8.0" } }'],
    [[/dvwa\.local\/backup\/users\.csv/], 'id,name,password\n1,ann,password123\n2,bob,qwerty\n(passwords stored as plain text!)'],
    [[/dvwa\.local\/search\?q=.*('|%27).*(OR|or)/], 'id | name\n1  | ann\n2  | bob\n3  | admin  <- all rows returned: SQL injection'],
    [[/dvwa\.local\/cart\?price=-?\d+/], 'Order accepted. Total: price taken from YOUR request. The server never checks it.'],
    [[/-d\b/, /admin.*admin|password=admin/, /dvwa\.local\/login/], 'Welcome, admin!\nThe default password was never changed.'],
    [[/dvwa\.local\/update/], 'Downloading update from http://updates.example/app.zip\nSignature check: NONE\nInstalled.'],
    [[/dvwa\.local\/logs/], 'access.log is empty.\n50 failed logins happened today and nothing was recorded.'],
    [[/dvwa\.local\/item\?id=abc/], 'Fatal error: invalid number in /var/www/app/item.php line 12\nSQL: SELECT * FROM items WHERE id=abc\nDB password: CT{3rr0rs_t3ll_s3cr3ts}'],
    [[/dvwa\.local/], 'Damn Vulnerable Web Application (practice copy)\nPages: /user?id=1 /search?q= /cart /login /update /logs /item?id=1'],
  ]),
  sqlmap: tool('find SQL injection: sqlmap -u "URL"', 'usage: sqlmap -u "http://dvwa.local/search?q=1" --dbs', [
    [[/-u\s+\S*dvwa\.local/, /--dump/], 'Table: users\n| id | user  | password           |\n| 3  | admin | CT{sqlm4p_dump3d} |'],
    [[/-u\s+\S*dvwa\.local/, /--dbs/], "[INFO] parameter 'q' is injectable\navailable databases [2]:\n[*] dvwa\n[*] information_schema"],
    [[/-u\s+\S*dvwa\.local/], "[INFO] testing parameter 'q'\n[INFO] parameter 'q' appears to be injectable"],
  ]),
};

// ---------- Wazuh: bepul SIEM ----------
export const wazuh: Record<string, Command> = {
  'wazuh-control': tool('manage Wazuh: wazuh-control status|restart', 'usage: wazuh-control status', [
    [[/^status$/], 'wazuh-analysisd is running...\nwazuh-remoted is running...\nwazuh-logcollector is running...\nwazuh-syscheckd is running...'],
    [[/^restart$/], 'Killing processes...\nStarting Wazuh...\nCompleted.'],
    [[/^info$/], 'WAZUH_VERSION="v4.9.0"\nWAZUH_TYPE="server"'],
  ]),
  agent_control: tool('agents: agent_control -l | -i ID | active response', 'usage: agent_control -l', [
    [[/^-l$/], 'Wazuh agent_control. List of available agents:\n   ID: 000, Name: manager (server), Active/Local\n   ID: 001, Name: web-server, Active\n   ID: 002, Name: db-server, Disconnected'],
    [[/^-i\s+001$/], 'Agent ID: 001\nName: web-server\nIP: 10.0.0.5\nOS: Ubuntu 24.04\nStatus: Active'],
    [[/-b\s+198\.51\.100\.66/, /-f\s+firewall-drop\S*/, /-u\s+001/], "Running active response 'firewall-drop' on agent 001: 198.51.100.66 blocked."],
  ]),
  'wazuh-logtest': tool('which rule matches a log line: wazuh-logtest "line"', 'usage: wazuh-logtest "Failed password for root from 198.51.100.66"', [
    [[/Failed password/], "**Phase 3: Completed filtering (rules).\n   id: '5760'\n   level: '5'\n   description: 'sshd: authentication failed.'"],
  ]),
  syscheck_control: tool('file integrity: syscheck_control -i ID', 'usage: syscheck_control -i 001', [
    [[/^-i\s+001$/], 'Integrity changes for agent 001:\n2026 Mar 14 03:12  /etc/passwd  modified\n2026 Mar 14 03:13  /var/www/html/shell.php  added'],
  ]),
};

// ---------- Metasploit: msfconsole ichidagi buyruqlar ----------
type Msf = { module?: string; rhosts?: string; session?: boolean };
const states = new WeakMap<Shell, Msf>();
const state = (shell: Shell) => states.get(shell) ?? states.set(shell, {}).get(shell)!;
const MODULE = 'exploit/unix/ftp/vsftpd_234_backdoor';

export const metasploit: Record<string, Command> = {
  search: {
    help: 'search modules: search vsftpd',
    run: ({ args }) =>
      /vsftpd/i.test(args.join(' '))
        ? done(`Matching Modules\n#  Name                                  Rank\n0  ${MODULE}  excellent`)
        : /portscan/i.test(args.join(' '))
          ? done('Matching Modules\n#  Name                              Rank\n0  auxiliary/scanner/portscan/tcp    normal')
          : fail('[-] No results from search. Lab modules: vsftpd, portscan'),
  },
  info: { help: 'about a module', run: ({ shell }) => (state(shell).module ? done(`Name: ${state(shell).module}\nDescription: vsFTPd 2.3.4 shipped with a hidden back door (2011).\nOnly use against systems you are allowed to test.`) : done(`Name: ${MODULE}\nDescription: vsFTPd 2.3.4 shipped with a hidden back door (2011).`)) },
  use: {
    help: 'pick a module: use NAME',
    run: ({ shell, args }) => {
      if (args[0] !== MODULE && args[0] !== 'auxiliary/scanner/portscan/tcp' && args[0] !== '0') return fail('[-] No such module. Try: search vsftpd');
      state(shell).module = args[0] === '0' ? MODULE : args[0];
      return done(`[*] Using ${state(shell).module}`);
    },
  },
  set: {
    help: 'set an option: set RHOSTS 10.0.0.9',
    run: ({ shell, args }) => {
      if (args[0]?.toUpperCase() !== 'RHOSTS' || !args[1]) return fail('usage: set RHOSTS 10.0.0.9');
      state(shell).rhosts = args[1];
      return done(`RHOSTS => ${args[1]}`);
    },
  },
  show: {
    help: 'show options',
    run: ({ shell, args }) => {
      if (args[0] !== 'options') return fail('usage: show options');
      const { module, rhosts } = state(shell);
      return done(`Module options (${module ?? 'none selected'}):\n   Name    Current Setting  Required\n   RHOSTS  ${(rhosts ?? '').padEnd(15)}  yes\n   RPORT   21               yes`);
    },
  },
  run: {
    help: 'run the module',
    run: ({ shell }) => {
      const current = state(shell);
      if (!current.module) return fail('[-] No module selected. use NAME');
      if (current.rhosts !== '10.0.0.9') return fail('[-] Set the lab target first: set RHOSTS 10.0.0.9');
      if (current.module.startsWith('auxiliary')) return done('[+] 10.0.0.9: - 10.0.0.9:21 - TCP OPEN\n[+] 10.0.0.9: - 10.0.0.9:22 - TCP OPEN\n[*] Auxiliary module execution completed');
      current.session = true;
      return done('[+] 10.0.0.9:21 - Backdoor service has been spawned\n[*] Command shell session 1 opened');
    },
  },
  sessions: {
    help: 'open sessions: sessions | sessions -i 1',
    run: ({ shell, args }) => {
      if (!state(shell).session) return done('Active sessions\nNo active sessions.');
      return args.includes('-i') ? done('[*] Starting interaction with 1...\nuid=0(root) gid=0(root)\nproof.txt: CT{r00t_sh3ll}') : done('Active sessions\n  Id  Type       Connection\n  1   shell      10.0.0.5 -> 10.0.0.9:6200');
    },
  },
};
