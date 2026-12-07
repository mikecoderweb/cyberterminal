// Network Defense yönalişi: tarmoq trafigini tahlil qilib, hujumni topiş va bloklaş (hammasi simulyatsiya)
import type { Tree } from '../terminal/fs';
import { netFolder, pcap, type Host } from '../terminal/net';
import type { Challenge, Check, Lesson, Text } from './recruit';

const t = (uz: string, en: string, ru: string): Text => ({ uz, en, ru });

const lesson = (
  id: string, command: string, full: string, syntax: string, what: Text, when: Text, task: Text,
  setup: Tree, check: Check, extra: Pick<Lesson, 'group'> = {},
): Lesson => ({ id, command, full, syntax, what, when, task, setup, check, ...extra });

const challenge = (id: string, difficulty: 1 | 2 | 3, points: number, title: Text, story: Text, task: Text, setup: Tree, hints: Text[], check: Check): Challenge => ({
  id, difficulty, points, title, story, task, setup, hints, check,
});

const out = (r: { output: string }) => r.output.trim();
const first = (line: string) => line.trim().split(/\s+/)[0];

const HOSTS: Host[] = [{ ip: '10.0.0.5', name: 'server', os: 'Linux 5.4 - 5.15', ports: [{ port: 22, service: 'ssh', version: 'OpenSSH 8.9p1' }, { port: 80, service: 'http', version: 'nginx 1.18.0' }] }];

// capture.pcap: oddiy trafik + 203.0.113.9 manzildan port skanerlash
const SCAN = pcap([
  ['0.013000', '10.0.0.2', '10.0.0.5', 'TCP', '50122 → 443 [SYN]'],
  ['0.026000', '10.0.0.5', '10.0.0.2', 'TCP', '443 → 50122 [SYN, ACK]'],
  ['0.039000', '203.0.113.9', '10.0.0.5', 'TCP', '44021 → 21 [SYN]'],
  ['0.052000', '203.0.113.9', '10.0.0.5', 'TCP', '44022 → 22 [SYN]'],
  ['0.065000', '203.0.113.9', '10.0.0.5', 'TCP', '44023 → 23 [SYN]'],
  ['0.078000', '203.0.113.9', '10.0.0.5', 'TCP', '44025 → 25 [SYN]'],
  ['0.091000', '203.0.113.9', '10.0.0.5', 'TCP', '44053 → 53 [SYN]'],
  ['0.104000', '203.0.113.9', '10.0.0.5', 'TCP', '44080 → 80 [SYN]'],
  ['0.117000', '203.0.113.9', '10.0.0.5', 'TCP', '44110 → 110 [SYN]'],
  ['0.130000', '203.0.113.9', '10.0.0.5', 'TCP', '44139 → 139 [SYN]'],
  ['0.143000', '203.0.113.9', '10.0.0.5', 'TCP', '44443 → 443 [SYN]'],
  ['0.156000', '203.0.113.9', '10.0.0.5', 'TCP', '44445 → 445 [SYN]'],
  ['0.169000', '203.0.113.9', '10.0.0.5', 'TCP', '44306 → 3306 [SYN]'],
  ['0.182000', '203.0.113.9', '10.0.0.5', 'TCP', '44389 → 3389 [SYN]'],
  ['0.195000', '203.0.113.9', '10.0.0.5', 'TCP', '44080 → 8080 [SYN]'],
  ['0.208000', '10.0.0.5', '203.0.113.9', 'TCP', '22 → 44022 [SYN, ACK]'],
  ['0.221000', '10.0.0.5', '203.0.113.9', 'TCP', '80 → 44080 [SYN, ACK]'],
  ['0.234000', '10.0.0.2', '10.0.0.5', 'HTTP', 'GET /index.html HTTP/1.1'],
  ['0.247000', '10.0.0.5', '10.0.0.2', 'HTTP', 'HTTP/1.1 200 OK (text/html)']
]);

// dns.pcap: oddiy so'rovlar va «exfil.bad.example» ga ketayotgan shubhali uzun so'rov
const DNS = pcap([
  ['0.010000', '10.0.0.2', '10.0.0.1', 'DNS', 'Standard query A www.example.com'],
  ['0.020000', '10.0.0.1', '10.0.0.2', 'DNS', 'Standard query response A 93.184.216.34'],
  ['0.100000', '10.0.0.7', '10.0.0.1', 'DNS', 'Standard query TXT Q1R7ZG5zX2xlYWt9.exfil.bad.example'],
  ['0.120000', '10.0.0.2', '10.0.0.1', 'DNS', 'Standard query A update.example.org'],
  ['0.140000', '10.0.0.7', '10.0.0.1', 'DNS', 'Standard query TXT aGVsbG8.exfil.bad.example'],
]);

// login.pcap: shifrlanmagan HTTP orqali ketayotgan parol
const LOGIN = pcap([
  ['0.010000', '10.0.0.2', '10.0.0.5', 'HTTP', 'GET /login HTTP/1.1'],
  ['0.030000', '10.0.0.5', '10.0.0.2', 'HTTP', 'HTTP/1.1 200 OK (text/html)'],
  ['0.050000', '10.0.0.2', '10.0.0.5', 'HTTP', 'POST /login HTTP/1.1 (user=ann&password=Winter2026!)'],
  ['0.070000', '10.0.0.2', '10.0.0.5', 'TLS', '50500 → 443 Client Hello'],
]);

const lab = (extra: Tree = {}): Tree => netFolder({ hosts: HOSTS }, { 'capture.pcap': SCAN, 'dns.pcap': DNS, 'login.pcap': LOGIN, ...extra });

export const netdefLessons: Lesson[] = [
  lesson('read', 'tshark -r', 'read a capture', 'tshark -r capture.pcap',
    t('Tarmoq himoyasi trafikni tahlil qilişdan boşlanadi. Wireshark\'ning terminaldagi ukasi tshark yozib olingan trafik faylini (capture.pcap) o\'qiydi: har qator — bitta paket: kim, kimga, qaysi protokolda.', 'Network defence starts with reading traffic. tshark, the terminal sibling of Wireshark, reads a recorded capture (capture.pcap): each line is one packet: who, to whom, which protocol.', 'Сетевая защита начинается с анализа трафика. tshark — консольный брат Wireshark — читает записанный дамп (capture.pcap): каждая строка — пакет: кто, кому, по какому протоколу.'),
    t('Hodisadan keyin «tarmoqda nima bölgan?» degan savolga javob beriş uçun.', 'To answer "what happened on the network?" after an incident.', 'Чтобы ответить «что происходило в сети?» после инцидента.'),
    t('capture.pcap ni oxirigaça o\'qing.', 'Read capture.pcap.', 'Прочитайте capture.pcap.'),
    lab(), (_s, line, r) => r.ok && /tshark\s+-r\s+capture\.pcap\s*$/.test(line) && out(r).includes('GET /index.html')),
  lesson('ip', 'tshark -Y', 'filter by address', 'tshark -r capture.pcap -Y "ip.addr == 203.0.113.9"',
    t('Minglab paket ichidan keraklisini -Y filtri ajratadi. «ip.addr == manzil» shu manzil bilan bog\'liq hamma paketni körsatadi (jo\'natgan ham, qabul qilgan ham).', 'Among thousands of packets, the -Y filter picks what you need. "ip.addr == address" shows every packet involving that address, sent or received.', 'Среди тысяч пакетов фильтр -Y выбирает нужные. «ip.addr == адрес» показывает все пакеты с этим адресом — и отправленные, и полученные.'),
    t('Shubhali manzil topilganda uning butun faoliyatini ko\'rişda.', 'When you find a suspicious address and want to see everything it did.', 'Когда найден подозрительный адрес и нужно увидеть всё, что он делал.'),
    t('203.0.113.9 manziliga oid paketlarni ko\'rsating.', 'Show the packets involving 203.0.113.9.', 'Покажите пакеты с адресом 203.0.113.9.'),
    lab(), (_s, line, r) => r.ok && /-Y\s+["']?ip\.addr\s*==\s*203\.0\.113\.9/.test(line) && out(r).includes('44022 → 22 [SYN]')),
  lesson('port', 'tcp.port', 'filter by port', 'tshark -r capture.pcap -Y "tcp.port == 22"',
    t('«tcp.port == 22» faqat 22-portga (SSH) ketgan yoki undan kelgan paketlarni qoldiradi. Qaysi xizmat nishonga olinganini shunday bilasiz.', '"tcp.port == 22" keeps only packets to or from port 22 (SSH). That is how you see which service is being targeted.', '«tcp.port == 22» оставляет только пакеты на порт 22 (SSH) и с него. Так видно, какая служба под прицелом.'),
    t('Hujum aynan qaysi xizmatga qaratilganini aniqlaşda.', 'To pin down which service an attack aims at.', 'Чтобы определить, какая именно служба атакуется.'),
    t('22-portga oid paketlarni ko\'rsating.', 'Show the packets for port 22.', 'Покажите пакеты порта 22.'),
    lab(), (_s, line, r) => r.ok && /-Y\s+["']?tcp\.port\s*==\s*22/.test(line) && out(r).includes('22 → 44022 [SYN, ACK]'), { group: 'packets' }),
  lesson('creds', 'frame contains', 'search the payload', 'tshark -r login.pcap -Y "frame contains password"',
    t('«frame contains so\'z» paket ichidan matn qidiradi. Shifrlanmagan HTTP da parol ochiq matn bilan yuriladi — tarmoqni tinglagan har kim o\'qiy oladi. Shuning uchun HTTPS (TLS) shart.', '"frame contains word" searches inside packets. In unencrypted HTTP the password travels as plain text for anyone listening. That is why HTTPS (TLS) is mandatory.', '«frame contains слово» ищет текст внутри пакетов. В нешифрованном HTTP пароль идёт открытым текстом для любого слушающего. Поэтому HTTPS (TLS) обязателен.'),
    t('Ichki audit: qaysi tizimlar parolni ochiq yuborayotganini topişda.', 'In an internal audit: to find systems that send passwords in the clear.', 'При внутреннем аудите: найти системы, отправляющие пароли открытым текстом.'),
    t('login.pcap dan «password» so\'zi bor paketni toping.', 'Find the packet containing "password" in login.pcap.', 'Найдите в login.pcap пакет со словом «password».'),
    lab(), (_s, line, r) => r.ok && /login\.pcap/.test(line) && /frame contains\s+"?password/.test(line) && out(r).includes('Winter2026!'), { group: 'packets' }),
  lesson('count', 'sort | uniq -c', 'who talks the most', 'tshark -r capture.pcap -Y \'frame contains [SYN]\' -e ip.src | sort | uniq -c | sort -rn',
    t('Hujumni «kim ko\'p gapiryapti?» savoli bilan topasiz: faqat SYN paketlarni olib, jo\'natuvçi manzillarni sanaymiz (-e ip.src, sort, uniq -c). Bitta manzil ko\'p portga SYN yuborsa — bu port skanerlash.', 'You find an attack by asking "who talks the most?": keep only SYN packets and count sender addresses (-e ip.src, sort, uniq -c). One address sending SYN to many ports is a port scan.', 'Атаку находят вопросом «кто больше всех говорит?»: берём только SYN-пакеты и считаем адреса отправителей (-e ip.src, sort, uniq -c). Один адрес с SYN на много портов — сканирование портов.'),
    t('SOC tahlilçisi trafikda anomaliyani şu usulda tez topadi.', 'This is how a SOC analyst quickly spots an anomaly in traffic.', 'Так аналитик SOC быстро находит аномалию в трафике.'),
    t('SYN paketlarni jo\'natuvçi manzil bo\'yicha sanang.', 'Count SYN packets per sender address.', 'Посчитайте SYN-пакеты по адресу отправителя.'),
    lab(), (_s, line, r) => r.ok && /-e\s+ip\.src/.test(line) && /uniq\s+-c/.test(line) && /^\s*13\s+203\.0\.113\.9/.test(out(r).split('\n')[0] ?? ''), { group: 'detect' }),
  lesson('dns', 'tshark -Y dns', 'suspicious DNS', 'tshark -r dns.pcap -Y dns | grep exfil',
    t('DNS ni hujumçilar ma\'lumot o\'g\'irlash uçun ishlatadi: ma\'lumot uzun, tushunarsiz «subdomen»ga yashiriladi va özining serveriga ketadi (DNS tunneling). Odatiy so\'rovlar qisqa va tanish domenga boradi.', 'Attackers abuse DNS to steal data: the data is hidden in a long, odd-looking subdomain that lands on their own server (DNS tunnelling). Normal queries are short and go to familiar domains.', 'Злоумышленники используют DNS для кражи данных: данные прячут в длинный странный поддомен, который попадает на их сервер (DNS-туннелирование). Обычные запросы короткие и идут на знакомые домены.'),
    t('Firewall ko\'rmaydigan «tinch» kanal orqali ma\'lumot chiqib ketishini ushlaşda.', 'To catch data leaving through a "quiet" channel firewalls rarely inspect.', 'Чтобы поймать утечку данных по «тихому» каналу, который файрволы редко проверяют.'),
    t('dns.pcap dan «exfil» domeniga ketgan so\'rovlarni toping.', 'Find the queries sent to the "exfil" domain in dns.pcap.', 'Найдите в dns.pcap запросы к домену «exfil».'),
    lab(), (_s, line, r) => r.ok && /dns\.pcap/.test(line) && /grep/.test(line) && out(r).includes('exfil.bad.example'), { group: 'detect' }),
  lesson('ufwdeny', 'ufw deny from', 'block an attacker', 'sudo ufw deny from 203.0.113.9',
    t('Hujumçi manzili aniqlangach, uni firewall da bloklaymiz: «ufw deny from IP». Shu manzildan keladigan hamma narsa tashlab yuboriladi.', 'Once the attacker address is known, block it on the firewall: "ufw deny from IP". Everything from that address is dropped.', 'Когда адрес атакующего известен, блокируем его на файрволе: «ufw deny from IP». Всё с этого адреса отбрасывается.'),
    t('Hodisaga javobning birinchi qadami: hujumni to\'xtatish.', 'The first step of incident response: stop the attack.', 'Первый шаг реагирования на инцидент: остановить атаку.'),
    t('203.0.113.9 ni bloklang.', 'Block 203.0.113.9.', 'Заблокируйте 203.0.113.9.'),
    lab(), (s, line) => /^sudo\s+ufw\s+deny\s+from\s+203\.0\.113\.9/.test(line) && s.firewall.rules.includes('203.0.113.9 DENY'), { group: 'defend' }),
  lesson('iptables', 'iptables -A', 'the classic way', 'sudo iptables -A INPUT -s 203.0.113.9 -j DROP ; sudo iptables -L',
    t('iptables — Linux firewallining asosiy vositasi. «-A INPUT -s IP -j DROP» kiruvchi trafikdagi shu manzilni tashlaydi; «-L» qoidalar ro\'yxatini körsatadi.', 'iptables is the core Linux firewall tool. "-A INPUT -s IP -j DROP" drops incoming traffic from that address; "-L" lists the rules.', 'iptables — основной инструмент файрвола Linux. «-A INPUT -s IP -j DROP» отбрасывает входящий трафик с адреса; «-L» показывает правила.'),
    t('Ubuntu da ufw, qolgan ko\'p serverlarda to\'g\'ridan-to\'g\'ri iptables ishlatiladi.', 'ufw on Ubuntu, plain iptables on many other servers.', 'ufw на Ubuntu, на многих других серверах — чистый iptables.'),
    t('203.0.113.9 ni iptables bilan bloklab, qoidalarni ko\'ring.', 'Block 203.0.113.9 with iptables and list the rules.', 'Заблокируйте 203.0.113.9 через iptables и посмотрите правила.'),
    lab(), (_s, line, r) => r.ok && /^sudo\s+iptables\s+-L/.test(line) && out(r).includes('203.0.113.9'), { group: 'defend' }),
];

const FLAG = { scanner: 'CT{203_0_113_9}', exfil: 'CT{dns_leak}', clear: 'CT{Winter2026}' };

export const netdefChallenges: Challenge[] = [
  challenge('scanner', 1, 150,
    t('Skanerlayotgan kim?', 'Who is scanning?', 'Кто сканирует?'),
    t('IDS signal berdi: serverga bir necha portdan so\'rov kelmoqda. capture.pcap da hujumçi manzilni toping.', 'The IDS raised an alert: the server is probed on many ports. Find the attacker address in capture.pcap.', 'IDS подал сигнал: сервер опрашивают по многим портам. Найдите адрес атакующего в capture.pcap.'),
    t('Ko\'p portga SYN yuborgan manzilni toping; nuqtalarni _ ga almaştirib yuboring: 1.2.3.4 → submit CT{1_2_3_4}.', 'Find the address that sent SYN to many ports and submit it with _ instead of dots: 1.2.3.4 → submit CT{1_2_3_4}.', 'Найдите адрес, отправивший SYN на много портов, и отправьте его с _ вместо точек: 1.2.3.4 → submit CT{1_2_3_4}.'),
    lab(),
    [t('SYN paketlarni sanang: -e ip.src | sort | uniq -c', 'Count SYN packets: -e ip.src | sort | uniq -c', 'Посчитайте SYN-пакеты: -e ip.src | sort | uniq -c'), t('tshark -r capture.pcap -Y \'frame contains [SYN]\' -e ip.src | sort | uniq -c | sort -rn', 'tshark -r capture.pcap -Y \'frame contains [SYN]\' -e ip.src | sort | uniq -c | sort -rn', 'tshark -r capture.pcap -Y \'frame contains [SYN]\' -e ip.src | sort | uniq -c | sort -rn')],
    (_s, line) => line === `submit ${FLAG.scanner}`),
  challenge('cleartext', 2, 250,
    t('Ochiq parol', 'Password in the clear', 'Пароль открытым текстом'),
    t('Ichki sayt hali HTTPS ga ötmagan. Audit uchun login.pcap da foydalanuvchi paroli ko\'rinib qolganini isbotlang.', 'An internal site has not moved to HTTPS yet. For the audit, prove that a user password is visible in login.pcap.', 'Внутренний сайт ещё не перешёл на HTTPS. Для аудита докажите, что пароль пользователя виден в login.pcap.'),
    t('Paketdan parolni toping: submit CT{parol}.', 'Find the password in the packet: submit CT{password}.', 'Найдите пароль в пакете: submit CT{пароль}.'),
    lab(),
    [t('tshark -r login.pcap -Y \"frame contains password\"', 'tshark -r login.pcap -Y \"frame contains password\"', 'tshark -r login.pcap -Y \"frame contains password\"')],
    (_s, line) => line === `submit ${FLAG.clear}`),
  challenge('exfil', 2, 300,
    t('DNS orqali sizib chiqish', 'Leak through DNS', 'Утечка через DNS'),
    t('Ichki kompyuterdan «exfil.bad.example» ga g\'alati DNS so\'rovlar ketmoqda. Subdomen ichida kodlangan sir bor.', 'An internal machine sends odd DNS queries to "exfil.bad.example". A secret is encoded inside the subdomain.', 'С внутреннего компьютера уходят странные DNS-запросы на «exfil.bad.example». В поддомене закодирован секрет.'),
    t('Subdomenni toping va base64 dan oching: submit CT{...}.', 'Find the subdomain and decode it from base64: submit CT{...}.', 'Найдите поддомен и декодируйте из base64: submit CT{...}.'),
    lab(),
    [t('grep exfil, keyin echo ... | base64 -d.', 'grep exfil, then echo ... | base64 -d.', 'grep exfil, затем echo ... | base64 -d.')],
    (_s, line) => line === `submit ${FLAG.exfil}`),
  challenge('stop', 2, 300,
    t('Hujumni to\'xtating', 'Stop the attack', 'Остановите атаку'),
    t('Skaner topildi. Endi uni bloklang — lekin boshqa hech kimni emas: oddiy foydalanuvchi 10.0.0.2 ishlashda davom etishi kerak.', 'The scanner is found. Block it, and only it: the normal user 10.0.0.2 must keep working.', 'Сканер найден. Заблокируйте его и только его: обычный пользователь 10.0.0.2 должен продолжить работу.'),
    t('Faqat hujumçi manzilini bloklang (ufw yoki iptables).', 'Block only the attacker address (ufw or iptables).', 'Заблокируйте только адрес атакующего (ufw или iptables).'),
    lab(),
    [t('Manzilni avval aniqlang, keyin ufw deny from.', 'Identify the address first, then ufw deny from.', 'Сначала определите адрес, затем ufw deny from.')],
    (s) => s.firewall.rules.length === 1 && s.firewall.rules[0] === '203.0.113.9 DENY'),
];

export const netdefPlayground: Tree = lab({ 'readme.txt': 'Network defence lab: capture.pcap, dns.pcap, login.pcap, ufw and iptables. Type help.\n' });
