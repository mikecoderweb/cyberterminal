// Linux'da mayda darslar o'rniga: bitta vaziyat, bir nechta buyruq
import type { Result, Shell } from '../terminal/shell';
import type { Check, Group, Lesson, Text } from './recruit';

const t = (uz: string, en: string, ru: string): Text => ({ uz, en, ru });

/** Hamma buyruq ishlatilgach bajarilgan hisoblanadi (tartibi muhim emas) */
const all = (...needed: RegExp[]): Check => (s: Shell, _line: string, r: Result) => r.ok && needed.every((re) => s.history.some((l) => re.test(l)));

const mission = (group: Group, id: string, command: string, full: string, syntax: string, what: Text, when: Text, task: Text, check: Check, setup: Lesson['setup'] = {}): Lesson => ({ group, id, command, full, syntax, what, when, task, setup, check });

/** Bu darslar missiyalarga birlashtirildi; ilgari bajarganlarning XP'si saqlanadi */
export const retired = ['whoami', 'hostname', 'id', 'help', 'man', 'which', 'export', 'env', 'unset', 'date', 'uptime', 'history', 'clear', 'df', 'du', 'free', 'lsblk', 'mount', 'fdisk'];

export const linuxMissions: Lesson[] = [
  mission('system', 'identity', 'whoami · hostname · id', 'kim, qayerda', 'whoami ; hostname ; id',
    t('whoami — foydalanuvçi, hostname — maşina nomi, id — huquq va guruhlar.', 'whoami: the user; hostname: the machine; id: rights and groups.', 'whoami — пользователь, hostname — машина, id — права и группы.'),
    t('Serverga kirgaç birinçi uç savol.', 'The first three questions on any server.', 'Три первых вопроса на сервере.'),
    t('Uçala buyruqni işlating. sudo guruhida ekaningizni tekşiring.', 'Run all three. Check whether you are in the sudo group.', 'Выполните все три. Проверьте, есть ли вы в группе sudo.'),
    all(/^whoami$/, /^hostname$/, /^id$/)),
  mission('system', 'manual', 'help · man · which', 'yordam oliş', 'help ; man grep ; which grep',
    t('help — buyruqlar röyxati, man — qöllanma, which — buyruq fayli joyi.', 'help lists commands; man explains one; which shows where it lives.', 'help — список, man — руководство, which — где лежит.'),
    t('Notaniş serverda heç kim yodlab ötirmaydi: sörab bilasiz.', 'Nobody memorises everything: you look it up.', 'Всё не запомнить: нужно уметь найти.'),
    t('help ni oçib, grep qöllanmasini öqing va uning joyini toping.', 'Open help, read the manual of grep and find where it is.', 'Откройте help, прочитайте man grep и найдите, где он.'),
    all(/^help$/, /^man\s+grep$/, /^which\s+grep$/)),
  mission('system', 'variables', 'export · printenv · unset', 'muhit özgaruvçilari', 'export NAME=value ; printenv NAME ; unset NAME',
    t('Özgaruvçi yaratiş, öqiş va öçiriş.', 'Create, read and remove a variable.', 'Создать, прочитать и удалить переменную.'),
    t('Maxfiy kalitlar köpinça şu yerda qolib ketadi.', 'Secrets are often left here.', 'Здесь часто забывают секреты.'),
    t('TOKEN yarating, printenv bilan öqing, keyin öçiring.', 'Create TOKEN, read it with printenv, then remove it.', 'Создайте TOKEN, прочитайте через printenv и удалите.'),
    (s, line, r) => all(/^export\s+TOKEN=/, /^printenv\s+TOKEN$/, /^unset\s+TOKEN$/)(s, line, r) && !('TOKEN' in s.env)),
  mission('system', 'timeline', 'date · uptime', 'qaçon?', 'date ; uptime',
    t('date — hozirgi vaqt, uptime — server qaçondan beri işlayotgani.', 'date: the time now; uptime: how long the server has run.', 'date — время сейчас, uptime — сколько работает сервер.'),
    t('Tergovda vaqt çiziği hamma narsani hal qiladi.', 'In an investigation the timeline is everything.', 'В расследовании главное — хронология.'),
    t('Hozirgi vaqtni va işlaş muddatini aniqlang.', 'Find the current time and the uptime.', 'Узнайте время и аптайм.'),
    all(/^date$/, /^uptime$/)),
  mission('system', 'footprints', 'history · clear', 'iz', 'history ; clear',
    t('history yozilgan buyruqlarni körsatadi; clear faqat ekranni tozalaydi, tarixni emas.', 'history lists typed commands; clear only cleans the screen, not the history.', 'history показывает команды; clear чистит только экран, не историю.'),
    t('Hujumçi nima qilganini tarixdan tiklaş mumkin.', 'An attacker\'s actions can be rebuilt from history.', 'По истории восстанавливают действия злоумышленника.'),
    t('Tarixni köring, ekranni tozalang va tarix joyidaligini yana tekşiring.', 'View history, clear the screen, then check the history is still there.', 'Посмотрите историю, очистите экран и проверьте, что история на месте.'),
    (s, line, r) => r.ok && line === 'history' && s.history.indexOf('clear') > s.history.indexOf('history')),
  mission('system', 'resources', 'df · du · free', 'resurslar', 'df -h ; du -sh logs ; free -h',
    t('df — disk, du — papka hajmi, free — xotira.', 'df: disks; du: folder size; free: memory.', 'df — диски, du — размер папки, free — память.'),
    t('Server sekinlaşsa yoki tölib qolsa.', 'When a server slows down or fills up.', 'Когда сервер тормозит или переполнен.'),
    t('Diskni, logs papkasi hajmini va xotirani tekşiring.', 'Check the disk, the size of logs and the memory.', 'Проверьте диск, размер logs и память.'),
    all(/^df\s+-h$/, /^du\s+-\w+\s+logs\/?$/, /^free\s+-h$/), { logs: { 'app.log': 'ok\n'.repeat(40) } }),
  mission('system', 'disks', 'lsblk · mount · fdisk', 'disklar', 'lsblk ; mount ; sudo fdisk -l',
    t('lsblk — qurilmalar, mount — ulanişlar, fdisk -l — bölimlar jadvali.', 'lsblk: devices; mount: mounts; fdisk -l: partitions.', 'lsblk — устройства, mount — монтирования, fdisk -l — разделы.'),
    t('Serverga begona qurilma ulanmaganini tekşiriş.', 'Checking no unknown device is attached.', 'Проверить, нет ли чужих устройств.'),
    t('Uçala buyruq bilan disklarni tekşiring.', 'Inspect the disks with all three.', 'Осмотрите диски всеми тремя.'),
    all(/^lsblk$/, /^mount$/, /^sudo\s+fdisk\s+-l$/)),
];
