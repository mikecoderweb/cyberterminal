import { sha256 } from '../terminal/sec';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createShell, execute, type OS } from '../terminal/shell';
import { levels } from './recruit';

const unix: Record<string, string[]> = {
  pwd: ['pwd'], ls: ['ls -a'], cd: ['cd docs/reports'], mkdir: ['mkdir lab'], touch: ['touch todo.txt'],
  cat: ['cat message.txt'], cp: ['cp config.txt config.bak'], mv: ['mv draft.txt final.txt'], rm: ['rm virus.sh'], open: ['open .'],
  base: ['mkdir projects', 'touch projects/readme.txt'],
  cleanup: ['mkdir evidence', 'cp logs/access.log evidence/', 'rm tmp/miner.sh'],
  hunt: ['cat work/.cache/.flag', 'submit CT{h1dd3n_1n_pl41n_s1ght}'],
};

const common: Record<string, string[]> = {
  whoami: ['whoami'], uname: ['uname -a'], export: ['export TARGET=10.0.0.5'], ln: ['ln -s configs/app.conf app'],
  find: ['find . -name "*.key"'], grep: ['grep Failed access.log'], pipe: ['grep Failed access.log | wc -l'],
  sort: ['sort ips.txt | uniq -c'], cut: ["cut -d ':' -f 1 users.txt"], sed: ["sed -i 's/yes/no/' ssh.conf"],
  awk: ["awk '{print $1}' hosts.txt"], diff: ['diff original.txt current.txt'], chmod: ['chmod 600 id_rsa'],
  ps: ['ps aux | grep xmrig'], kill: ['kill 1337'], ping: ['ping -c 1 target.local'],
  chown: ['sudo chown root report.txt'], shadow: ['sudo cat /etc/shadow'], useradd: ['sudo useradd -m analyst'],
  usermod: ['sudo groupadd blue', 'sudo usermod -aG blue agent'], apt: ['sudo apt install nmap'],
  systemctl: ['sudo systemctl stop nginx'], logs: ['tail /var/log/auth.log'], ip: ['ip a'], ss: ['ss -tuln'],
  dig: ['dig target.local +short'], ufw: ['sudo ufw enable', 'sudo ufw deny 4444'],
};

const ctf: Record<string, string[]> = {
  needle: ['grep -r CT logs', 'submit CT{gr3p_1s_p0w3r}'],
  topip: ["cut -d ' ' -f 1 access.log | sort | uniq -c", 'submit CT{10.0.0.66}'],
  keys: ['chmod 600 secrets/id_rsa'],
  miner: ['rm tmp/.xmrig', 'kill 1337'],
  recon: ['ping -c 1 target.local', 'submit CT{10.0.0.5}'],
  port: ['ss -tuln', 'submit CT{4444}'],
  bruteforce: ["grep 'Accepted password for root' auth.log", 'echo 10.0.0.66 > blocklist.txt'],
  quarantine: ['grep -r evil startup', 'mv startup/.update.sh quarantine/'],
  encoded: ['base64 -d message.txt', 'submit CT{b4s3_64_1s_n0t_crypt0}'],
  layers: ['base64 -d work/.vault/data.txt | base64 -d', 'submit CT{tw0_l4y3rs_d33p}'],
};

const more: Record<string, string[]> = {
  help: ['help'], man: ['man ls'], which: ['which ls'], history: ['history'], clear: ['clear'], date: ['date'], hostname: ['hostname'],
  id: ['id'], env: ['printenv HOME'], unset: ['export TOKEN=1', 'unset TOKEN'], df: ['df -h'], du: ['du -sh logs'], head: ['head -n 3 list.txt'],
  tail: ['tail -n 2 list.txt'], less: ['less list.txt'], tee: ['ls | tee report.txt'], base64: ['base64 -d secret.b64'], tree: ['tree'],
  rmdir: ['rmdir old'], ifconfig: ['ifconfig'], curl: ['curl http://target.local'],
  uptime: ['uptime'], free: ['free -h'], lsblk: ['lsblk'], mount: ['mount'], fdisk: ['sudo fdisk -l'], dmesg: ['sudo dmesg'], dpkg: ['dpkg -l'],
  top: ['top'], pkill: ['pkill xmrig'], jobs: ['jobs'], service: ['service nginx status'], journalctl: ['journalctl'],
  chgrp: ['sudo chgrp root report.txt'], groups: ['groups'], gpasswd: ['sudo gpasswd -a agent sudo'],
  groupdel: ['sudo groupadd temp', 'sudo groupdel temp'], userdel: ['sudo useradd intern', 'sudo userdel intern'], passwd: ['passwd'],
  who: ['who'], w: ['w'], last: ['last'], nslookup: ['nslookup target.local'], host: ['host target.local'], arp: ['arp -a'],
  route: ['route'], traceroute: ['traceroute target.local'], netstat: ['netstat -tuln'], nc: ['nc -zv target.local 80'],
  wget: ['wget http://target.local/tool.txt'], tcpdump: ['sudo tcpdump'], iptables: ['sudo iptables -L'],
  nano: ['nano note.txt', 'salom', '^O', '^X'], vim: ['vim todo.txt', 'i', 'sut olish', '<Esc>', ':wq'],
  ssh: ['ssh agent@target.local', 'cat report.txt', 'exit'], scp: ['scp agent@target.local:report.txt .'],
  ftp: ['ftp target.local', 'get report.txt', 'bye'], telnet: ['telnet target.local 80', 'GET /', 'quit'],
  sw_vers: ['sw_vers'], say: ['say salom'], brew: ['brew install wget'], sudo: ['sudo whoami'], pbcopy: ['echo salom | pbcopy', 'pbpaste'], lsof: ['lsof -i'],
};

const auditor = ['sudo useradd -m auditor', 'sudo groupadd blue', 'sudo usermod -aG blue auditor'];

const missions: Record<string, string[]> = {
  identity: ['whoami', 'hostname', 'id'], manual: ['help', 'man grep', 'which grep'], variables: ['export TOKEN=1', 'printenv TOKEN', 'unset TOKEN'],
  timeline: ['date', 'uptime'], footprints: ['history', 'clear', 'history'], resources: ['df -h', 'du -sh logs', 'free -h'], disks: ['lsblk', 'mount', 'sudo fdisk -l'],
};

const solutions: Record<OS, Record<string, string[]>> = {
  linux: { ...unix, ...common, ...more, ...ctf, ...missions, auditor },
  macos: { ...unix, ...common, ...more, ...ctf, port: ['lsof -i', 'submit CT{4444}'] },
  powershell: {
    location: ['Get-Location'], childitem: ['Get-ChildItem -Force'], setlocation: ['cd docs\\reports'], newitem: ['New-Item lab -ItemType Directory'],
    setcontent: ['Set-Content todo.txt -Value "sut olish"'], addcontent: ['Add-Content notes.txt -Value done'], getcontent: ['Get-Content list.txt -Tail 2'],
    copyitem: ['Copy-Item config.txt config.bak'], moveitem: ['Move-Item virus.ps1 quarantine'], renameitem: ['Rename-Item draft.txt final.txt'],
    removeitem: ['Remove-Item temp -Recurse'], gethelp: ['Get-Help Get-ChildItem'], getcommand: ['Get-Command Net'], gethistory: ['Get-History'], clearhost: ['cls'],
    whoami: ['whoami'], hostname: ['hostname'], getdate: ['Get-Date'], getservice: ['Get-Service RemoteRegistry'],
    selectstring: ['Select-String -Pattern failed -Path system.log'], sortobject: ['Get-Content ips.txt | Sort-Object -Unique'],
    selectobject: ['Get-Content list.txt | Select-Object -First 3'], measureobject: ['Select-String failed system.log | Measure-Object -Line'],
    filehash: ['Get-FileHash setup.exe'], getprocess: ['Get-Process'], stopprocess: ['Stop-Process -Name miner'],
    stopservice: ['Stop-Service RemoteRegistry'], startservice: ['Start-Service wuauserv'], netip: ['Get-NetIPAddress'],
    testconnection: ['Test-Connection target.local'], resolvedns: ['Resolve-DnsName target.local'], nettcp: ['Get-NetTCPConnection -LocalPort 4444'],
    base: ['mkdir projects', 'New-Item projects\\readme.txt'],
    var: ['$name = "Ann"', '"Hello $name"'], math: ['$price = 250; $qty = 4; $price * $qty'], array: ['$servers = "web","db","cache"; $servers.Count'],
    if: ['$age = 20; if ($age -gt 18) { "adult" } else { "minor" }'], like: ['"report-2026.txt" -like "*.txt"'],
    foreach: ['foreach ($i in 1..5) { $i * 10 }'], while: ['$total = 0; for ($i = 1; $i -le 4; $i++) { $total += $i }; $total'],
    function: ['function Double($n) { return $n * 2 }', 'Double 21'],
    where: ['Get-ChildItem | Where-Object { $_.Length -gt 100 }'], foreachobject: ['Get-ChildItem | ForEach-Object { $_.Name.ToUpper() }'],
    sortselect: ['Get-ChildItem | Sort-Object Length -Descending | Select-Object -First 1 -ExpandProperty Name'], measure: ['1..10 | Measure-Object -Sum | Select-Object -ExpandProperty Sum'],
    pscalc: ['$a = 120; $b = 80; $c = 50; ($a + $b + $c) / 2', 'submit CT{125}'],
    psfizz: ['$total = 0; foreach ($i in 1..20) { if ($i % 2 -eq 0) { $total += $i } }; $total', 'submit CT{110}'],
    psobjects: ['Get-ChildItem logs | Sort-Object Length -Descending | Select-Object -First 1 -ExpandProperty Name', 'submit CT{db}'],
    psscript: ['function Vat($n) { return $n * 0.12 }', 'Vat 500', 'submit CT{60}'],
    hunt: ['Get-Content work\\cache\\flag.txt', 'submit CT{p0w3r_sh3ll_hunt3r}'],
    port: ['Get-NetTCPConnection', 'Stop-Process -Id 1337'],
    bruteforce: ['Select-String Accepted auth.log', 'Set-Content blocklist.txt -Value 10.0.0.66'],
    cleanup: ['Copy-Item access.log evidence', 'Remove-Item dropper.ps1'],
    needle: ['Select-String CT logs\\*.log', 'submit CT{s3l3ct_th3_str1ng}'],
    unique: ['Get-Content ips.txt | Sort-Object -Unique > unique.txt'],
    miner: ['Stop-Process -Name miner', 'Remove-Item downloads\\miner.exe'],
    lockdown: ['Stop-Service RemoteRegistry', 'Stop-Service WinRM', 'Start-Service wuauserv'],
    tampered: ['Get-FileHash release\\app2.exe', 'Remove-Item release\\app2.exe'],
  },
  bash: {
    run: ['bash hello.sh'], executable: ['chmod +x backup.sh', './backup.sh'], write: ["echo 'echo Hi!' > hi.sh", 'bash hi.sh'], args: ['bash greet.sh Aziz'],
    variable: ['city=Tashkent', 'echo $city'], export: ['GREETING=Salom', 'bash show.sh', 'export GREETING', 'bash show.sh'],
    substitution: ['count=$(ls | wc -l)', 'echo $count'], arithmetic: ['price=12', 'qty=5', 'total=$((price * qty))', 'echo $total'],
    read: ['read name', 'Aziz', 'echo "Hello, $name!"'], default: ['echo "Hello, ${user:-guest}!"', 'user=Aziz', 'echo "Hello, ${user:-guest}!"'],
    both: ['[[ -f notes.txt && -f todo.txt ]] && echo both || echo missing'], case: ['cmd=stop; case $cmd in start) echo starting;; stop) echo stopping;; *) echo unknown;; esac'],
    test: ['[ -f notes.txt ] && echo exists'], if: ['if [ -f report.txt ]; then echo ready; else echo missing; fi'],
    compare: ['age=20; if [ $age -ge 18 ]; then echo adult; else echo minor; fi'],
    for: ['for f in *.txt; do echo "file: $f"; done'], seq: ['sum=0; for i in $(seq 1 5); do sum=$((sum + i)); done; echo $sum'],
    while: ['n=3; while [ $n -ge 1 ]; do echo $n; n=$((n-1)); done'], function: ['hello() { echo "Hello, $1!"; }; hello Aziz'],
    exitcode: ['grep zzz notes.txt; echo $?'],
    greeter: ["echo 'echo Hello, $1!' > greet.sh", 'chmod +x greet.sh', './greet.sh Aziz'],
    vault: ['export PASSCODE=$(cat pass.txt)', 'bash vault.sh', 'submit CT{b4sh_3xp0rt3d}'],
    guard: ["echo 'if [ -f $1 ]; then echo found; else echo missing; fi' > check.sh", 'bash check.sh notes.txt', 'bash check.sh nope.txt'],
    logreport: ['for f in logs/*.log; do echo "$f: $(grep -c ERROR $f)"; done > report.txt'],
  },
  ssh: {
    keygen: ['ssh-keygen -t ed25519'], pubkey: ['cat ~/.ssh/id_ed25519.pub'], perms: ['chmod 600 ~/.ssh/old_key'],
    connect: ['ssh -i ~/.ssh/deploy_key deploy@10.1.0.5', 'yes'], command: ['ssh -i ~/.ssh/deploy_key deploy@web ls'],
    fingerprint: ['ssh-keygen -lf ~/.ssh/id_ed25519.pub'], known: ['cat ~/.ssh/known_hosts'], copyid: ['ssh-copy-id -i ~/.ssh/id_ed25519.pub agent@10.1.0.8'],
    authorized: ["ssh -i ~/.ssh/deploy_key deploy@web 'cat ~/.ssh/authorized_keys'"], port: ['ssh -i ~/.ssh/deploy_key -p 2222 deploy@10.1.0.6 hostname'],
    config: ["printf 'Host db\\n  HostName 10.1.0.6\\n  User deploy\\n  Port 2222\\n  IdentityFile ~/.ssh/deploy_key\\n' > ~/.ssh/config", 'ssh db hostname'],
    scpup: ['scp -i ~/.ssh/deploy_key report.txt deploy@10.1.0.5:'], scpdown: ['scp -i ~/.ssh/deploy_key deploy@10.1.0.5:notes.txt .'],
    jump: ["ssh -i ~/.ssh/deploy_key deploy@10.1.0.5 'cat secret.txt'", 'submit CT{ssh_jump_ok}'],
    locked: ['chmod 600 ~/.ssh/ops_key', "ssh -i ~/.ssh/ops_key ops@10.1.0.9 'cat vault.txt'", 'submit CT{ch3ck_k3y_p3rms}'],
    alias: ["printf 'Host vault\\n  HostName 10.1.0.7\\n  User ops\\n  Port 2200\\n  IdentityFile ~/.ssh/ops_key\\n' > ~/.ssh/config", 'ssh vault cat flag.txt', 'submit CT{conf1g_4lias}'],
  },
  soc: {
    count: ["grep -c 'Failed password' auth.log"], awk: ["awk '{print $1}' access.log"], uniq: ["awk '{print $1}' access.log | sort | uniq -c"],
    top: ["awk '{print $1}' access.log | sort | uniq -c | sort -rn | head -3"],
    fails: ["grep 'Failed password' auth.log | awk '{print $11}' | sort | uniq -c | sort -rn"],
    bruteforce: ["grep 'Failed password' auth.log | awk '{print $11}' | sort | uniq -c | sort -rn", 'submit CT{198_51_100_77}'],
    sqli: ['grep -i union access.log'], scan: ["grep ' 404 ' access.log | awk '{print $1}' | sort | uniq -c"], timeline: ['grep 198.51.100.23 access.log | head -1'],
    injection: ['grep -i union access.log', 'submit CT{192_0_2_77}'],
    iptables: ['sudo iptables -A INPUT -s 203.0.113.50 -j DROP'], iptablesl: ['sudo iptables -A INPUT -s 203.0.113.50 -j DROP', 'sudo iptables -L'],
    ufwdeny: ['sudo ufw deny from 198.51.100.77'], ufwlimit: ['sudo ufw limit 22/tcp'],
    flood: ['sudo iptables -A INPUT -s 203.0.113.50 -j DROP'],
  },
  web: {
    get: ['curl http://shop.local/'], headers: ['curl -i http://shop.local/'], head: ['curl -I http://shop.local/'], robots: ['curl http://shop.local/robots.txt'],
    query: ['curl "http://shop.local/search?q=phone"'], xss: ['curl "http://shop.local/search?q=<b>hi</b>"'],
    sqlerror: ["curl \"http://shop.local/login?user=ann'&pass=x\""], sqlbypass: ["curl \"http://shop.local/login?user=ann'--&pass=x\""],
    safexss: ['curl "http://safe.local/search?q=<b>hi</b>"'], safesql: ["curl \"http://safe.local/login?user=ann'--&pass=x\""],
    safeheaders: ['curl -I http://safe.local/'], idor: ['curl -H "Authorization: Bearer ann" http://shop.local/api/orders/3'],
    otherorder: ['for i in 1 2 3 4 5 6 7 8; do curl -H "Authorization: Bearer ann" http://shop.local/api/orders/$i; done', 'submit CT{1d0r_f0und}'],
    safeidor: ['curl -H "Authorization: Bearer ann" http://safe.local/api/orders/3'],
    recon: ['curl http://shop.local/robots.txt', 'curl http://shop.local/admin-backup', 'submit CT{r0b0ts_l34k}'],
    bypass: ["curl \"http://shop.local/login?user=admin'--&pass=x\"", 'submit CT{sql_1nj3ct_0wn3d}'],
    },
  hardening: {
    audit: ['grep PermitRootLogin sshd_config'], rootoff: ["sed -i 's/PermitRootLogin yes/PermitRootLogin no/' sshd_config"], keys: ['chmod 600 id_rsa'],
    lsl: ['ls -l id_rsa'], rmbak: ['rm id_rsa.bak'], ufwallow: ['sudo ufw allow 22'], ufwon: ['sudo ufw allow 22', 'sudo ufw enable', 'sudo ufw status'],
    stop: ['sudo systemctl stop nginx'], listen: ['ss -tuln'],
    ssh: ["sed -i 's/PermitRootLogin yes/PermitRootLogin no/' sshd_config", "sed -i 's/PasswordAuthentication yes/PasswordAuthentication no/' sshd_config"],
    hygiene: ['chmod 600 id_rsa', 'rm id_rsa.bak'],
    minimal: ['sudo systemctl stop nginx', 'sudo systemctl disable nginx'],
    firewall: ['sudo ufw allow 22', 'sudo ufw allow 443', 'sudo ufw deny 23', 'sudo ufw enable'],
  },
  netdef: {
    read: ['tshark -r capture.pcap'], ip: ['tshark -r capture.pcap -Y "ip.addr == 203.0.113.9"'], port: ['tshark -r capture.pcap -Y "tcp.port == 22"'],
    creds: ['tshark -r login.pcap -Y "frame contains password"'],
    count: ['tshark -r capture.pcap -Y \'frame contains [SYN]\' -e ip.src | sort | uniq -c | sort -rn'],
    dns: ['tshark -r dns.pcap -Y dns | grep exfil'], ufwdeny: ['sudo ufw deny from 203.0.113.9'],
    iptables: ['sudo iptables -A INPUT -s 203.0.113.9 -j DROP', 'sudo iptables -L'],
    scanner: ['tshark -r capture.pcap -Y \'frame contains [SYN]\' -e ip.src | sort | uniq -c | sort -rn', 'submit CT{203_0_113_9}'],
    cleartext: ['tshark -r login.pcap -Y "frame contains password"', 'submit CT{Winter2026}'],
    exfil: ['tshark -r dns.pcap -Y dns | grep exfil', 'echo Q1R7ZG5zX2xlYWt9 | base64 -d', 'submit CT{dns_leak}'],
    stop: ['tshark -r capture.pcap -e ip.src | sort | uniq -c | sort -rn | head -1', 'sudo ufw deny from 203.0.113.9'],
  },
  ir: {
    ps: ['ps aux'], accepted: ['grep Accepted auth.log'], timeline: ['grep 198.51.100.77 auth.log'], history: ['cat history.txt'],
    kill: ['kill 1337'], block: ['sudo ufw deny from 198.51.100.77'], hash: ['sha256sum auth.log'], rmcron: ['rm cron.d/update'],
    report: ['echo "Root login from 198.51.100.77 at 10:11" > report.txt'],
    identify: ['grep Accepted auth.log', 'submit CT{198_51_100_77}'], breach: ['grep 198.51.100.77 auth.log', 'submit CT{10_11}'],
    contain: ['kill 1337', 'sudo ufw deny from 198.51.100.77'], cleanup: ['rm cron.d/update', 'rm backdoor.sh'],
  },
  cloud: {
    whoami: ['aws sts get-caller-identity'], s3ls: ['aws s3 ls'], s3obj: ['aws s3 ls s3://customer-exports'],
    acl: ['aws s3api get-bucket-acl --bucket customer-exports'], private: ['aws s3api put-bucket-acl --bucket customer-exports --acl private'],
    users: ['aws iam list-users'], mfa: ['aws iam list-mfa-devices --user-name intern'], policies: ['aws iam list-attached-user-policies --user-name intern'],
    sg: ['aws ec2 describe-security-groups | grep 0.0.0.0/0'], revoke: ['aws ec2 revoke-security-group-ingress --group-id sg-web --protocol tcp --port 22 --cidr 0.0.0.0/0'],
    findleak: ['aws s3 ls', 'aws s3api get-bucket-acl --bucket customer-exports', 'submit CT{customer_exports}'],
    lockdown: ['aws s3api put-bucket-acl --bucket customer-exports --acl private'],
    leastpriv: ['aws iam detach-user-policy --user-name intern --policy-arn arn:aws:iam::aws:policy/AdministratorAccess'],
    closeports: ['aws ec2 revoke-security-group-ingress --group-id sg-web --protocol tcp --port 22 --cidr 0.0.0.0/0'],
  },
  python: {
    hello: ['python3 hello.py'], vars: ['python3 -c "x = 5; print(x * 2)"'], strings: ["python3 -c \"print('hello hacker'.upper())\""],
    listcomp: ['python3 -c "print([i * i for i in range(5)])"'], readlog: ["python3 -c \"print(open('auth.log').read().splitlines()[0])\""],
    scan: ['cat scan.py', 'python3 scan.py'], hash: ["python3 -c \"import hashlib; print(hashlib.sha256(b'hello').hexdigest())\""],
    pwlen: ["python3 -c \"print(len('Tr0ub4dor&3'))\""],
    failed: ["python3 -c \"print(len([l for l in open('auth.log').read().splitlines() if 'Failed' in l]))\""],
    crackpy: ["python3 -c \"import hashlib; print([w for w in open('words.txt').read().split() if hashlib.sha256(w.encode()).hexdigest() == '" + sha256('dragon') + "'])\"", 'submit CT{dragon}'],
  },
  forensics: {
    file: ['file holiday.jpg'], xxd: ['xxd invoice.pdf | head -1'], exif: ['exiftool photo.png'], gps: ['exiftool photo.png | grep GPS'],
    strings: ['strings tool.bin'], stringsgrep: ['strings tool.bin | grep https'], history: ['cat .bash_history'],
    disguised: ['file *', 'submit CT{holiday_jpg}'], author: ['exiftool threat.png', 'submit CT{mallory}'], payload: ['strings update.bin | grep CT', 'submit CT{str1ngs_r3v34l}'],
  },
  crypto: {
    sha256: ['sha256sum hello.txt'], md5: ['md5sum hello.txt'], pipehash: ['echo hello | sha256sum'], avalanche: ['sha256sum a.txt b.txt'],
    pwcheck: ['pwcheck 123456'], strong: ['pwcheck "correct-Horse-battery-9!"'], crack: ['crack hashes.txt words.txt'], salt: ['cat unsalted.txt salted.txt'],
    base64: ['base64 -d secret.b64'], rot13: ["cat msg.txt | tr 'A-Za-z' 'N-ZA-Mn-za-m'"],
    integrity: ['sha256sum *.bin', 'cat SHA256SUMS', 'submit CT{release_b_bin}'],
    cracker: ['crack users.txt wordlist.txt', 'submit CT{football}'],
    decode: ["base64 -d msg.b64 | tr 'A-Za-z' 'N-ZA-Mn-za-m'", 'submit CT{d0ubl3_3nc0d3d}'],
  },
  regex: {
    literal: ['grep error app.log'], start: ["grep '^ERROR' app.log"], end: ["grep 'failed$' app.log"], dot: ["grep 'c.t' words.txt"], class: ["grep 'item-[0-9]' ids.txt"],
    plus: ["grep -oE '[0-9]+' app.log"], alt: ["grep -E 'cat|dog' pets.txt"], braces: ["grep -E '^[0-9]{3}-[0-9]{4}$' phones.txt"], optional: ["grep -E 'colou?r' spell.txt"],
    group: ["grep -E '^(ha)+$' laugh.txt"], shorthand: ["grep -P '^\\w+@\\w+\\.\\w+$' emails.txt"], word: ['grep -w cat wordlist.txt'],
    sed: ["sed 's/cat/dog/' pets.txt"], backref: ["sed -E 's/([a-z]+)@([a-z]+)\\.com/\\2:\\1/' contacts.txt"], mask: ["sed -E 's/[0-9]{4} /**** /g' card.txt"], del: ["sed '/^#/d' config.txt"],
    tokens: ["grep -oE 'CT\\{[a-z0-9_]+\\}' audit.log", 'submit CT{gr3p_th3_t0k3n}'],
    attacker: ["grep Failed auth.log | grep -oE '[0-9]+\\.[0-9]+\\.[0-9]+\\.[0-9]+' | sort | uniq -c", 'submit CT{203_0_113_9}'],
    scrub: ["sed -i -E 's/[A-Za-z0-9_.]+@[A-Za-z0-9.]+/<hidden>/' clients.txt"],
  },
  sql: {
    tables: ['sqlite3 shop.db ".tables"'], select: ['sqlite3 shop.db "SELECT * FROM users;"'], columns: ['sqlite3 shop.db "SELECT name, city FROM users;"'],
    where: ['sqlite3 shop.db "SELECT * FROM users WHERE city = \'Tashkent\';"'], order: ['sqlite3 shop.db "SELECT name, age FROM users ORDER BY age DESC LIMIT 2;"'],
    like: ['sqlite3 shop.db "SELECT * FROM users WHERE name LIKE \'M%\';"'], logic: ['sqlite3 shop.db "SELECT * FROM users WHERE city IN (\'Tashkent\', \'Samarkand\') AND age > 25;"'],
    count: ['sqlite3 shop.db "SELECT COUNT(*) FROM users WHERE age > 30;"'], sum: ['sqlite3 shop.db "SELECT SUM(total) FROM orders;"'], group: ['sqlite3 shop.db "SELECT city, COUNT(*) FROM users GROUP BY city;"'],
    join: ['sqlite3 shop.db "SELECT users.name, orders.item FROM users JOIN orders ON users.id = orders.user_id;"'],
    insert: ['sqlite3 shop.db "INSERT INTO users VALUES (7, \'Bek\', \'Khiva\', 19, \'bek@mail.uz\');"'],
    update: ['sqlite3 shop.db "UPDATE users SET city = \'Tashkent\' WHERE name = \'Vali\';"'], delete: ['sqlite3 shop.db "DELETE FROM orders WHERE total < 20;"'],
    create: ['sqlite3 shop.db "CREATE TABLE products (id INTEGER, title TEXT, price INTEGER);"'],
    notes: ['sqlite3 notes.db "SELECT * FROM notes WHERE body LIKE \'%CT{%\';"', 'submit CT{sql_l1ke_m4gic}'],
    topspender: ['sqlite3 shop.db "SELECT users.name, SUM(orders.total) FROM users JOIN orders ON users.id = orders.user_id GROUP BY users.name ORDER BY SUM(orders.total) DESC LIMIT 1;"', 'submit CT{dilnoza_wins}'],
    spam: ['sqlite3 users.db "DELETE FROM orders WHERE user_id IN (2, 4);"', 'sqlite3 users.db "DELETE FROM users WHERE email LIKE \'%@spam.test\';"'],
  },
  nmap: {
    scan: ['nmap 10.0.0.5'], ping: ['ping -c 2 10.0.0.5'], ports: ['nmap -p 80 10.0.0.5'], versions: ['nmap -sV 10.0.0.5'], sweep: ['nmap -sn 10.0.0.0/24'],
    os: ['nmap -O 10.0.0.30'], allports: ['nmap -p- 10.0.0.7'], banner: ['nc 10.0.0.9 21'], read: ['tshark -r capture.pcap'], proto: ['tshark -r capture.pcap -Y http'],
    host: ['tshark -r capture.pcap -Y "ip.addr == 192.168.1.77"'], contains: ['tshark -r capture.pcap -Y "frame contains password"'],
    fields: ['tshark -r capture.pcap -T fields -e ip.src | sort | uniq'],
    recon: ['nmap -p 8080 10.0.0.0/24', 'curl http://10.0.0.12:8080', 'submit CT{sc4n_th3_n3t}'],
    hidden: ['nmap -p- vault', 'nc vault 40404', 'submit CT{n3tc4t_b4nner}'],
    leak: ['tshark -r leak.pcap -Y ftp', 'submit CT{sn1ff3d_ftp_cr3ds}'],
  },
  docker: {
    hello: ['docker run hello-world'], pull: ['docker pull alpine'], images: ['docker images'], run: ['docker run alpine echo hello'], ps: ['docker ps -a'],
    detach: ['docker run -d --name web nginx'], ports: ['docker run -d -p 8080:80 nginx', 'curl localhost:8080'], logs: ['docker logs web'],
    exec: ['docker exec web cat /usr/share/nginx/html/index.html'], interactive: ['docker run -it alpine sh', 'cat /etc/os-release', 'exit'],
    env: ['docker run -e MODE=prod alpine env'], stop: ['docker stop web'], start: ['docker start web'], rm: ['docker rm old', 'docker rm -f web'],
    dockerfile: ['docker build -t myapp .', 'docker run myapp'], volume: ['docker volume create data', 'docker run -v data:/data alpine echo saved'],
    network: ['docker network create backend', 'docker run -d --name api --network backend alpine sleep 300'], compose: ['cd shop', 'docker compose up -d'],
    webserver: ['docker run -d -p 8080:80 cyber/site:1.0', 'curl localhost:8080', 'submit CT{d0ck3r_p0rts}'], cleanup: ['docker rm old1 old2 old3'],
    rescue: ['docker logs api', 'docker rm api', 'docker run -d --name api -e DB_HOST=db cyber/api:2.0'],
  },
  git: {
    init: ['git init'], status: ['git status'], add: ['git add notes.txt'], commit: ['git commit -m "Add notes"'], log: ['git log --oneline'],
    diff: ['git diff'], restore: ['git restore app.txt'], unstage: ['git restore --staged passwords.txt'], reset: ['git reset --hard HEAD~1'],
    branch: ['git branch feature'], switch: ['git switch feature'], merge: ['git merge feature'],
    first: ['git init', 'git add app.txt', 'git commit -m first'],
    oops: ['git log', 'git reset --hard HEAD~1'],
    history: ['git log --oneline', 'git show HEAD~1', 'submit CT{g1t_r3m3mb3rs}'],
    conflict: ['git merge feature', 'echo mode=secure > config.txt', 'git add config.txt', 'git commit -m Merge'],
    gitignore: ['echo "*.log" > .gitignore', 'git status'], stash: ['git stash', 'git stash pop'], tag: ['git tag v1.0'], revert: ['git revert HEAD'],
    cherrypick: ['git cherry-pick feature'], rebase: ['git rebase main'], clone: ['git clone https://github.com/cyberterminal/demo.git'],
    remote: ['git remote add origin https://github.com/me/app.git', 'git remote -v'], push: ['git push'], pull: ['git pull'],
    hotfix: ['git cherry-pick feature'], sync: ['git pull', 'git push'],
  },
  windows: {
    move: ['move virus.bat quarantine'], rmdir: ['rmdir /s /q temp'], tree: ['tree /f'], cls: ['cls'], help: ['help copy'],
    history: ['history'], whoami: ['whoami'], hostname: ['hostname'], ver: ['ver'], systeminfo: ['systeminfo'], set: ['set'],
    date: ['date /t'], where: ['where ping'], findstr: ['findstr failed system.log'], more: ['type notes.txt | more'],
    sort: ['sort names.txt'], attrib: ['attrib +r passwords.txt'], tasklist: ['tasklist'], taskkill: ['taskkill /IM miner.exe /F'],
    ipconfig: ['ipconfig /all'], ping: ['ping target.local'], netstat: ['netstat -ano'],
    cd: ['cd docs\\reports'], dir: ['dir /a'], mkdir: ['md lab'], echo: ['echo buy milk > todo.txt'], type: ['type message.txt'],
    copy: ['copy config.txt config.bak'], ren: ['ren draft.txt final.txt'], del: ['del virus.bat'],
    base: ['mkdir projects', 'echo hi > projects\\readme.txt'],
    cleanup: ['taskkill /PID 1337 /F', 'del downloads\\miner.exe'],
    hunt: ['type work\\cache\\flag.txt', 'submit CT{4ttr1b_h1dd3n}'],
    needle: ['findstr CT logs\\app.log', 'submit CT{gr3p_1s_p0w3r}'],
    unhide: ['attrib -h docs\\payload.txt'],
    port: ['netstat -ano', 'taskkill /PID 1337 /F'],
    bruteforce: ['findstr Accepted auth.log', 'echo 10.0.0.66 > blocklist.txt'],
    pieces: ['type work\\part1.txt', 'type work\\cache\\part2.txt', 'submit CT{sp11t_4nd_h1dd3n}'],
  },
};

for (const os of ['linux', 'macos', 'windows', 'powershell', 'git', 'bash', 'docker', 'nmap', 'sql', 'regex', 'ssh', 'soc', 'web', 'crypto', 'forensics', 'hardening', 'netdef', 'ir', 'cloud', 'python'] as const) {
  for (const item of [...levels[os].lessons, ...levels[os].challenges]) {
    test(`${os} ${item.id}: solvable, and not solved before the last step`, () => {
      const shell = createShell(item.setup, os, item.hidden);
      const passed = solutions[os][item.id].map((line) => {
        const result = execute(shell, line);
        // diff farq topsa ataylab "muvaffaqiyatsiz" kod qaytaradi
        assert.ok(result.ok || item.id === 'open' || item.id === 'diff' || line === 'git merge feature' && item.id === 'conflict', `${line}: ${result.output}`);
        return item.check(shell, line, result);
      });
      assert.deepEqual(passed, solutions[os][item.id].map((_, i, all) => i === all.length - 1));
    });
  }
}

test('task ids are unique within each system', () => {
  for (const os of ['linux', 'macos', 'windows', 'powershell', 'git', 'bash', 'docker', 'nmap', 'sql', 'regex', 'ssh', 'soc', 'web', 'crypto', 'forensics', 'hardening', 'netdef', 'ir', 'cloud', 'python'] as const) {
    const ids = [...levels[os].lessons, ...levels[os].challenges].map((i) => i.id);
    assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [], os);
  }
});

test('every section ends with a challenge and every challenge is placed once', async () => {
  const { sectionsOf } = await import('../game');
  for (const os of ['linux', 'macos', 'windows', 'powershell', 'git', 'bash', 'docker', 'nmap', 'sql', 'regex', 'ssh', 'soc', 'web', 'crypto', 'forensics', 'hardening', 'netdef', 'ir', 'cloud', 'python'] as const) {
    const sections = sectionsOf(os);
    for (const section of sections) assert.ok('points' in section.entries.at(-1)!, `${os} ${section.id}`);
    const placed = sections.flatMap((s) => s.entries).filter((e) => 'points' in e).map((e) => e.id).sort();
    assert.deepEqual(placed, levels[os].challenges.map((c) => c.id).sort(), os);
  }
});
