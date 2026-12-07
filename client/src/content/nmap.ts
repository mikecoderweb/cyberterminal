// Tarmoq yo'nalishi: Nmap bilan skanerlash va Wireshark (tshark) bilan paketlarni o'qish
import type { Tree } from '../terminal/fs';
import { netFolder, pcap, type Host } from '../terminal/net';
import type { Challenge, Check, Lesson, Text } from './recruit';

const t = (uz: string, en: string, ru: string): Text => ({ uz, en, ru });

const lesson = (
  id: string, command: string, full: string, syntax: string, what: Text, when: Text, task: Text,
  setup: Tree, check: Check, extra: Pick<Lesson, 'group'> = {},
): Lesson => ({ id, command, full, syntax, what, when, task, setup, check, ...extra });

const ran = (line: string, tool: string, ...flags: string[]) => {
  const parts = line.trim().split(/\s+/);
  return parts[0] === tool && flags.every((f) => parts.includes(f));
};

const web = '<html><body><h1>Dev server</h1><p>Build 42 — internal use only</p></body></html>';
const LAB: Host[] = [
  { ip: '10.0.0.1', name: 'router', os: 'Linux 3.2 - 4.9', ports: [{ port: 53, service: 'domain', version: 'dnsmasq 2.80' }, { port: 80, service: 'http', version: 'lighttpd 1.4.55' }], web: { 80: '<h1>Router admin</h1>' } },
  { ip: '10.0.0.5', name: 'server', os: 'Linux 5.4 - 5.15', ports: [{ port: 22, service: 'ssh', version: 'OpenSSH 8.9p1 Ubuntu' }, { port: 80, service: 'http', version: 'nginx 1.18.0' }, { port: 3306, service: 'mysql', version: 'MySQL 8.0.32' }], web: { 80: '<h1>Welcome to nginx!</h1>' } },
  { ip: '10.0.0.7', name: 'dev', os: 'Linux 5.4 - 5.15', ports: [{ port: 22, service: 'ssh', version: 'OpenSSH 8.2p1' }, { port: 8080, service: 'http-proxy', version: 'Node.js Express' }, { port: 31337, service: 'Elite', version: 'unknown service', banner: 'DEV BACKDOOR v0.1 — remove before release' }], web: { 8080: web } },
  { ip: '10.0.0.9', name: 'files', os: 'Linux 4.15', ports: [{ port: 21, service: 'ftp', version: 'vsftpd 3.0.3', banner: '220 (vsFTPd 3.0.3)' }, { port: 445, service: 'microsoft-ds', version: 'Samba smbd 4.6' }] },
  { ip: '10.0.0.20', name: 'old-pc', up: false, ports: [] },
  { ip: '10.0.0.30', name: 'desk', os: 'Microsoft Windows 10 1903 - 21H2', ttl: 128, ports: [{ port: 445, service: 'microsoft-ds', version: 'Windows 10 SMB' }, { port: 3389, service: 'ms-wbt-server', version: 'Microsoft Terminal Services' }] },
];

const CAPTURE = pcap([
  ['0.000000', '192.168.1.50', '192.168.1.1', 'DNS', 'Standard query A shop.local'],
  ['0.010000', '192.168.1.1', '192.168.1.50', 'DNS', 'Standard query response A 192.168.1.20'],
  ['0.020000', '192.168.1.50', '192.168.1.20', 'TCP', '49152 → 80 [SYN]'],
  ['0.021000', '192.168.1.20', '192.168.1.50', 'TCP', '80 → 49152 [SYN, ACK]'],
  ['0.022000', '192.168.1.50', '192.168.1.20', 'HTTP', 'GET /login HTTP/1.1'],
  ['0.030000', '192.168.1.20', '192.168.1.50', 'HTTP', 'HTTP/1.1 200 OK (text/html)'],
  ['0.050000', '192.168.1.50', '192.168.1.20', 'HTTP', 'POST /login HTTP/1.1 (username=admin&password=hunter2)'],
  ['0.060000', '192.168.1.20', '192.168.1.50', 'HTTP', 'HTTP/1.1 302 Found'],
  ['0.100000', '192.168.1.77', '192.168.1.1', 'ICMP', 'Echo (ping) request'],
  ['0.101000', '192.168.1.1', '192.168.1.77', 'ICMP', 'Echo (ping) reply'],
  ['0.200000', '192.168.1.50', '192.168.1.30', 'FTP', 'Request: USER bob'],
  ['0.210000', '192.168.1.50', '192.168.1.30', 'FTP', 'Request: PASS letmein'],
  ['0.220000', '192.168.1.30', '192.168.1.50', 'FTP', 'Response: 230 Login successful'],
  ['0.300000', '192.168.1.50', '192.168.1.20', 'TCP', '49153 → 22 [SYN]'],
]);

const lab = (files: Tree = {}) => netFolder({ hosts: LAB }, { 'capture.pcap': CAPTURE, ...files });

export const nmapLessons: Lesson[] = [
  lesson('scan', 'nmap', 'port scanner', 'nmap <host>',
    t('nmap xostning ochiq portlarini topadi: har bir ochiq port ortida bir xizmat (ssh, http...) ishlab turibdi.', 'nmap finds the open ports of a host: behind each open port a service (ssh, http...) is listening.', 'nmap находит открытые порты хоста: за каждым открытым портом работает служба (ssh, http...).'),
    t('Tarmoqdagi qurilma nimani ochiq qoldirganini bilişda: har qanday xavfsizlik tekşiruvi şundan boşlanadi.', 'To learn what a device exposes: every security check starts here.', 'Чтобы узнать, что выставляет устройство: с этого начинается любая проверка безопасности.'),
    t('10.0.0.5 manzilini skanerlang.', 'Scan the address 10.0.0.5.', 'Просканируйте адрес 10.0.0.5.'),
    lab(), (_s, line, r) => r.ok && ran(line, 'nmap') && line.includes('10.0.0.5') && r.output.includes('22/tcp')),
  lesson('ping', 'ping', 'is the host alive', 'ping -c 2 <host>',
    t('ping xost javob berayotganini tekşiradi. -c nechta paket yuborişni bildiradi.', 'ping checks that a host answers. -c sets how many packets to send.', 'ping проверяет, отвечает ли хост. -c задаёт число пакетов.'),
    t('Skanerlaşdan oldin xost tirikligini bilişda.', 'To see that a host is alive before scanning it.', 'Чтобы узнать, жив ли хост, прежде чем сканировать.'),
    t('10.0.0.5 ga 2 ta ping yuboring.', 'Send 2 pings to 10.0.0.5.', 'Отправьте 2 пинга на 10.0.0.5.'),
    lab(), (_s, line, r) => r.ok && ran(line, 'ping', '-c') && r.output.includes('bytes from 10.0.0.5')),
  lesson('ports', '-p', 'choose ports', 'nmap -p 22,80 <host>',
    t('-p faqat sanalgan portlarni tekşiradi: vergul bilan ro\'yxat yoki 1-1000 kabi oraliq.', '-p scans only the ports you list: a comma list or a range such as 1-1000.', '-p сканирует только указанные порты: список через запятую или диапазон, например 1-1000.'),
    t('Kerakli portni tez va jim tekşiriş uçun.', 'To check one port quickly and quietly.', 'Чтобы быстро и тихо проверить нужный порт.'),
    t('server (10.0.0.5) ning faqat 80-portini skanerlang.', 'Scan only port 80 of server (10.0.0.5).', 'Просканируйте только порт 80 хоста server (10.0.0.5).'),
    lab(), (_s, line, r) => r.ok && ran(line, 'nmap', '-p') && /-p\s*80\b/.test(line) && r.output.includes('80/tcp') && !r.output.includes('22/tcp')),
  lesson('versions', '-sV', 'service versions', 'nmap -sV <host>',
    t('-sV har bir xizmatning dastur nomi va versiyasini aniqlaydi. Eski versiya — zaif joy bölişi mumkin.', '-sV detects the program and version behind each service. An old version may be a weak spot.', '-sV определяет программу и версию каждой службы. Старая версия может быть уязвимостью.'),
    t('Qaysi dastur va qaysi versiya ishlayotganini bilişda.', 'To know which program and version is running.', 'Чтобы узнать, какая программа и версия работает.'),
    t('server ni versiyalar bilan skanerlang.', 'Scan server with version detection.', 'Просканируйте server с определением версий.'),
    lab(), (_s, line, r) => r.ok && ran(line, 'nmap', '-sV') && r.output.includes('nginx 1.18.0'), { group: 'scanning' }),
  lesson('sweep', '-sn', 'ping sweep', 'nmap -sn 10.0.0.0/24',
    t('-sn portlarni skanerlamay, faqat qaysi xostlar tirik ekanini aytadi. 10.0.0.0/24 — shu tarmoqdagi 254 ta manzil.', '-sn skips ports and only lists which hosts are alive. 10.0.0.0/24 means all 254 addresses of this network.', '-sn не сканирует порты, а лишь показывает, какие хосты живы. 10.0.0.0/24 — все 254 адреса этой сети.'),
    t('Tarmoqda qanday qurilmalar borligini xaritalaşda.', 'To map which devices exist on a network.', 'Чтобы составить карту устройств в сети.'),
    t('10.0.0.0/24 tarmog\'ida tirik xostlarni toping.', 'Find the live hosts on 10.0.0.0/24.', 'Найдите живые хосты в сети 10.0.0.0/24.'),
    lab(), (_s, line, r) => r.ok && ran(line, 'nmap', '-sn') && line.includes('10.0.0.0/24') && r.output.includes('10.0.0.9') && !r.output.includes('/tcp'), { group: 'scanning' }),
  lesson('os', '-O', 'operating system guess', 'nmap -O <host>',
    t('-O javoblarning o\'ziga xos belgilaridan xostning operatsion tizimini taxmin qiladi.', '-O guesses the operating system of a host from the quirks of its replies.', '-O угадывает операционную систему хоста по особенностям ответов.'),
    t('Hujum yoki himoya rejasini tizimga qarab tanlaşda.', 'To pick an attack or defence plan that fits the system.', 'Чтобы выбирать план атаки или защиты под систему.'),
    t('10.0.0.30 qanday tizim ekanini aniqlang.', 'Find out which system 10.0.0.30 runs.', 'Определите, какая система на 10.0.0.30.'),
    lab(), (_s, line, r) => r.ok && ran(line, 'nmap', '-O') && r.output.includes('Windows 10'), { group: 'scanning' }),
  lesson('allports', '-p-', 'all 65535 ports', 'nmap -p- <host>',
    t('Odatda nmap eng mashhur portlarnigina tekşiradi. -p- hamma 65535 portni ko\'radi: yashirin xizmatlar shu yerda topiladi.', 'By default nmap only checks the most popular ports. -p- covers all 65535: hidden services show up here.', 'По умолчанию nmap проверяет лишь популярные порты. -p- охватывает все 65535: здесь находятся скрытые службы.'),
    t('G\'alati portda yashiringan xizmatni topişda.', 'To find a service hiding on an odd port.', 'Чтобы найти службу, спрятанную на нестандартном порту.'),
    t('dev (10.0.0.7) ning hamma portlarini skanerlang.', 'Scan every port of dev (10.0.0.7).', 'Просканируйте все порты хоста dev (10.0.0.7).'),
    lab(), (_s, line, r) => r.ok && ran(line, 'nmap', '-p-') && r.output.includes('31337/tcp'), { group: 'scanning' }),
  lesson('banner', 'nc', 'grab a banner', 'nc <host> <port>',
    t('nc (netcat) portga ulanadi. Ko\'p xizmatlar ulanganda o\'zini tanishtiradi — bu banner deyiladi. nc -zv esa faqat port ochiqligini tekşiradi.', 'nc (netcat) connects to a port. Many services introduce themselves on connect: that is the banner. nc -zv only checks that a port is open.', 'nc (netcat) подключается к порту. Многие службы представляются при подключении — это баннер. nc -zv лишь проверяет, открыт ли порт.'),
    t('Nmap aniqlay olmagan xizmatni qo\'lda aniqlaşda.', 'To identify by hand a service nmap could not.', 'Чтобы вручную определить службу, которую nmap не распознал.'),
    t('files (10.0.0.9) ning 21-portidagi bannerni oling.', 'Grab the banner on port 21 of files (10.0.0.9).', 'Получите баннер порта 21 на хосте files (10.0.0.9).'),
    lab(), (_s, line, r) => r.ok && ran(line, 'nc') && !line.includes('-z') && line.includes('10.0.0.9') && r.output.includes('vsFTPd'), { group: 'scanning' }),

  lesson('read', 'tshark -r', 'read a capture', 'tshark -r capture.pcap',
    t('Wireshark\'ning buyruq qatori nusxasi tshark yozib olingan paketlarni (.pcap) o\'qiydi: kim kimga, qaysi protokolda nima yuborgan.', 'tshark, the command-line Wireshark, reads recorded packets (.pcap): who sent what to whom over which protocol.', 'tshark — консольная версия Wireshark — читает записанные пакеты (.pcap): кто кому что отправил и по какому протоколу.'),
    t('Tarmoq muammosi yoki hujumdan keyin nima bölganini tiklaşda.', 'To reconstruct what happened after a network problem or attack.', 'Чтобы восстановить, что произошло после сбоя или атаки.'),
    t('capture.pcap faylini oçing.', 'Open the file capture.pcap.', 'Откройте файл capture.pcap.'),
    lab(), (_s, line, r) => r.ok && /^tshark -r capture\.pcap$/.test(line.trim()) && r.output.includes('DNS'), { group: 'packets' }),
  lesson('proto', '-Y', 'display filter', 'tshark -r capture.pcap -Y http',
    t('-Y filtr beradi: faqat shartga mos paketlar çiqadi. Eng oddiy filtr — protokol nomi (http, dns, ftp, icmp).', '-Y applies a display filter: only matching packets are shown. The simplest filter is a protocol name (http, dns, ftp, icmp).', '-Y задаёт фильтр: показываются только подходящие пакеты. Простейший фильтр — имя протокола (http, dns, ftp, icmp).'),
    t('Minglab paket ichidan keraklisini ajratib olişda.', 'To pick the relevant packets out of thousands.', 'Чтобы выбрать нужные пакеты из тысяч.'),
    t('Faqat HTTP paketlarini körsating.', 'Show only the HTTP packets.', 'Покажите только HTTP-пакеты.'),
    lab(), (_s, line, r) => r.ok && ran(line, 'tshark', '-Y', 'http') && r.output.includes('GET /login') && !r.output.includes('DNS'), { group: 'packets' }),
  lesson('host', 'ip.addr', 'filter by address', 'tshark -r capture.pcap -Y "ip.addr == 192.168.1.77"',
    t('ip.addr == manzil shu manzilga yoki undan ketgan hamma paketlarni ajratadi. ip.src — faqat jo\'natuvçi, ip.dst — faqat qabul qiluvçi.', 'ip.addr == address keeps every packet to or from that address. ip.src is only the sender, ip.dst only the receiver.', 'ip.addr == адрес оставляет все пакеты к этому адресу и от него. ip.src — только отправитель, ip.dst — только получатель.'),
    t('Bitta shubhali qurilmaning harakatini kuzatişda.', 'To follow the activity of one suspicious device.', 'Чтобы проследить за действиями одного подозрительного устройства.'),
    t('192.168.1.77 manzilining paketlarini körsating.', 'Show the packets of 192.168.1.77.', 'Покажите пакеты адреса 192.168.1.77.'),
    lab(), (_s, line, r) => r.ok && ran(line, 'tshark', '-Y') && line.includes('192.168.1.77') && r.output.includes('Echo (ping) request') && !r.output.includes('HTTP'), { group: 'packets' }),
  lesson('contains', 'frame contains', 'search the content', 'tshark -r capture.pcap -Y "frame contains password"',
    t('frame contains "so\'z" paket ichida shu so\'z bor-yöqligini tekşiradi. Şifrlanmagan protokollarda parollar şu yöl bilan topiladi.', 'frame contains "word" checks whether a packet holds that word. This is how passwords are found in unencrypted protocols.', 'frame contains "слово" проверяет, есть ли слово в пакете. Так находят пароли в незашифрованных протоколах.'),
    t('Ochiq matnda yuborilgan maxfiy ma\'lumotni topişda (va nima uçun HTTPS kerakligini tüşunişda).', 'To spot secrets sent in plain text (and see why HTTPS matters).', 'Чтобы найти секреты, отправленные открытым текстом (и понять, зачем нужен HTTPS).'),
    t('Ichida «password» so\'zi bor paketni toping.', 'Find the packet that contains the word "password".', 'Найдите пакет со словом «password».'),
    lab(), (_s, line, r) => r.ok && ran(line, 'tshark', '-Y') && /contains\s+"?password"?/.test(line) && r.output.includes('password=hunter2'), { group: 'packets' }),
  lesson('fields', '-T fields', 'pick columns', 'tshark -r capture.pcap -T fields -e ip.src | sort | uniq',
    t('-T fields -e maydon har bir paketdan faqat tanlangan ustunni çiqaradi. sort va uniq bilan kim eng ko\'p gaplaşganini sanasa böladi.', '-T fields -e field prints only the chosen column of every packet. With sort and uniq you can see who talks the most.', '-T fields -e поле выводит из каждого пакета только выбранный столбец. С sort и uniq видно, кто общается больше всех.'),
    t('Katta yozuvdan qisqa xulosa olişda.', 'To get a short summary from a large capture.', 'Чтобы получить короткую сводку из большой записи.'),
    t('Jo\'natuvçi manzillarning noyob röyxatini oling (-e ip.src, sort, uniq).', 'Get the unique list of sender addresses (-e ip.src, sort, uniq).', 'Получите уникальный список адресов отправителей (-e ip.src, sort, uniq).'),
    lab(), (_s, line, r) => r.ok && line.includes('-T fields') && line.includes('-e ip.src') && line.includes('uniq') && r.output.trim().split('\n').length === 5, { group: 'packets' }),
];

const FLAGS = { recon: 'CT{sc4n_th3_n3t}', hidden: 'CT{n3tc4t_b4nner}', leak: 'CT{sn1ff3d_ftp_cr3ds}' };

const challenge = (id: string, difficulty: 1 | 2 | 3, points: number, title: Text, story: Text, task: Text, setup: Tree, hints: Text[], flag: string): Challenge => ({
  id, difficulty, points, title, story, task, setup, hints, check: (_s, line) => line === `submit ${flag}`,
});

const reconHosts: Host[] = [
  { ip: '10.0.0.1', name: 'router', ports: [{ port: 80, service: 'http' }], web: { 80: '<h1>Router</h1>' } },
  { ip: '10.0.0.5', name: 'server', ports: [{ port: 22, service: 'ssh' }, { port: 80, service: 'http' }], web: { 80: '<h1>Welcome</h1>' } },
  { ip: '10.0.0.12', ports: [{ port: 8080, service: 'http-proxy', version: 'Node.js' }], web: { 8080: `<h1>Staging</h1>\n<!-- ${FLAGS.recon} -->` } },
  { ip: '10.0.0.30', ports: [{ port: 3389, service: 'ms-wbt-server' }] },
];

export const nmapChallenges: Challenge[] = [
  challenge('recon', 2, 200,
    t('Yashirin staging', 'The hidden staging box', 'Скрытый staging'),
    t('Kimdir 10.0.0.0/24 tarmog\'ida 8080-portda sinov saytini qoldirgan. Uning kim ekani noma\'lum.', 'Someone left a test site on port 8080 somewhere in 10.0.0.0/24. Nobody knows which machine.', 'Кто-то оставил тестовый сайт на порту 8080 где-то в сети 10.0.0.0/24. Какая это машина — неизвестно.'),
    t('Hamma tarmoqda 8080-portni qidiring, saytni curl bilan oçing va flagni submit CT{...} bilan yuboring.', 'Search the whole network for port 8080, open the site with curl and send the flag with submit CT{...}.', 'Найдите порт 8080 во всей сети, откройте сайт через curl и отправьте флаг через submit CT{...}.'),
    netFolder({ hosts: reconHosts }),
    [t('nmap -p 8080 10.0.0.0/24', 'nmap -p 8080 10.0.0.0/24', 'nmap -p 8080 10.0.0.0/24'), t('Ochiq çiqqan xostga curl http://IP:8080', 'curl http://IP:8080 on the host that shows it open', 'curl http://IP:8080 на хосте, где порт открыт')],
    FLAGS.recon),
  challenge('hidden', 2, 250,
    t('Yashirin eşik', 'The hidden door', 'Скрытая дверь'),
    t('vault (10.0.0.40) da oddiy skaner faqat SSH ni körsatadi, lekin xodimlar boşqa xizmat ham bor deyişadi.', 'A normal scan of vault (10.0.0.40) shows only SSH, yet staff swear there is another service.', 'Обычное сканирование vault (10.0.0.40) показывает только SSH, но сотрудники уверяют, что есть ещё служба.'),
    t('Hamma portlarni skanerlang, topilgan portga nc bilan ulanib, bannerdagi flagni submit CT{...} bilan yuboring.', 'Scan all ports, connect to the new one with nc and send the flag from the banner with submit CT{...}.', 'Просканируйте все порты, подключитесь к найденному через nc и отправьте флаг из баннера через submit CT{...}.'),
    netFolder({ hosts: [{ ip: '10.0.0.40', name: 'vault', ports: [{ port: 22, service: 'ssh', version: 'OpenSSH 8.9p1' }, { port: 40404, service: 'unknown', banner: `ACCESS GRANTED ${FLAGS.hidden}` }] }] }),
    [t('nmap -p- vault', 'nmap -p- vault', 'nmap -p- vault'), t('nc vault 40404', 'nc vault 40404', 'nc vault 40404')],
    FLAGS.hidden),
  challenge('leak', 3, 300,
    t('Ochiq parol', 'The plain-text password', 'Пароль открытым текстом'),
    t('Xavfsizlik jamoasi tarmoqni yozib oldi (leak.pcap). Hamkasb FTP orqali kirgan, parol esa… ochiq yuborilgan.', 'Security recorded the network (leak.pcap). A colleague logged in over FTP, and the password went out in the clear.', 'Служба безопасности записала трафик (leak.pcap). Коллега входил по FTP, и пароль ушёл открытым текстом.'),
    t('FTP paketlaridan parolni toping va submit CT{...} bilan yuboring.', 'Find the password in the FTP packets and send it with submit CT{...}.', 'Найдите пароль в FTP-пакетах и отправьте его через submit CT{...}.'),
    netFolder({ hosts: [] }, {
      'leak.pcap': pcap([
        ['0.000000', '172.16.0.8', '172.16.0.2', 'TCP', '50100 → 21 [SYN]'],
        ['0.010000', '172.16.0.2', '172.16.0.8', 'FTP', 'Response: 220 FTP server ready'],
        ['0.020000', '172.16.0.8', '172.16.0.2', 'FTP', 'Request: USER alice'],
        ['0.030000', '172.16.0.8', '172.16.0.2', 'FTP', `Request: PASS ${FLAGS.leak}`],
        ['0.040000', '172.16.0.2', '172.16.0.8', 'FTP', 'Response: 230 Login successful'],
        ['0.050000', '172.16.0.9', '172.16.0.1', 'DNS', 'Standard query A update.example.com'],
      ]),
    }),
    [t('tshark -r leak.pcap -Y ftp', 'tshark -r leak.pcap -Y ftp', 'tshark -r leak.pcap -Y ftp'), t('PASS bilan boşlanuvçi qatorga qarang.', 'Look at the line that starts with PASS.', 'Смотрите строку, которая начинается с PASS.')],
    FLAGS.leak),
];

export const nmapPlayground: Tree = lab({ 'readme.txt': 'Network practice. Hosts live on 10.0.0.0/24. Type help.\n' });
