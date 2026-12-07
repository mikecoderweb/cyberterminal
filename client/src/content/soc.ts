// SOC yönalişi: loglarni tahlil qilib hujumni topiş va IP'ni bloklab himoyalanış (hammasi simulyatsiya)
import type { Tree } from '../terminal/fs';
import type { Shell } from '../terminal/shell';
import type { Challenge, Check, Lesson, Text } from './recruit';

const t = (uz: string, en: string, ru: string): Text => ({ uz, en, ru });

const lesson = (
  id: string, command: string, full: string, syntax: string, what: Text, when: Text, task: Text,
  setup: Tree, check: Check, extra: Pick<Lesson, 'group'> = {},
): Lesson => ({ id, command, full, syntax, what, when, task, setup, check, ...extra });

const challenge = (id: string, difficulty: 1 | 2 | 3, points: number, title: Text, story: Text, task: Text, setup: Tree, hints: Text[], check: Check): Challenge => ({
  id, difficulty, points, title, story, task, setup, hints, check,
});

// ---------- Loglar (har safar bir xil: tasodifiy emas) ----------
export const IPS = { brute: '198.51.100.77', decoy: '203.0.113.4', sqli: '192.0.2.77', scanner: '198.51.100.23', flood: '203.0.113.50', office: '192.0.2.10' };
const pad2 = (n: number) => String(n).padStart(2, '0');

export const authLog = (): string => {
  const rows: string[] = [];
  let sec = 0;
  const add = (kind: string, user: string, ip: string, port: number) => {
    sec += 3;
    rows.push(`Dec  7 10:${pad2(Math.floor(sec / 60))}:${pad2(sec % 60)} cyber sshd[412]: ${kind} password for ${user} from ${ip} port ${port} ssh2`);
  };
  for (let i = 0; i < 14; i++) add('Failed', i % 3 === 0 ? 'root' : i % 3 === 1 ? 'admin' : 'guest', IPS.brute, 51000 + i);
  for (let i = 0; i < 4; i++) add('Failed', 'bob', IPS.decoy, 40000 + i);
  add('Accepted', 'ann', '192.0.2.8', 40222);
  add('Accepted', 'bob', IPS.decoy, 40300);
  return rows.join('\n') + '\n';
};

const UAS = ['Mozilla/5.0', 'curl/8.4', 'Mozilla/5.0 (iPhone)'];
const accessRow = (ip: string, n: number, method: string, path: string, status: number, size = 512) => {
  const s = n % 3600;
  return `${ip} - - [07/Dec/2026:11:${pad2(Math.floor(s / 60))}:${pad2(s % 60)} +0000] "${method} ${path} HTTP/1.1" ${status} ${size} "-" "${UAS[n % 3]}"`;
};

export const accessLog = (): string => {
  const rows: string[] = [];
  let n = 0;
  const add = (ip: string, path: string, status = 200, method = 'GET') => rows.push(accessRow(ip, n++, method, path, status));
  const normal = ['/', '/products', '/about', '/cart', '/login'];
  ['192.0.2.31', '192.0.2.32', '192.0.2.33', '192.0.2.34', '192.0.2.35', '192.0.2.36'].forEach((ip, i) => {
    for (let k = 0; k < 4; k++) add(ip, normal[(i + k) % normal.length], k === 3 && i % 2 ? 304 : 200);
  });
  for (let k = 0; k < 40; k++) add(IPS.office, normal[k % normal.length]);
  add(IPS.sqli, '/products?id=1');
  add(IPS.sqli, "/products?id=1%27%20OR%20%271%27=%271");
  add(IPS.sqli, '/products?id=1%20UNION%20SELECT%20username,password%20FROM%20users', 500);
  add(IPS.sqli, '/products?id=1%20UNION%20SELECT%20name,card%20FROM%20payments', 500);
  ['/admin', '/phpmyadmin', '/.env', '/wp-login.php', '/backup.zip', '/config.php', '/.git/config'].forEach((p) => add(IPS.scanner, p, 404));
  for (let k = 0; k < 300; k++) add(IPS.flood, '/login', 200, 'POST');
  // Bir tekis aralashtirish: qatorlar vaqt bo'yicha emas, shunchaki ketma-ket
  return rows.join('\n') + '\n';
};

const count = (text: string, re: RegExp) => (text.match(re) ?? []).length;
const AUTH = authLog();
const ACCESS = accessLog();
const FAILS = count(AUTH, /Failed password/g);
const ACCESS_LINES = ACCESS.trim().split('\n').length;
const lab = (extra: Tree = {}): Tree => ({ 'auth.log': AUTH, 'access.log': ACCESS, ...extra });

const ranIn = (line: string, command: RegExp) => command.test(line.trim());
const out = (r: { output: string }) => r.output.trim();

export const socLessons: Lesson[] = [
  lesson('count', 'grep -c', 'count matching lines', "grep -c 'Failed password' auth.log",
    t('grep -c mos qatorlarni çiqarmaydi, ularning SONINI aytadi. Logda necha marta xato bölganini bir zumda bilasiz.', 'grep -c does not print the matching lines, it tells you HOW MANY there are. You instantly know how many failures happened.', 'grep -c не печатает подходящие строки, а говорит, СКОЛЬКО их. Сразу видно, сколько было неудач.'),
    t('SOC tahlilçisining birinçi savoli: «Nima bölyapti va qançalik ko\'p?»', 'The first question of a SOC analyst: "What is happening and how big is it?"', 'Первый вопрос аналитика SOC: «Что происходит и в каком масштабе?»'),
    t('auth.log da nechta «Failed password» qatori bor? Sonini çiqaring.', 'How many "Failed password" lines does auth.log hold? Print the number.', 'Сколько строк «Failed password» в auth.log? Выведите число.'),
    lab(), (_s, line, r) => r.ok && ranIn(line, /^grep\s+-\w*c/) && out(r) === String(FAILS)),
  lesson('awk', 'awk', 'pick a column', "awk '{print $1}' access.log",
    t('awk qatorni bölaklarga (ustunlarga) bölib, $1, $2... bilan keraklisini çiqaradi. Veb-server logida birinçi ustun — mijozning IP manzili.', 'awk splits each line into columns and prints the ones you ask for with $1, $2... In a web log the first column is the client IP.', 'awk делит строку на столбцы и печатает нужные: $1, $2... В веб-логе первый столбец — IP клиента.'),
    t('Uzun logdan faqat kerakli ma\'lumotni (IP, status, yöl) ajratib olişda.', 'To pull just the needed field (IP, status, path) out of a long log.', 'Чтобы вытащить из длинного лога только нужное поле (IP, статус, путь).'),
    t('access.log dan faqat IP manzillar ustunini çiqaring.', 'Print only the IP address column of access.log.', 'Выведите из access.log только столбец с IP-адресами.'),
    lab(), (_s, line, r) => r.ok && ranIn(line, /^awk\s/) && out(r).split('\n').length === ACCESS_LINES && out(r).split('\n').every((l) => /^\d+\.\d+\.\d+\.\d+$/.test(l))),
  lesson('uniq', 'sort | uniq -c', 'count duplicates', "awk '{print $1}' access.log | sort | uniq -c",
    t('uniq faqat YONMA-YON takrorlarni sanaydi, shuning uçun avval sort kerak. uniq -c har bir qiymat qança uçrashini yozadi.', 'uniq only counts ADJACENT repeats, so sort comes first. uniq -c prefixes each value with how many times it appeared.', 'uniq считает только СОСЕДНИЕ повторы, поэтому сначала sort. uniq -c пишет перед значением, сколько раз оно встретилось.'),
    t('«Kim eng köp so\'rov yubordi?» savoliga javob berişda.', 'To answer "who sent the most requests?".', 'Чтобы ответить на вопрос «кто отправил больше всего запросов?».'),
    t('Har bir IP necha marta so\'rov yuborganini sanang (awk, sort, uniq -c).', 'Count how many requests each IP made (awk, sort, uniq -c).', 'Посчитайте, сколько запросов сделал каждый IP (awk, sort, uniq -c).'),
    lab(), (_s, line, r) => r.ok && /uniq\s+-c/.test(line) && new RegExp(`\\b300 ${IPS.flood.replaceAll('.', '\\.')}`).test(out(r))),
  lesson('top', 'sort -rn | head', 'top of the list', "awk '{print $1}' access.log | sort | uniq -c | sort -rn | head -3",
    t('sort -rn sonlar bo\'yiça kattadan kiçikka tartiblaydi, head -3 esa dastlabki uçtasini oladi. Natija — «eng faol uç IP».', 'sort -rn orders numbers from biggest to smallest and head -3 keeps the first three. The result is the "three busiest IPs".', 'sort -rn упорядочивает числа от большего к меньшему, head -3 оставляет первые три. Итог — «три самых активных IP».'),
    t('Hujumçi odatda ro\'yxatning eng tepasida çiqadi.', 'The attacker usually shows up at the very top of the list.', 'Атакующий обычно оказывается в самом верху списка.'),
    t('Eng köp so\'rov yuborgan 3 ta IP ni çiqaring.', 'Print the 3 IPs with the most requests.', 'Выведите 3 IP с наибольшим числом запросов.'),
    lab(), (_s, line, r) => r.ok && /sort\s+-\w*r\w*n|sort\s+-\w*n\w*r/.test(line) && /head/.test(line) && out(r).split('\n').length === 3 && out(r).split('\n')[0].includes(IPS.flood)),
  lesson('fails', 'grep | awk | sort | uniq', 'find the brute-forcer', "grep 'Failed password' auth.log | awk '{print $11}' | sort | uniq -c | sort -rn",
    t('Brute-force: bir IP minglab marta parol taxmin qiladi. auth.log da 11-ustun — IP. Xatolarni IP bo\'yiça sanasangiz, hujumçi eng yuqorida turadi.', 'Brute force: one IP guesses passwords again and again. In auth.log column 11 is the IP. Count failures per IP and the attacker sits on top.', 'Брутфорс: один IP снова и снова подбирает пароль. В auth.log 11-й столбец — IP. Посчитайте неудачи по IP, и атакующий окажется наверху.'),
    t('SSH serverga qilinayotgan parol tanlash hujumini aniqlaşda.', 'To detect password-guessing attacks against an SSH server.', 'Чтобы обнаружить подбор паролей к SSH-серверу.'),
    t('Xato urinişlarni IP bo\'yiça sanab, kattadan kiçikka tartiblang.', 'Count failed attempts per IP, biggest first.', 'Посчитайте неудачные попытки по IP, сначала самые большие.'),
    lab(), (_s, line, r) => r.ok && /uniq\s+-c/.test(line) && /sort\s+-\w*r/.test(line) && out(r).split('\n')[0].includes(IPS.brute), { group: 'detect' }),
  lesson('sqli', 'grep -i', 'spot SQL injection', 'grep -i union access.log',
    t('SQL injection urinişlari URL ichida körinadi: UNION SELECT, \' OR 1=1 kabi bölaklar. -i katta-kiçik harfni farqlamaydi.', 'SQL injection attempts show up inside URLs: parts like UNION SELECT or \' OR 1=1. -i ignores letter case.', 'Попытки SQL-инъекции видны в URL: фрагменты вроде UNION SELECT или \' OR 1=1. -i игнорирует регистр.'),
    t('Veb-ilovaga qilingan hujumni logdan topişda (WAF şuni avtomatik qiladi).', 'To find an attack on a web app in the log (a WAF does this automatically).', 'Чтобы найти атаку на веб-приложение в логе (WAF делает это автоматически).'),
    t('access.log da «union» so\'zi bor qatorlarni toping.', 'Find the lines of access.log that contain "union".', 'Найдите в access.log строки со словом «union».'),
    lab(), (_s, line, r) => r.ok && ranIn(line, /^grep\s+-\w*i/) && out(r).split('\n').length === 2 && out(r).split('\n').every((l) => l.includes(IPS.sqli)), { group: 'detect' }),
  lesson('scan', "grep ' 404 '", 'spot scanners', "grep ' 404 ' access.log | awk '{print $1}' | sort | uniq -c",
    t('Skaner serverdan yashirin sahifalarni (/admin, /.env, /backup.zip) qidiradi va ko\'p 404 oladi. Bitta IP dan ko\'p 404 — skaner belgisi.', 'A scanner hunts for hidden pages (/admin, /.env, /backup.zip) and collects many 404s. Lots of 404 from one IP is the sign of a scanner.', 'Сканер ищет скрытые страницы (/admin, /.env, /backup.zip) и собирает много 404. Много 404 с одного IP — признак сканера.'),
    t('Hujumdan oldingi «razvedka»ni aniqlaşda.', 'To catch the "reconnaissance" before an attack.', 'Чтобы заметить «разведку» до атаки.'),
    t('404 xato olgan IP larni sanang.', 'Count the IPs that received 404 errors.', 'Посчитайте IP, получившие ошибку 404.'),
    lab(), (_s, line, r) => r.ok && /404/.test(line) && /uniq\s+-c/.test(line) && new RegExp(`\\b7 ${IPS.scanner.replaceAll('.', '\\.')}`).test(out(r)), { group: 'detect' }),
  lesson('timeline', 'grep | head -1', 'first sighting', `grep ${IPS.scanner} access.log | head -1`,
    t('Hodisa vaqt tartibi (timeline) tuziladi: hujumçining BIRINÇI so\'rovi qaçon bölgan? head -1 birinçi qatorni oladi.', 'Incident work builds a timeline: when was the attacker\'s FIRST request? head -1 takes the first line.', 'В расследовании строят хронологию: когда был ПЕРВЫЙ запрос атакующего? head -1 берёт первую строку.'),
    t('Hisobotda «hujum soat nechada boşlangan» deb yozişda.', 'To state in a report "the attack started at...".', 'Чтобы написать в отчёте «атака началась в...».'),
    t(`${IPS.scanner} ning birinçi so'rovini toping.`, `Find the first request of ${IPS.scanner}.`, `Найдите первый запрос ${IPS.scanner}.`),
    lab(), (_s, line, r) => r.ok && /head\s+-1|head\s+-n\s*1/.test(line) && out(r).split('\n').length === 1 && out(r).includes(`${IPS.scanner} `) && out(r).includes('/admin'), { group: 'detect' }),
  lesson('iptables', 'iptables -A', 'block an IP', `sudo iptables -A INPUT -s ${IPS.flood} -j DROP`,
    t('iptables paketlarni filtrlaydi. -A INPUT — kiruvçi qoidasi qöş, -s — manba IP, -j DROP — paketni jim tashla. Administrator huquqi kerak, shuning uçun sudo.', 'iptables filters packets. -A INPUT adds an incoming rule, -s is the source IP and -j DROP silently discards the packet. It needs admin rights, so sudo.', 'iptables фильтрует пакеты. -A INPUT добавляет входящее правило, -s — IP-источник, -j DROP — молча отбросить пакет. Нужны права администратора, поэтому sudo.'),
    t('Hujumçi IP topilgaç, uni zudlik bilan to\'sişda.', 'To cut off an attacker the moment you find their IP.', 'Чтобы сразу отрезать атакующего, как только найден его IP.'),
    t(`${IPS.flood} manzilini bloklang (DROP).`, `Block ${IPS.flood} (DROP).`, `Заблокируйте ${IPS.flood} (DROP).`),
    {}, (s) => s.firewall.rules.includes(`${IPS.flood} DENY`), { group: 'defend' }),
  lesson('iptablesl', 'iptables -L', 'list the rules', 'sudo iptables -L',
    t('-L amaldagi qoidalarni röyxat qiladi. Bloklaşdan keyin qoida haqiqatan qöşilganini shu bilan tekşirasiz.', '-L lists the active rules. After blocking, this is how you confirm the rule was really added.', '-L показывает действующие правила. После блокировки так проверяют, что правило действительно добавлено.'),
    t('Hodisadan keyin «nima bloklangan?» deb tekşirişda.', 'To check "what is blocked?" after an incident.', 'Чтобы после инцидента проверить «что заблокировано?».'),
    t(`${IPS.flood} ni bloklab, so'ng qoidalar röyxatini körsating.`, `Block ${IPS.flood}, then show the rule list.`, `Заблокируйте ${IPS.flood}, затем покажите список правил.`),
    {}, (s, line, r) => r.ok && /iptables\s+-L/.test(line) && new RegExp(`DROP\\s+all\\s+--\\s+${IPS.flood.replaceAll('.', '\\.')}`).test(out(r)) && s.firewall.rules.includes(`${IPS.flood} DENY`), { group: 'defend' }),
  lesson('ufwdeny', 'ufw deny from', 'friendly firewall', `sudo ufw deny from ${IPS.brute}`,
    t('ufw — iptables\'ning oddiy qobig\'i. «ufw deny from IP» shu manzildan hamma narsani rad etadi.', 'ufw is a friendlier front end to iptables. "ufw deny from IP" rejects everything from that address.', 'ufw — упрощённая оболочка над iptables. «ufw deny from IP» отклоняет всё с этого адреса.'),
    t('Qoidani tez va xatosiz yozişda, ayniqsa serverda.', 'To write the rule quickly and without mistakes, especially on a server.', 'Чтобы быстро и без ошибок написать правило, особенно на сервере.'),
    t(`${IPS.brute} dan keladigan hamma trafikni ufw bilan taqiqlang.`, `Deny all traffic from ${IPS.brute} with ufw.`, `Запретите весь трафик с ${IPS.brute} через ufw.`),
    {}, (s) => s.firewall.rules.includes(`${IPS.brute} DENY`), { group: 'defend' }),
  lesson('ufwlimit', 'ufw limit', 'rate limiting', 'sudo ufw limit 22/tcp',
    t('DDoS va brute-force da bitta IP ni topib bölmaydi, çunki hujum köp manbadan keladi. Rate limit esa har bir manbaga «30 soniyada 6 ta ulanış»dan köp bermaydi.', 'In DDoS and brute force you cannot always pin one IP, since attacks come from many sources. A rate limit allows each source only a few connections (6 per 30 s).', 'При DDoS и брутфорсе не всегда можно выделить один IP: атака идёт со многих адресов. Rate limit даёт каждому источнику лишь несколько соединений (6 за 30 с).'),
    t('SSH va veb-portlarni haddan tashqari so\'rovlardan himoyalaşda.', 'To protect SSH and web ports from floods of requests.', 'Чтобы защитить SSH и веб-порты от потока запросов.'),
    t('SSH portiga (22/tcp) rate limit qöying.', 'Put a rate limit on the SSH port (22/tcp).', 'Поставьте rate limit на порт SSH (22/tcp).'),
    {}, (s) => s.firewall.rules.includes('22/tcp LIMIT'), { group: 'defend' }),
];

const FLAG = { brute: 'CT{198_51_100_77}', sqli: 'CT{192_0_2_77}' };
const ipRules = (s: Shell) => s.firewall.rules.filter((r) => /^\d+\.\d+\.\d+\.\d+ /.test(r));

export const socChallenges: Challenge[] = [
  challenge('bruteforce', 1, 150,
    t('Parol tanlash', 'Password guessing', 'Подбор паролей'),
    t('Tun smenasida SSH serverda shubhali xatolar köpaydi. Ikki IP xato qilgan: biri hujumçi, biri esa parolni unutgan xodim.', 'Overnight the SSH server logged a pile of failures. Two IPs failed: one attacker and one employee who forgot a password.', 'За ночь на SSH-сервере накопилось много неудач. Ошиблись два IP: атакующий и сотрудник, забывший пароль.'),
    t('Eng köp xato qilgan IP ni toping; nuqtalarni _ ga almaştirib yuboring: 1.2.3.4 → submit CT{1_2_3_4}.', 'Find the IP with the most failures and send it with dots replaced by _: 1.2.3.4 becomes submit CT{1_2_3_4}.', 'Найдите IP с наибольшим числом неудач и отправьте его, заменив точки на _: 1.2.3.4 → submit CT{1_2_3_4}.'),
    lab(),
    [t("grep 'Failed password' auth.log | awk '{print $11}' | sort | uniq -c | sort -rn", "grep 'Failed password' auth.log | awk '{print $11}' | sort | uniq -c | sort -rn", "grep 'Failed password' auth.log | awk '{print $11}' | sort | uniq -c | sort -rn")],
    (_s, line) => line === `submit ${FLAG.brute}`),
  challenge('injection', 2, 250,
    t('Bazaga hujum', 'Attack on the database', 'Атака на базу'),
    t('Veb-server logida boshqacha so\'rovlar bor: bazadan parollarni olişga urinişgandek.', 'The web log has odd requests, as if someone tried to pull passwords out of the database.', 'В логе веб-сервера есть странные запросы, будто кто-то пытался вытащить пароли из базы.'),
    t('SQL injection yuborgan IP ni toping: submit CT{192_0_2_x}-ko\'rinişida (nuqta o\'rniga _).', 'Find the IP that sent the SQL injection and submit it with _ instead of dots, like CT{192_0_2_x}.', 'Найдите IP, отправлявший SQL-инъекцию, и отправьте его с _ вместо точек, например CT{192_0_2_x}.'),
    lab(),
    [t('grep -i union access.log', 'grep -i union access.log', 'grep -i union access.log')],
    (_s, line) => line === `submit ${FLAG.sqli}`),
  challenge('flood', 2, 300,
    t('Sayt qotib qoldi', 'The site froze', 'Сайт завис'),
    t('Sayt javob bermayapti: /login sahifasiga bir zumda yuzlab so\'rov kelmoqda. Ofis IP\'si (192.0.2.10) ham faol, lekin u oddiy xodim.', 'The site is not responding: hundreds of requests hit /login at once. The office IP (192.0.2.10) is busy too, but that is a normal employee.', 'Сайт не отвечает: на /login одновременно приходят сотни запросов. Офисный IP (192.0.2.10) тоже активен, но это обычный сотрудник.'),
    t('Hujum qilayotgan IP ni toping va faqat uni bloklang (iptables yoki ufw). Begunoh IP larni bloklamang!', 'Find the flooding IP and block only that one (iptables or ufw). Do not block innocent IPs!', 'Найдите флудящий IP и заблокируйте только его (iptables или ufw). Не блокируйте невиновных!'),
    lab(),
    [t("awk '{print $1}' access.log | sort | uniq -c | sort -rn | head -3", "awk '{print $1}' access.log | sort | uniq -c | sort -rn | head -3", "awk '{print $1}' access.log | sort | uniq -c | sort -rn | head -3"), t('sudo iptables -A INPUT -s IP -j DROP', 'sudo iptables -A INPUT -s IP -j DROP', 'sudo iptables -A INPUT -s IP -j DROP')],
    (s) => ipRules(s).length === 1 && s.firewall.rules.includes(`${IPS.flood} DENY`)),
];

export const socPlayground: Tree = lab({ 'readme.txt': 'SOC lab: auth.log (ssh) and access.log (web). Try grep, awk, sort, uniq, iptables. Type help.\n' });
