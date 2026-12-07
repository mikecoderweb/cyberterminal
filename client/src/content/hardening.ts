// Linux Hardening yönalişi: serverni mustahkamlash (hammasi simulyatsiya)
import { getNode, resolvePath, type Tree } from '../terminal/fs';
import type { Shell } from '../terminal/core';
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
const node = (s: Shell, path: string) => getNode(s.root, resolvePath(s.cwd, path, s.home));
const text = (s: Shell, path: string) => {
  const n = node(s, path);
  return n?.type === 'file' ? n.content : '';
};
const mode = (s: Shell, path: string) => {
  const n = node(s, path);
  return n ? n.mode & 0o777 : -1;
};

const SSHD = 'Port 22\nPermitRootLogin yes\nPasswordAuthentication yes\nX11Forwarding yes\nMaxAuthTries 6\n';
const lab = (extra: Tree = {}): Tree => ({ sshd_config: SSHD, id_rsa: '-----BEGIN KEY-----\nabc123\n-----END KEY-----\n', 'id_rsa.bak': 'old copy of the key\n', ...extra });

export const hardeningLessons: Lesson[] = [
  lesson('audit', 'grep', 'audit a config', 'grep PermitRootLogin sshd_config',
    t('Server mustahkamlash — sozlamalarni tekşirişdan boşlanadi. sshd_config SSH xizmatining qoidalari: kim, qanday kira oladi. «PermitRootLogin yes» degani root hisobiga to\'g\'ridan-to\'g\'ri kirib bölishini bildiradi — xavfli.', 'Hardening starts with checking settings. sshd_config holds the SSH service rules: who can log in and how. "PermitRootLogin yes" lets anyone try to log in straight to root, which is dangerous.', 'Укрепление начинается с проверки настроек. sshd_config — правила службы SSH: кто и как может войти. «PermitRootLogin yes» разрешает входить сразу под root — это опасно.'),
    t('Yangi server ulanganda eng birinchi tekşiriladigan joy.', 'The first place to check on any freshly provisioned server.', 'Первое, что проверяют на только что созданном сервере.'),
    t('sshd_config da root bilan kirişga ruxsat beruvçi qatorni toping.', 'Find the line in sshd_config that allows root login.', 'Найдите в sshd_config строку, разрешающую вход под root.'),
    lab(), (_s, line, r) => r.ok && /grep\s+.*sshd_config/.test(line) && out(r).includes('PermitRootLogin yes')),
  lesson('rootoff', 'sed -i', 'edit a setting', "sed -i 's/yes/no/' sshd_config",
    t('sed -i faylni joyida özgartiradi. Eskisini yangisiga almaştirişning formati: s/eski/yangi/. Bu yerda «PermitRootLogin yes» ni «no» ga özgartiramiz — endi root bilan kirib bölmaydi.', 'sed -i edits a file in place. The format is s/old/new/. Here we turn "PermitRootLogin yes" into "no" so root can no longer log in directly.', 'sed -i правит файл на месте. Формат s/старое/новое/. Здесь «PermitRootLogin yes» меняется на «no» — под root больше не войти напрямую.'),
    t('Hamma serverda root orqali kirişni o\'chirib, o\'rniga oddiy hisob va sudo ishlatiladi.', 'Direct root login is switched off on virtually every server; people use a normal account plus sudo.', 'Прямой вход root отключают почти на всех серверах: используют обычную учётку и sudo.'),
    t('PermitRootLogin ni no ga özgartiring.', 'Change PermitRootLogin to no.', 'Измените PermitRootLogin на no.'),
    lab(), (s, line) => /^sed\s+-i/.test(line) && /PermitRootLogin no/.test(text(s, 'sshd_config'))),
  lesson('keys', 'chmod 600', 'private key permissions', 'chmod 600 id_rsa',
    t('Maxfiy kalit (id_rsa) faqat egasi o\'qiy olishi kerak. 600 degani: egasi o\'qiydi va yozadi, boşqalarda hech qanday ruxsat yöq. Aks holda SSH kalitni «juda ochiq» deb rad etadi.', 'A private key (id_rsa) must be readable only by its owner. 600 means the owner reads and writes, nobody else has any access. Otherwise SSH refuses the key as "too open".', 'Закрытый ключ (id_rsa) должен читаться только владельцем. 600 — владелец читает и пишет, остальным ничего. Иначе SSH отвергнет ключ как «слишком открытый».'),
    t('Kalit sizib ketsa, hujumçi serverga parolsiz kirib oladi.', 'If a key leaks, an attacker walks in without a password.', 'Если ключ утечёт, злоумышленник войдёт без пароля.'),
    t('id_rsa ruxsatini 600 qiling.', 'Set id_rsa permissions to 600.', 'Установите для id_rsa права 600.'),
    lab(), (s, line) => /^chmod\s/.test(line) && mode(s, 'id_rsa') === 0o600, { group: 'access' }),
  lesson('lsl', 'ls -l', 'check permissions', 'ls -l id_rsa',
    t('ls -l birinchi ustunda ruxsatlarni körsatadi: -rw------- degani faqat egasi o\'qiy va yoza oladi. Har bir harf bir ruxsat: r o\'qish, w yozish, x bajarish.', 'ls -l shows permissions in the first column: -rw------- means only the owner can read and write. Each letter is a right: r read, w write, x execute.', 'ls -l показывает права в первом столбце: -rw------- — читать и писать может только владелец. Каждая буква — право: r чтение, w запись, x выполнение.'),
    t('Ruxsatlarni özgartirgandan keyin natijani doim ko\'rib chiqing.', 'Always check the result after changing permissions.', 'После смены прав всегда проверяйте результат.'),
    t('id_rsa ning ruxsatlarini ko\'ring.', 'View the permissions of id_rsa.', 'Посмотрите права id_rsa.'),
    lab(), (_s, line, r) => r.ok && /ls\s+-l\s+id_rsa/.test(line) && out(r).startsWith('-rw-r--r--'), { group: 'access' }),
  lesson('rmbak', 'rm', 'delete stray copies', 'rm id_rsa.bak',
    t('Eski nusxalar (.bak, .old) ko\'pincha unutiladi va ruxsatlari ochiq qoladi. Hujumçi asl kalit himoyalangan bölsa ham nusxani oladi. Keraksiz maxfiy nusxani öçiring.', 'Old copies (.bak, .old) are often forgotten and left open. An attacker takes the copy even if the original is protected. Delete secret copies you no longer need.', 'Старые копии (.bak, .old) часто забывают, и права остаются открытыми. Злоумышленник возьмёт копию, даже если оригинал защищён. Удаляйте ненужные копии секретов.'),
    t('Audit paytida «unutilgan nusxalar» eng ko\'p uchraydigan topilma.', 'Forgotten copies are the most common audit finding.', 'Забытые копии — самая частая находка аудита.'),
    t('id_rsa.bak faylini öçiring.', 'Delete id_rsa.bak.', 'Удалите id_rsa.bak.'),
    lab(), (s, line) => /^rm\s/.test(line) && !node(s, 'id_rsa.bak') && !!node(s, 'id_rsa'), { group: 'access' }),
  lesson('ufwallow', 'ufw allow', 'open only what you need', 'sudo ufw allow 22',
    t('Firewall (ufw) hamma portni yopib qöyadi, keraklisinigina ochasiz. Eng muhimi: SSH (22) ni ochmasdan firewall yoqsangiz, özingiz serverdan chiqib ketasiz!', 'A firewall (ufw) closes everything and you open only what is needed. Important: enable it without opening SSH (22) first and you lock yourself out of your own server!', 'Файрвол (ufw) закрывает всё, а вы открываете только нужное. Важно: включите его, не открыв SSH (22), и сами останетесь за дверью!'),
    t('Hamma ochiq serverda «default deny» qoidasi birinchi qadam.', 'Default deny is the first rule on every public server.', '«Запретить по умолчанию» — первое правило любого публичного сервера.'),
    t('22-portga ruxsat bering.', 'Allow port 22.', 'Разрешите порт 22.'),
    lab(), (s, line) => /^sudo\s+ufw\s+allow/.test(line) && s.firewall.rules.some((r) => r.startsWith('22 ')), { group: 'network' }),
  lesson('ufwon', 'ufw enable', 'turn the firewall on', 'sudo ufw enable ; sudo ufw status',
    t('Qoidalar yozilgandan keyin firewallni yoqasiz. «ufw status» holat va qoidalarni körsatadi. Avval ruxsat, keyin yoqiş — tartib muhim.', 'After writing the rules you switch the firewall on. "ufw status" shows state and rules. Allow first, enable second; order matters.', 'После правил файрвол включают. «ufw status» показывает состояние и правила. Сначала разрешить, потом включить — порядок важен.'),
    t('Server ishga tushgan zahoti.', 'Right after a server comes up.', 'Сразу после запуска сервера.'),
    t('22-portga ruxsat bering, firewallni yoqing va holatini ko\'ring.', 'Allow port 22, enable the firewall and view its status.', 'Разрешите порт 22, включите файрвол и посмотрите статус.'),
    lab(), (_s, line, r) => r.ok && /^sudo\s+ufw\s+status/.test(line) && out(r).includes('Status: active') && out(r).includes('22 ALLOW'), { group: 'network' }),
  lesson('stop', 'systemctl stop', 'turn off unused services', 'sudo systemctl stop nginx',
    t('Har bir ishlab turgan xizmat — hujum uchun bir eshik. Kerak bölmaganini to\'xtating (stop), qayta yoqilmasligi uçun disable ham qiling.', 'Every running service is a door for attackers. Stop what you do not need, and disable it so it does not come back after a reboot.', 'Каждая работающая служба — дверь для атаки. Остановите ненужное (stop) и отключите (disable), чтобы не вернулось после перезагрузки.'),
    t('Hardening qoidasi: faqat zarur narsa ishlasin.', 'Hardening rule: run only what is necessary.', 'Правило укрепления: работает только необходимое.'),
    t('nginx xizmatini to\'xtating.', 'Stop the nginx service.', 'Остановите службу nginx.'),
    lab(), (s, line) => /^sudo\s+systemctl\s+stop\s+nginx/.test(line) && s.services.nginx === false, { group: 'process' }),
  lesson('listen', 'ss -tuln', 'what is listening', 'ss -tuln',
    t('Qaysi portlar tinglayotganini ss -tuln körsatadi. Kutilmagan port — yoki unutilgan xizmat, yoki hujumçining orqa eshigi.', 'ss -tuln shows which ports are listening. An unexpected port is either a forgotten service or an attacker backdoor.', 'ss -tuln показывает, какие порты слушаются. Неожиданный порт — забытая служба или чёрный ход злоумышленника.'),
    t('Hardeningdan oldin va keyin qaytadan tekşirib körişga.', 'Run it before and after hardening to compare.', 'Запускайте до и после укрепления, чтобы сравнить.'),
    t('Tinglayotgan portlarni ko\'ring.', 'View the listening ports.', 'Посмотрите слушающие порты.'),
    lab(), (_s, line, r) => r.ok && first(line) === 'ss' && out(r).length > 0, { group: 'network' }),
];

export const hardeningChallenges: Challenge[] = [
  challenge('ssh', 1, 150,
    t('SSH eshigini yoping', 'Close the SSH door', 'Закройте дверь SSH'),
    t('Audit hisoboti: serverda root bilan va parol bilan kirişga ruxsat bor. Brute-force hujumi uchun ideal.', 'Audit report: the server allows root and password logins. Ideal for brute-force attacks.', 'Отчёт аудита: на сервере разрешён вход под root и по паролю. Идеально для брутфорса.'),
    t('sshd_config da PermitRootLogin ham, PasswordAuthentication ham no bölsin.', 'In sshd_config set both PermitRootLogin and PasswordAuthentication to no.', 'В sshd_config установите и PermitRootLogin, и PasswordAuthentication в no.'),
    lab(),
    [t('sed -i bilan ikki marta almaştiring.', 'Use sed -i twice.', 'Используйте sed -i дважды.'), t("sed -i 's/PermitRootLogin yes/PermitRootLogin no/' sshd_config", "sed -i 's/PermitRootLogin yes/PermitRootLogin no/' sshd_config", "sed -i 's/PermitRootLogin yes/PermitRootLogin no/' sshd_config")],
    (s, line) => /^sed\s+-i/.test(line) && /PermitRootLogin no/.test(text(s, 'sshd_config')) && /PasswordAuthentication no/.test(text(s, 'sshd_config'))),
  challenge('hygiene', 2, 250,
    t('Kalit gigiyenasi', 'Key hygiene', 'Гигиена ключей'),
    t('Xodim kalitni hammaga ochiq qoldirgan va yonida eski nusxasi ham bor.', 'An employee left the key world-readable, with an old copy right next to it.', 'Сотрудник оставил ключ открытым для всех, а рядом лежит старая копия.'),
    t('id_rsa ni faqat egasi o\'qiydigan (600) qiling va id_rsa.bak ni öçiring.', 'Make id_rsa owner-only (600) and delete id_rsa.bak.', 'Сделайте id_rsa доступным только владельцу (600) и удалите id_rsa.bak.'),
    lab(),
    [t('Ikki buyruq kerak: chmod va rm.', 'Two commands: chmod and rm.', 'Две команды: chmod и rm.')],
    (s) => mode(s, 'id_rsa') === 0o600 && !node(s, 'id_rsa.bak')),
  challenge('minimal', 1, 200,
    t('Keraksiz xizmat', 'The unneeded service', 'Ненужная служба'),
    t('Yangi serverda nginx kerak emas, lekin u ishlab turibdi va qayta yoqilganda o\'zi ishga tushadi.', 'The new box does not need nginx, yet it is running and would come back after a reboot.', 'Новому серверу nginx не нужен, но он работает и вернётся после перезагрузки.'),
    t('nginx ni to\'xtating va qayta yoqilişdan öçiring (stop, keyin disable).', 'Stop nginx and disable it so it stays off (stop, then disable).', 'Остановите nginx и отключите автозапуск (stop, затем disable).'),
    lab(),
    [t('Ikki buyruq: systemctl stop va systemctl disable.', 'Two commands: systemctl stop and systemctl disable.', 'Две команды: systemctl stop и systemctl disable.')],
    (s, line) => /^sudo\s+systemctl\s+disable\s+nginx/.test(line) && s.services.nginx === false && s.history.some((h) => /systemctl\s+stop\s+nginx/.test(h))),
  challenge('firewall', 2, 300,
    t('Firewall qoidalari', 'Firewall rules', 'Правила файрвола'),
    t('Veb-server uchun firewall: SSH va HTTPS ochiq, eski telnet (23) yopiq, firewall yoqilgan bölsin.', 'Firewall for a web server: SSH and HTTPS open, old telnet (23) blocked, firewall on.', 'Файрвол для веб-сервера: SSH и HTTPS открыты, старый telnet (23) закрыт, файрвол включён.'),
    t('22 va 443 ga ruxsat, 23 ni taqiqlang va firewallni yoqing.', 'Allow 22 and 443, deny 23 and enable the firewall.', 'Разрешите 22 и 443, запретите 23 и включите файрвол.'),
    lab(),
    [t('ufw allow, ufw deny, ufw enable.', 'ufw allow, ufw deny, ufw enable.', 'ufw allow, ufw deny, ufw enable.')],
    (s, line) => /^sudo\s+ufw\s+enable/.test(line) && s.firewall.enabled && ['22 ALLOW', '443 ALLOW', '23 DENY'].every((r) => s.firewall.rules.includes(r))),
];

export const hardeningPlayground: Tree = lab({ 'readme.txt': 'Hardening lab: sshd_config, id_rsa, ufw and services. Type help.\n' });
