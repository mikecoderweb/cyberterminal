// Xavfsizlik vositalari simulyatori. Hech narsa tarmoqqa chiqmaydi: nishonlar o'ylab topilgan, javoblar tayyor
import { done, fail, type Command, type Shell } from './core';
import { pwcheck } from './sec';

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

// ---------- Wi-Fi Security (konsept): Wi-Fi adapter va atrofdagi tarmoqlar, haqiqiyga ulanmaydi ----------
export const wifiSim: Record<string, Command> = {
  iwconfig: tool('show the Wi-Fi adapter', 'usage: iwconfig', [
    [[/^$/], 'wlan0     IEEE 802.11  ESSID:"HomeNet"\n          Mode:Managed  Frequency:5.18 GHz  Access Point: AA:BB:CC:11:22:33\n          Bit Rate=433 Mb/s   Signal level=-42 dBm'],
  ]),
  iwlist: tool('see nearby networks: iwlist IFACE scan', 'usage: iwlist wlan0 scan', [
    [[/wlan0/, /scan/], 'wlan0     Scan completed :\n          Cell 01 - ESSID:"HomeNet"       Encryption: WPA2\n          Cell 02 - ESSID:"Cafe_Guest"    Encryption: WPA2\n          Cell 03 - ESSID:"OldRouter"     Encryption: WEP (outdated!)'],
  ]),
  'wifi-info': tool('explain a Wi-Fi standard: wifi-info wpa|wps', 'usage: wifi-info wpa', [
    [[/^wpa$/i], 'WPA2: 4-way handshake authenticates the password. If captured, a weak password can be cracked OFFLINE.\nWPA3: uses SAE (Simultaneous Authentication of Equals). Offline dictionary attacks no longer work.'],
    [[/^wps$/i], 'WPS PIN: only 8 digits (about 11,000 real combinations). Many routers do not rate-limit attempts.\nRecommendation: disable WPS in router settings.'],
  ]),
};
export const pwtools: Record<string, Command> = { pwcheck };

// ---------- DDoS: hujumni aniqlash va to'xtatish. Hujum yuboradigan vosita YO'Q ----------
export const ddosSim: Record<string, Command> = {
  'ddos-info': tool('explain a DDoS type: ddos-info volume|protocol|app', 'usage: ddos-info volume', [
    [[/^volume$/i], 'VOLUMETRIC: fills the whole network link with traffic (often reflected through open UDP servers).\nDefence: provider or CDN filtering. Your own server cannot stop it alone.'],
    [[/^protocol$/i], 'PROTOCOL (e.g. SYN flood): half-open connections fill the server queue.\nDefence: SYN cookies, connection limits, firewall.'],
    [[/^app$/i], 'APPLICATION (L7): many normal-looking requests hit a heavy page.\nDefence: rate limiting, caching, CAPTCHA, a WAF.'],
  ]),
  ss: tool('count connections: ss -s', 'usage: ss -s', [
    [[/^-s$/], 'Total: 5120\nTCP:   4980 (estab 112, closed 40, synrecv 4807, timewait 21)\n\nState synrecv is very high: many handshakes were never finished.'],
  ]),
  toptalkers: tool('busiest addresses in a log: toptalkers access.log', 'usage: toptalkers access.log', [
    [[/^access\.log$/], 'REQUESTS  ADDRESS          PATH\n   48211  198.51.100.77    /search?q=a\n     402  203.0.113.8      /\n     377  203.0.113.15     /login'],
  ]),
  sysctl: tool('change a kernel setting: sysctl -w name=value', 'usage: sysctl -w net.ipv4.tcp_syncookies=1', [
    [[/-w\s+net\.ipv4\.tcp_syncookies=1/], 'net.ipv4.tcp_syncookies = 1'],
  ]),
  ratelimit: tool('limit requests from one address: ratelimit add 10r/s', 'usage: ratelimit add 10r/s', [
    [[/^add\s+10r\/s$/], 'Rule added: at most 10 requests per second from one address. Extra requests get HTTP 429.'],
  ]),
};

// ---------- MITM: o'rtaga suqilib kirishni aniqlash va himoya. Trafik ushlaydigan vosita YO'Q ----------
export const mitmSim: Record<string, Command> = {
  'mitm-info': tool('explain a MITM technique: mitm-info arp|https', 'usage: mitm-info arp', [
    [[/^arp$/i], 'ARP SPOOFING: on a local network a device falsely claims to be the router, so traffic passes through it.\nSigns: two IP addresses share one MAC address.'],
    [[/^https$/i], 'HTTPS encrypts the traffic and proves who the server is. A certificate warning can mean someone is in the middle.\nNever click through it.'],
  ]),
  arp: tool('show or pin the ARP table: arp -a | arp -s IP MAC', 'usage: arp -a', [
    [[/^-a$/], 'ADDRESS          MAC                  NOTE\n192.168.1.1      aa:bb:cc:66:66:66    router\n192.168.1.20     3c:22:fb:10:20:30    laptop\n192.168.1.66     aa:bb:cc:66:66:66    unknown'],
    [[/^-s\s+192\.168\.1\.1\s+aa:bb:cc:11:22:33$/], 'Static entry added: 192.168.1.1 is at aa:bb:cc:11:22:33'],
  ]),
  certcheck: tool('inspect a site certificate: certcheck HOST', 'usage: certcheck bank.example', [
    [[/^bank\.example$/], 'Host:    bank.example\nIssuer:  Unknown Local CA  (not trusted)\nExpected issuer: Example Trust CA\nResult:  WARNING - the connection may be intercepted'],
  ]),
  vpn: tool('start an encrypted tunnel: vpn up', 'usage: vpn up', [
    [[/^up$/], 'Tunnel is up (WireGuard). Traffic to the VPN server is now encrypted.'],
  ]),
};

// ---------- MITRE ATT&CK v20.2: taktika va texnikalar ma'lumotnomasi ----------
const tactics = [
  'TA0043 Reconnaissance', 'TA0042 Resource Development', 'TA0001 Initial Access', 'TA0002 Execution', 'TA0003 Persistence',
  'TA0004 Privilege Escalation', 'TA0005 Stealth', 'TA0112 Defense Impairment', 'TA0006 Credential Access', 'TA0007 Discovery',
  'TA0008 Lateral Movement', 'TA0009 Collection', 'TA0011 Command and Control', 'TA0010 Exfiltration', 'TA0040 Impact',
];
export const mitreSim: Record<string, Command> = {
  'attack-info': tool('what ATT&CK is: attack-info basics|versions', 'usage: attack-info basics', [
    [[/^basics$/i], 'MITRE ATT&CK: a public knowledge base of how attackers behave.\nTactic    = the goal (why), for example Persistence.\nTechnique = the way (how), for example T1053 Scheduled Task/Job.'],
    [[/^versions$/i], 'ATT&CK is updated regularly. This lab follows v20.2: 15 Enterprise tactics.\nThe old "Defense Evasion" name is gone: see Stealth and Defense Impairment.'],
  ]),
  tactics: tool('list the Enterprise tactics: tactics', 'usage: tactics', [[[/^$/], tactics.join('\n')]]),
  technique: tool('look a technique up: technique T1566', 'usage: technique T1566', [
    [[/^T1566$/i], 'T1566 Phishing\nTactic: Initial Access'],
    [[/^T1110$/i], 'T1110 Brute Force\nTactic: Credential Access'],
    [[/^T1053$/i], 'T1053 Scheduled Task/Job\nTactics: Execution, Persistence, Privilege Escalation'],
    [[/^T1078$/i], 'T1078 Valid Accounts\nTactics: Stealth, Persistence, Privilege Escalation, Initial Access'],
    [[/^T1486$/i], 'T1486 Data Encrypted for Impact\nTactic: Impact'],
    [[/^T1557$/i], 'T1557 Adversary-in-the-Middle\nTactics: Credential Access, Collection'],
  ]),
  alerts: tool('show the sample alerts: alerts', 'usage: alerts', [
    [[/^$/], '1  A user opened an attachment from an unknown sender\n2  500 failed logins in one minute, then one success\n3  A new scheduled task runs a script every hour\n4  Files are being renamed and encrypted'],
  ]),
  mitigate: tool('defences for a technique: mitigate T1110', 'usage: mitigate T1110', [
    [[/^T1110$/i], 'Against Brute Force:\n- multi-factor authentication\n- lock or slow down after failed logins\n- strong, unique passwords'],
    [[/^T1566$/i], 'Against Phishing:\n- user training\n- mail filtering\n- multi-factor authentication'],
    [[/^T1486$/i], 'Against Data Encrypted for Impact:\n- offline backups\n- test restoring them'],
  ]),
};

// ---------- OSINT: ochiq manbalardan ma'lumot (acme.example o'ylab topilgan kompaniya) ----------
export const ipTools: Record<string, Command> = {
  ipconfig: tool('show network settings (Windows)', 'usage: ipconfig /all', [
    [[/\/all/i], 'Windows IP Configuration\n\nEthernet adapter Wi-Fi:\n   IPv4 Address. . . . . . . . . . . : 192.168.1.42\n   Subnet Mask . . . . . . . . . . . : 255.255.255.0\n   Default Gateway . . . . . . . . . : 192.168.1.1\n   DNS Servers . . . . . . . . . . . : 8.8.8.8'],
    [[/^$/], 'Windows IP Configuration\n\nEthernet adapter Wi-Fi:\n   IPv4 Address. . . . . . . . . . . : 192.168.1.42\n   Default Gateway . . . . . . . . . : 192.168.1.1'],
  ]),
};
export const hydraArsenal: Record<string, Command> = {
  hydra: tool('test login attempts from a list: hydra -l user -P wordlist target', 'usage: hydra -l ann -P passwords.txt ssh://shop.local', [
    [[/-l\s+ann/, /-P\s+passwords\.txt/, /ssh:\/\/shop\.local/], '[22][ssh] host: shop.local   login: ann   password: dragon\n1 of 1 target successfully completed, 1 valid password found'],
  ]),
};
export const phoneinfoga: Record<string, Command> = {
  phoneinfoga: tool('look up a phone number: phoneinfoga scan -n NUMBER', 'usage: phoneinfoga scan -n +998901234567', [
    [[/scan/, /-n\s+\+998901234567/], 'Number: +998901234567\nCountry: Uzbekistan\nCarrier: Ucell\nLine type: mobile\n[*] No public leaks found for this number'],
  ]),
  sherlock: tool("find a username on websites: sherlock name", 'usage: sherlock jsmith_acme', [
    [[/^jsmith_acme$/], '[+] GitHub: https://github.example/jsmith_acme\n[+] Forum: https://forum.example/u/jsmith_acme\n[*] Search completed with 2 results'],
  ]),
};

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

// ---------- Nishon mashina "Falcon": razvedkadan root huquqigacha. 10.10.10.5 o'ylab topilgan ----------
const host = 'dev@10\\.10\\.10\\.5';
const remote = (command: string) => new RegExp(`^${host} ${command}$`);
export const machine: Record<string, Command> = {
  ping: tool('check a host: ping -c 1 IP', 'usage: ping -c 1 10.10.10.5', [
    [[/10\.10\.10\.5/], '64 bytes from 10.10.10.5: icmp_seq=1 ttl=63 time=24.1 ms\n\n--- 10.10.10.5 ping statistics ---\n1 packets transmitted, 1 received, 0% packet loss'],
  ]),
  nmap: tool('scan ports: nmap -sV IP', 'usage: nmap -sV 10.10.10.5', [
    [[/-sV/, /10\.10\.10\.5/], 'Nmap scan report for 10.10.10.5\nPORT   STATE SERVICE VERSION\n22/tcp open  ssh     OpenSSH 8.9\n80/tcp open  http    Apache httpd 2.4.49'],
    [[/10\.10\.10\.5/], 'Nmap scan report for 10.10.10.5\nPORT   STATE SERVICE\n22/tcp open  ssh\n80/tcp open  http'],
  ]),
  curl: tool('request a page: curl URL', 'usage: curl http://10.10.10.5/', [
    [[/10\.10\.10\.5\/dev-backup\/config\.php\.bak$/], "<?php\n$db_user = 'dev';\n$db_pass = 'Falcon2024!';  // same password as the SSH account\n?>"],
    [[/10\.10\.10\.5\/dev-backup\/?$/], 'Index of /dev-backup\n- config.php.bak\n- notes.txt'],
    [[/10\.10\.10\.5\/dev-backup\/notes\.txt$/], 'TODO: remove this folder before going live!'],
    [[/10\.10\.10\.5\/robots\.txt$/], 'User-agent: *\nDisallow: /dev-backup'],
    [[/10\.10\.10\.5\/?$/], '<html><title>Falcon Logistics</title>\n<h1>Falcon Logistics</h1>\n<!-- dev: remember to check robots.txt before release -->\n</html>'],
  ]),
  gobuster: tool('find hidden folders: gobuster dir -u URL -w list', 'usage: gobuster dir -u http://10.10.10.5 -w common.txt', [
    [[/^dir\b/, /-u\s+\S*10\.10\.10\.5/, /-w\s+\S+/], '/index.html           (Status: 200)\n/robots.txt           (Status: 200)\n/dev-backup           (Status: 301)'],
  ]),
  ssh: tool('run a command on the target: ssh dev@10.10.10.5 "command"', 'usage: ssh dev@10.10.10.5 "id"', [
    [[remote('id')], 'uid=1001(dev) gid=1001(dev) groups=1001(dev)'],
    [[remote('cat user\\.txt')], 'CT{us3r_fl4g_f4lc0n}'],
    [[remote('ls')], 'user.txt'],
    [[remote('sudo -l')], 'User dev may run the following commands on falcon:\n    (root) NOPASSWD: /usr/bin/find'],
    [[remote('sudo find /root -name root\\.txt -exec cat \\{\\} \\+')], 'CT{r00t_0wn3d_f4lc0n}'],
    [[remote('sudo find /root')], '/root\n/root/.bashrc\n/root/root.txt'],
    [[remote('cat /root/root\\.txt')], 'cat: /root/root.txt: Permission denied'],
    [[new RegExp(`^${host}$`)], 'Welcome to falcon. In this lab, run one command at a time:  ssh dev@10.10.10.5 "id"'],
  ]),
};
