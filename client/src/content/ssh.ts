// SSH yo'nalishi: kalitlar, xavfsiz ulanish, config va fayl ko'chirish
import { getNode, type Tree } from '../terminal/fs';
import { keyPair, labOf, sshFolder, type Server } from '../terminal/ssh';
import type { Shell } from '../terminal/shell';
import type { Challenge, Check, Lesson, Text } from './recruit';

const t = (uz: string, en: string, ru: string): Text => ({ uz, en, ru });

const lesson = (
  id: string, command: string, full: string, syntax: string, what: Text, when: Text, task: Text,
  setup: Tree, check: Check, extra: Pick<Lesson, 'group'> = {},
): Lesson => ({ id, command, full, syntax, what, when, task, setup, check, ...extra });

const [deployPriv, deployPub] = keyPair('deploy', 'deploy@cyber');
const [myPriv, myPub] = keyPair('mine', 'agent@cyber');
const [opsPriv, opsPub] = keyPair('ops', 'ops@cyber');
const KNOWN = '10.1.0.5 ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIknown1\n10.1.0.6 ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIknown2\n10.1.0.9 ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIknown3\n10.1.0.7 ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIknown4\n';

const servers: Server[] = [
  { name: 'web', ip: '10.1.0.5', user: 'deploy', keys: [deployPub.trim()], files: { '~/flag.txt': 'nothing secret here\n', '~/notes.txt': 'deploy notes\n' } },
  { name: 'db', ip: '10.1.0.6', port: 2222, user: 'deploy', keys: [deployPub.trim()] },
  { name: 'fresh', ip: '10.1.0.8', user: 'agent', keys: [], passwordLogin: true },
];

const lab = (opts: { known?: boolean; mine?: boolean; loose?: boolean; extra?: Tree } = {}): Tree =>
  sshFolder(
    { servers, loose: opts.loose ? ['~/.ssh/old_key'] : [] },
    {
      '.ssh': {
        deploy_key: deployPriv, 'deploy_key.pub': deployPub,
        ...(opts.mine ? { id_ed25519: myPriv, 'id_ed25519.pub': myPub } : {}),
        ...(opts.loose ? { old_key: deployPriv } : {}),
        ...(opts.known === false ? {} : { known_hosts: KNOWN }),
      },
      'report.txt': 'quarterly report\n',
      ...(opts.extra ?? {}),
    },
  );

const sshed = (line: string) => /^ssh\s/.test(line.trim());
const nodeAt = (s: Shell, path: string) => getNode(s.root, `${s.home}/${path}`);

export const sshLessons: Lesson[] = [
  lesson('keygen', 'ssh-keygen', 'make a key pair', 'ssh-keygen -t ed25519',
    t('SSH parol o\'rniga kalit juftligidan foydalanadi: shaxsiy kalit (sirda saqlanadi) va ochiq kalit (serverga beriladi). ssh-keygen shu juftlikni yaratadi.', 'SSH uses a key pair instead of a password: a private key (kept secret) and a public key (given to servers). ssh-keygen makes the pair.', 'SSH использует вместо пароля пару ключей: закрытый (хранится в секрете) и открытый (отдаётся серверам). ssh-keygen создаёт пару.'),
    t('Serverga parolsiz va xavfsiz kirişning birinçi qadami.', 'The first step to logging in to servers safely, without passwords.', 'Первый шаг к безопасному входу на серверы без паролей.'),
    t('Yangi ed25519 kalit juftligini yarating.', 'Create a new ed25519 key pair.', 'Создайте новую пару ключей ed25519.'),
    lab({ known: false }), (s, line) => /^ssh-keygen\b/.test(line) && nodeAt(s, '.ssh/id_ed25519')?.type === 'file' && nodeAt(s, '.ssh/id_ed25519.pub')?.type === 'file'),
  lesson('pubkey', '.pub', 'the public key', 'cat ~/.ssh/id_ed25519.pub',
    t('.pub bilan tugaydigan fayl — ochiq kalit. Uni hammaga ko\'rsatsa böladi. Shaxsiy kalit (.pub siz fayl) esa hech kimga berilmaydi!', 'The file ending in .pub is the public key: share it freely. The private key (the file without .pub) is never given to anyone!', 'Файл с окончанием .pub — открытый ключ: его можно показывать всем. Закрытый ключ (файл без .pub) никому не передают!'),
    t('Ochiq kalitni serverga yoki GitHub ga qöşiş uçun nusxalaşda.', 'To copy the public key to a server or GitHub.', 'Чтобы скопировать открытый ключ на сервер или в GitHub.'),
    t('Ochiq kalitingiz matnini çiqaring.', 'Print the text of your public key.', 'Выведите текст вашего открытого ключа.'),
    lab({ mine: true }), (_s, line, r) => r.ok && /^cat\s+.*id_ed25519\.pub/.test(line.trim()) && r.output.startsWith('ssh-ed25519 ')),
  lesson('perms', 'chmod 600', 'protect the private key', 'chmod 600 ~/.ssh/old_key',
    t('SSH shaxsiy kalitga boşqalar kira olsa, uni rad etadi («UNPROTECTED PRIVATE KEY FILE»). Faqat egasi o\'qiy olişi kerak: chmod 600.', 'SSH refuses a private key that others can read ("UNPROTECTED PRIVATE KEY FILE"). Only the owner may read it: chmod 600.', 'SSH отвергает закрытый ключ, который могут читать другие («UNPROTECTED PRIVATE KEY FILE»). Читать должен только владелец: chmod 600.'),
    t('«Permission denied» va ogohlantirişlarning eng ko\'p sababi.', 'The most common cause of warnings and "Permission denied".', 'Самая частая причина предупреждений и «Permission denied».'),
    t('~/.ssh/old_key faylini faqat egasi o\'qiy oladigan qiling.', 'Make ~/.ssh/old_key readable by its owner only.', 'Сделайте ~/.ssh/old_key доступным только владельцу.'),
    lab({ loose: true }), (s) => nodeAt(s, '.ssh/old_key')?.mode === 0o600),
  lesson('connect', 'ssh', 'log in to a server', 'ssh -i ~/.ssh/deploy_key deploy@10.1.0.5',
    t('ssh foydalanuvçi@manzil serverga ulanadi, -i esa qaysi shaxsiy kalitdan foydalanişni aytadi. Birinçi ulanişda server «barmoq izi» so\'raladi: yes deb tasdiqlansa, u known_hosts ga yoziladi.', 'ssh user@address connects to a server and -i names the private key to use. On the first connection you confirm the server\'s fingerprint with yes, and it is stored in known_hosts.', 'ssh пользователь@адрес подключается к серверу, а -i указывает закрытый ключ. При первом подключении отпечаток сервера подтверждают словом yes, и он сохраняется в known_hosts.'),
    t('Uzoqdagi serverda ishlaş uçun.', 'To work on a remote server.', 'Чтобы работать на удалённом сервере.'),
    t('deploy foydalanuvçisi sifatida 10.1.0.5 ga deploy_key bilan kiring (birinçi marta yes deng).', 'Log in to 10.1.0.5 as deploy with deploy_key (answer yes the first time).', 'Войдите на 10.1.0.5 как deploy с ключом deploy_key (в первый раз ответьте yes).'),
    lab({ known: false }), (s) => !!s.session && s.session.prompt().startsWith('deploy@web')),
  lesson('command', 'ssh host cmd', 'one command remotely', 'ssh -i ~/.ssh/deploy_key deploy@web ls',
    t('Manzildan keyin buyruq yozilsa, ssh uni serverda bajarib, natijani qaytaradi va uzilib qoladi.', 'A command after the address runs on the server, prints its output and disconnects.', 'Команда после адреса выполняется на сервере, её вывод приходит к вам, и соединение закрывается.'),
    t('Server holatini tez tekşiriş yoki skriptda ishlatişda.', 'To check a server quickly or to use in scripts.', 'Чтобы быстро проверить сервер или использовать в скриптах.'),
    t('web serveridagi (deploy) uy papkasi fayllarini ro\'yxatlang.', 'List the files in the home folder of deploy on the server web.', 'Выведите список файлов домашней папки deploy на сервере web.'),
    lab(), (_s, line, r) => r.ok && sshed(line) && r.output.includes('flag.txt') && r.output.includes('notes.txt')),

  lesson('fingerprint', '-l', 'key fingerprint', 'ssh-keygen -lf ~/.ssh/id_ed25519.pub',
    t('Barmoq izi — kalitning qisqa nomi (SHA256:...). Ikki kalit bir xilligini yoki serverni tekşirişda ishlatiladi.', 'A fingerprint is the short name of a key (SHA256:...). It is used to check that two keys are the same or to verify a server.', 'Отпечаток — короткое имя ключа (SHA256:...). По нему проверяют, что два ключа одинаковы, или подлинность сервера.'),
    t('Kalitni uzun matnni solishtirmasdan tasdiqlaşda.', 'To confirm a key without comparing a long text.', 'Чтобы подтвердить ключ, не сравнивая длинный текст.'),
    t('id_ed25519.pub kalitining barmoq izini körsating.', 'Show the fingerprint of id_ed25519.pub.', 'Покажите отпечаток ключа id_ed25519.pub.'),
    lab({ mine: true }), (_s, line, r) => r.ok && /^ssh-keygen\s+-lf\s/.test(line.trim()) && r.output.includes('SHA256:'), { group: 'keys' }),
  lesson('known', 'known_hosts', 'trusted servers', 'cat ~/.ssh/known_hosts',
    t('known_hosts da ilgari ishonçli deb tan olingan serverlar saqlanadi. Server kaliti özgarsa, ssh ogohlantiradi: bu «ortadagi odam» hujumining belgisi bölişi mumkin.', 'known_hosts keeps the servers you already trusted. If a server key changes, ssh warns you: it can be a sign of a man-in-the-middle attack.', 'В known_hosts хранятся серверы, которым вы уже доверяли. Если ключ сервера меняется, ssh предупреждает: это может быть признаком атаки «человек посередине».'),
    t('Qaysi serverlarga ishonganingizni tekşirişda.', 'To check which servers you trust.', 'Чтобы проверить, каким серверам вы доверяете.'),
    t('known_hosts faylini o\'qing.', 'Read the known_hosts file.', 'Прочитайте файл known_hosts.'),
    lab(), (_s, line, r) => r.ok && /^cat\s+.*known_hosts/.test(line.trim()) && r.output.includes('10.1.0.5'), { group: 'keys' }),
  lesson('copyid', 'ssh-copy-id', 'install your key', 'ssh-copy-id -i ~/.ssh/id_ed25519.pub agent@10.1.0.8',
    t('ssh-copy-id ochiq kalitingizni serverning authorized_keys fayliga qöşadi. Shundan keyin shu serverga parolsiz kira olasiz.', 'ssh-copy-id adds your public key to the server\'s authorized_keys file. From then on you can log in without a password.', 'ssh-copy-id добавляет ваш открытый ключ в файл authorized_keys сервера. После этого вы входите без пароля.'),
    t('Yangi serverga birinçi marta kirgandan keyin.', 'Right after first getting access to a new server.', 'Сразу после первого доступа к новому серверу.'),
    t('Kalitingizni fresh (10.1.0.8) serverga agent foydalanuvçisi uçun o\'rnating.', 'Install your key on the server fresh (10.1.0.8) for the user agent.', 'Установите ваш ключ на сервер fresh (10.1.0.8) для пользователя agent.'),
    lab({ mine: true }), (s) => labOf(s).servers.find((x) => x.name === 'fresh')?.keys.some((k) => k === myPub.trim()) === true, { group: 'keys' }),
  lesson('authorized', 'authorized_keys', 'who may log in', "ssh -i ~/.ssh/deploy_key deploy@web 'cat ~/.ssh/authorized_keys'",
    t('Serverda ~/.ssh/authorized_keys ro\'yxatida turgan kalitlarning egalarigina kira oladi. Har bir qator — bitta ruxsat berilgan kalit.', 'Only owners of keys listed in ~/.ssh/authorized_keys on the server can get in. Each line is one allowed key.', 'Войти могут только владельцы ключей из ~/.ssh/authorized_keys на сервере. Каждая строка — один разрешённый ключ.'),
    t('Serverga kim kira olişini tekşirişda va keraksiz kalitni öçirişda.', 'To audit who can log in and remove stale keys.', 'Чтобы проверять, кто может входить, и удалять лишние ключи.'),
    t('web serveridagi authorized_keys faylini o\'qing.', 'Read authorized_keys on the server web.', 'Прочитайте authorized_keys на сервере web.'),
    lab(), (_s, line, r) => r.ok && sshed(line) && line.includes('authorized_keys') && r.output.startsWith('ssh-ed25519'), { group: 'keys' }),

  lesson('port', '-p', 'other port', 'ssh -i ~/.ssh/deploy_key -p 2222 deploy@10.1.0.6 hostname',
    t('Ba\'zi serverlar 22 emas, boşqa portda tinglaydi. -p shu portni körsatadi.', 'Some servers listen on a port other than 22. -p names it.', 'Некоторые серверы слушают не порт 22. -p указывает нужный.'),
    t('Xavfsizlik uçun SSH porti özgartirilgan serverlarga ulanişda.', 'To reach servers whose SSH port was moved for safety.', 'Чтобы подключаться к серверам, у которых порт SSH перенесён ради безопасности.'),
    t('10.1.0.6 serveriga 2222-port orqali ulanib, hostname buyrug\'ini bajaring.', 'Connect to 10.1.0.6 on port 2222 and run hostname.', 'Подключитесь к 10.1.0.6 по порту 2222 и выполните hostname.'),
    lab(), (_s, line, r) => r.ok && sshed(line) && line.includes('-p 2222') && r.output.trim() === 'db', { group: 'servers' }),
  lesson('config', '~/.ssh/config', 'aliases', "printf 'Host db\\n  HostName 10.1.0.6\\n  User deploy\\n  Port 2222\\n  IdentityFile ~/.ssh/deploy_key\\n' > ~/.ssh/config",
    t('~/.ssh/config da har bir serverga qisqa nom (Host) berib, manzil, foydalanuvçi, port va kalitni bir marta yozib qöysa böladi. Keyin faqat ssh db yetarli.', 'In ~/.ssh/config you can give each server a short name (Host) and store its address, user, port and key once. After that, ssh db is enough.', 'В ~/.ssh/config каждому серверу дают короткое имя (Host) и один раз записывают адрес, пользователя, порт и ключ. Дальше хватает ssh db.'),
    t('Uzun buyruqlarni har safar yozmaslik uçun.', 'So you do not retype long commands every time.', 'Чтобы не набирать длинные команды каждый раз.'),
    t('db nomli alias yarating (10.1.0.6, deploy, 2222, deploy_key) va ssh db hostname bilan tekşiring.', 'Create an alias db (10.1.0.6, deploy, port 2222, deploy_key) and test it with ssh db hostname.', 'Создайте алиас db (10.1.0.6, deploy, порт 2222, deploy_key) и проверьте через ssh db hostname.'),
    lab(), (_s, line, r) => r.ok && /^ssh\s+db\s+hostname$/.test(line.trim()) && r.output.trim() === 'db', { group: 'servers' }),
  lesson('scpup', 'scp', 'upload a file', 'scp -i ~/.ssh/deploy_key report.txt deploy@10.1.0.5:',
    t('scp fayllarni SSH orqali ko\'çiradi: scp fayl foydalanuvçi@host:papka. Boşqa tomonga (serverdan) ko\'çirişda tartib teskari bölali.', 'scp copies files over SSH: scp file user@host:folder. To fetch from a server, swap the order.', 'scp копирует файлы по SSH: scp файл пользователь@хост:папка. Чтобы скачать с сервера, поменяйте порядок.'),
    t('Hisobot, sozlama yoki skriptni serverga yuborişda.', 'To send a report, config or script to a server.', 'Чтобы отправить на сервер отчёт, настройку или скрипт.'),
    t('report.txt ni web serverining (deploy) uy papkasiga yuklang.', 'Upload report.txt to the home folder of deploy on web.', 'Загрузите report.txt в домашнюю папку deploy на сервере web.'),
    lab(), (s) => labOf(s).servers.find((x) => x.name === 'web')?.files?.['~/report.txt'] === 'quarterly report\n', { group: 'servers' }),
  lesson('scpdown', 'scp host:file', 'download a file', 'scp -i ~/.ssh/deploy_key deploy@10.1.0.5:notes.txt .',
    t('Serverdagi faylni olişda manba — foydalanuvçi@host:fayl, maqsad — joriy papka (.).', 'To fetch a file, the source is user@host:file and the target is the current folder (.).', 'Чтобы скачать файл, источник — пользователь@хост:файл, цель — текущая папка (.).'),
    t('Server logini yoki zaxira nusxasini yuklab olişda.', 'To download a server log or a backup.', 'Чтобы скачать лог сервера или резервную копию.'),
    t('web serveridan notes.txt ni joriy papkaga yuklab oling.', 'Download notes.txt from web into the current folder.', 'Скачайте notes.txt с сервера web в текущую папку.'),
    lab(), (s) => nodeAt(s, 'notes.txt')?.type === 'file', { group: 'servers' }),
];

const FLAG = { jump: 'CT{ssh_jump_ok}', locked: 'CT{ch3ck_k3y_p3rms}', alias: 'CT{conf1g_4lias}' };

const challenge = (id: string, difficulty: 1 | 2 | 3, points: number, title: Text, story: Text, task: Text, setup: Tree, hints: Text[], flag: string): Challenge => ({
  id, difficulty, points, title, story, task, setup, hints, check: (_s, line) => line === `submit ${flag}`,
});

export const sshChallenges: Challenge[] = [
  challenge('jump', 1, 150,
    t('Serverdagi sir', 'The server secret', 'Секрет на сервере'),
    t('web serverining (10.1.0.5) deploy foydalanuvçisida secret.txt fayli bor. Kalit ~/.ssh/deploy_key da.', 'The user deploy on the server web (10.1.0.5) has a file secret.txt. The key is ~/.ssh/deploy_key.', 'У пользователя deploy на сервере web (10.1.0.5) есть файл secret.txt. Ключ лежит в ~/.ssh/deploy_key.'),
    t('Serverga kiring, faylni o\'qing va flagni submit CT{...} bilan yuboring.', 'Log in, read the file and send the flag with submit CT{...}.', 'Войдите на сервер, прочитайте файл и отправьте флаг через submit CT{...}.'),
    sshFolder({ servers: [{ ...servers[0], files: { '~/secret.txt': `${FLAG.jump}\n` } }] }, { '.ssh': { deploy_key: deployPriv, known_hosts: KNOWN } }),
    [t("ssh -i ~/.ssh/deploy_key deploy@10.1.0.5 'cat secret.txt'", "ssh -i ~/.ssh/deploy_key deploy@10.1.0.5 'cat secret.txt'", "ssh -i ~/.ssh/deploy_key deploy@10.1.0.5 'cat secret.txt'")],
    FLAG.jump),
  challenge('locked', 2, 250,
    t('Qulflangan kalit', 'The refused key', 'Отвергнутый ключ'),
    t('Hamkasb ops_key ni yubordi, lekin ssh «UNPROTECTED PRIVATE KEY FILE» deb uni rad etadi. Server: ops@10.1.0.9.', 'A teammate sent ops_key, but ssh refuses it with "UNPROTECTED PRIVATE KEY FILE". The server is ops@10.1.0.9.', 'Коллега прислал ops_key, но ssh отвергает его: «UNPROTECTED PRIVATE KEY FILE». Сервер: ops@10.1.0.9.'),
    t('Xatoning sababini tuzating, vault.txt ni o\'qing va flagni yuboring.', 'Fix the cause, read vault.txt and send the flag.', 'Устраните причину, прочитайте vault.txt и отправьте флаг.'),
    sshFolder({ servers: [{ name: 'vault', ip: '10.1.0.9', user: 'ops', keys: [opsPub.trim()], files: { '~/vault.txt': `${FLAG.locked}\n` } }], loose: ['~/.ssh/ops_key'] }, { '.ssh': { ops_key: opsPriv, known_hosts: KNOWN } }),
    [t('Kalit fayliga chmod 600.', 'chmod 600 on the key file.', 'chmod 600 на файл ключа.'), t("Keyin ssh -i ~/.ssh/ops_key ops@10.1.0.9 'cat vault.txt'", "Then ssh -i ~/.ssh/ops_key ops@10.1.0.9 'cat vault.txt'", "Затем ssh -i ~/.ssh/ops_key ops@10.1.0.9 'cat vault.txt'")],
    FLAG.locked),
  challenge('alias', 3, 300,
    t('Hamma aytadigan «vault»', 'The famous "vault"', 'Тот самый «vault»'),
    t('Jamoa «ssh vault» deydi, lekin sizda bunday alias yöq. Haqiqatda bu — 10.1.0.7, port 2200, foydalanuvçi ops, kalit ~/.ssh/ops_key (u allaqaçon himoyalangan).', 'The team says "ssh vault", but you have no such alias. It really is 10.1.0.7, port 2200, user ops, key ~/.ssh/ops_key (already protected).', 'Команда говорит «ssh vault», но у вас нет такого алиаса. На деле это 10.1.0.7, порт 2200, пользователь ops, ключ ~/.ssh/ops_key (уже защищён).'),
    t('~/.ssh/config ga vault aliasini yozing, ssh vault bilan kiring, flag.txt ni o\'qing va flagni yuboring.', 'Write the vault alias into ~/.ssh/config, connect with ssh vault, read flag.txt and send the flag.', 'Запишите алиас vault в ~/.ssh/config, подключитесь через ssh vault, прочитайте flag.txt и отправьте флаг.'),
    sshFolder({ servers: [{ name: 'vault', ip: '10.1.0.7', port: 2200, user: 'ops', keys: [opsPub.trim()], files: { '~/flag.txt': `${FLAG.alias}\n` } }] }, { '.ssh': { ops_key: opsPriv, known_hosts: KNOWN } }),
    [t("printf 'Host vault\\n  HostName 10.1.0.7\\n  User ops\\n  Port 2200\\n  IdentityFile ~/.ssh/ops_key\\n' > ~/.ssh/config", "printf 'Host vault\\n  HostName 10.1.0.7\\n  User ops\\n  Port 2200\\n  IdentityFile ~/.ssh/ops_key\\n' > ~/.ssh/config", "printf 'Host vault\\n  HostName 10.1.0.7\\n  User ops\\n  Port 2200\\n  IdentityFile ~/.ssh/ops_key\\n' > ~/.ssh/config"), t('ssh vault cat flag.txt', 'ssh vault cat flag.txt', 'ssh vault cat flag.txt')],
    FLAG.alias),
];

export const sshPlayground: Tree = lab({ mine: true, extra: { 'readme.txt': 'SSH practice. Servers: web 10.1.0.5, db 10.1.0.6:2222, fresh 10.1.0.8. Type help.\n' } });
