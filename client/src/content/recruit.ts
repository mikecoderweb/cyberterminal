import { locate } from '../terminal/core';
import type { Tree } from '../terminal/fs';
import type { OS, Result, Shell } from '../terminal/shell';
import { auditorChallenge, unixCtf, windowsCtf } from './ctf';
import { linuxOnly, linuxPrograms, macOnly, programLessons, unixBoth } from './unix-lessons';
import { adminLessons, commonLessons } from './module1';
import { windowsMore } from './windows-lessons';
import { linuxMissions, retired } from './missions';
import { powershellChallenges, powershellLessons } from './powershell';

export type Text = { uz: string; en: string; ru: string };
export type Check = (shell: Shell, line: string, result: Result) => boolean;
type Task = { id: string; task: Text; setup: Tree; hidden?: string[]; check: Check };
export type Lesson = Task & { command: string; full: string; what: Text; when: Text; syntax: string; group?: Group };
export type Group = 'system' | 'search' | 'text' | 'access' | 'process' | 'admin' | 'network';
export type Challenge = Task & { title: Text; story: Text; difficulty: 1 | 2 | 3; points: number; hints: Text[] };
/** Qaysi challenge qaysi bo'lim oxirida turadi: faqat shu bo'limgacha o'tilgan buyruqlar talab qilinadi */
export type Plan = Partial<Record<'basics' | Group, string[]>>;
export type Level = { plan: Plan; lessons: Lesson[]; challenges: Challenge[]; sandbox: Sandbox };
export type Sandbox = Task & { sandbox: true; title: Text; story: Text };

const node = (shell: Shell, path: string) => locate(shell, `${shell.home}/${path}`).node;
const isFile = (shell: Shell, path: string) => node(shell, path)?.type === 'file';
const content = (shell: Shell, path: string) => {
  const found = node(shell, path);
  return found?.type === 'file' ? found.content : undefined;
};
const used = (line: string, command: string) => line.split(/\s+/)[0] === command;

const unixLessons: Lesson[] = [
  {
    id: 'pwd', command: 'pwd', full: 'print working directory', syntax: 'pwd',
    what: { uz: 'Hozir qaysi papkada turganingizni ko\'rsatadi.', en: 'Shows which directory you are in.', ru: 'Показывает, в какой папке вы находитесь.' },
    when: { uz: 'Serverga kirgach, birinchi savol: "Men qayerdaman?"', en: 'After logging into a server the first question is "Where am I?"', ru: 'После входа на сервер первый вопрос: «Где я?»' },
    task: { uz: 'Turgan joyingizni aniqlang.', en: 'Find out where you are.', ru: 'Узнайте, где вы находитесь.' },
    setup: {},
    check: (_s, line, r) => r.ok && line === 'pwd',
  },
  {
    id: 'ls', command: 'ls', full: 'list', syntax: 'ls [-a] [-l] [path]',
    what: { uz: 'Papka ichidagilarni ko\'rsatadi. -a yashirin fayllarni ham, -l batafsil ko\'rinishni beradi.', en: 'Lists directory contents. -a includes hidden files, -l shows details.', ru: 'Показывает содержимое папки. -a — со скрытыми файлами, -l — подробно.' },
    when: { uz: 'Hujumchilar fayllarni ko\'pincha nuqta bilan boshlab yashiradi.', en: 'Attackers often hide files by starting their names with a dot.', ru: 'Злоумышленники часто прячут файлы, начиная имя с точки.' },
    task: { uz: 'Yashirin fayllarni ham ko\'rsating.', en: 'List everything, including hidden files.', ru: 'Покажите всё, включая скрытые файлы.' },
    setup: { docs: {}, 'notes.txt': 'hello\n', '.secret': 'psst\n' },
    check: (_s, line, r) => r.ok && used(line, 'ls') && /\s-\w*a/.test(line),
  },
  {
    id: 'cd', command: 'cd', full: 'change directory', syntax: 'cd [dir] | cd .. | cd ~',
    what: { uz: 'Boshqa papkaga o\'tadi. ".." bir pog\'ona yuqori, "~" uy papkasi.', en: 'Moves to another directory. ".." goes up, "~" is your home.', ru: 'Переходит в другую папку. «..» — на уровень выше, «~» — домой.' },
    when: { uz: 'Loglar yoki sozlamalar turgan papkaga borish uchun.', en: 'To get to the folder with logs or configs.', ru: 'Чтобы попасть в папку с логами или настройками.' },
    task: { uz: 'docs/reports papkasiga kiring.', en: 'Go into docs/reports.', ru: 'Перейдите в docs/reports.' },
    setup: { docs: { reports: {} } },
    check: (s) => s.cwd === `${s.home}/docs/reports`,
  },
  {
    id: 'mkdir', command: 'mkdir', full: 'make directory', syntax: 'mkdir [-p] dir',
    what: { uz: 'Yangi papka yaratadi. -p ichma-ich papkalarni birdan yaratadi.', en: 'Creates a directory. -p creates nested ones at once.', ru: 'Создаёт папку. -p создаёт сразу вложенные.' },
    when: { uz: 'Tekshiruv natijalari uchun alohida joy kerak bo\'lganda.', en: 'When you need a place for investigation results.', ru: 'Когда нужно место для результатов расследования.' },
    task: { uz: 'lab nomli papka yarating.', en: 'Create a directory named lab.', ru: 'Создайте папку lab.' },
    setup: {},
    check: (s) => node(s, 'lab')?.type === 'dir',
  },
  {
    id: 'touch', command: 'touch', full: 'touch', syntax: 'touch file',
    what: { uz: 'Bo\'sh fayl yaratadi.', en: 'Creates an empty file.', ru: 'Создаёт пустой файл.' },
    when: { uz: 'Tez qayd fayli ochish uchun.', en: 'To quickly start a notes file.', ru: 'Чтобы быстро завести файл заметок.' },
    task: { uz: 'todo.txt faylini yarating.', en: 'Create todo.txt.', ru: 'Создайте todo.txt.' },
    setup: {},
    check: (s) => isFile(s, 'todo.txt'),
  },
  {
    id: 'cat', command: 'cat', full: 'concatenate', syntax: 'cat [-n] file',
    what: { uz: 'Fayl ichini ekranga chiqaradi.', en: 'Prints the contents of a file.', ru: 'Выводит содержимое файла.' },
    when: { uz: 'Sozlama yoki logni tez ko\'rish uchun.', en: 'To quickly read a config or a log.', ru: 'Чтобы быстро прочитать конфиг или лог.' },
    task: { uz: 'message.txt ichida nima yozilganini o\'qing.', en: 'Read what is inside message.txt.', ru: 'Прочитайте, что внутри message.txt.' },
    setup: { 'message.txt': 'The meeting is at midnight.\n' },
    check: (_s, line, r) => r.ok && used(line, 'cat') && r.output.includes('midnight'),
  },
  {
    id: 'cp', command: 'cp', full: 'copy', syntax: 'cp [-r] source target',
    what: { uz: 'Nusxa oladi. Papka uchun -r kerak.', en: 'Copies. Use -r for directories.', ru: 'Копирует. Для папок нужен -r.' },
    when: { uz: 'Sozlama faylini o\'zgartirishdan oldin zaxira olish.', en: 'Back up a config before editing it.', ru: 'Сделать резервную копию конфига перед правкой.' },
    task: { uz: 'config.txt dan config.bak nusxa oling.', en: 'Copy config.txt to config.bak.', ru: 'Скопируйте config.txt в config.bak.' },
    setup: { 'config.txt': 'port=22\n' },
    check: (s) => content(s, 'config.bak') === 'port=22\n' && isFile(s, 'config.txt'),
  },
  {
    id: 'mv', command: 'mv', full: 'move', syntax: 'mv source target',
    what: { uz: 'Ko\'chiradi yoki nomini o\'zgartiradi.', en: 'Moves or renames.', ru: 'Перемещает или переименовывает.' },
    when: { uz: 'Shubhali faylni karantin papkasiga olish.', en: 'Move a suspicious file into quarantine.', ru: 'Убрать подозрительный файл в карантин.' },
    task: { uz: 'draft.txt nomini final.txt ga o\'zgartiring.', en: 'Rename draft.txt to final.txt.', ru: 'Переименуйте draft.txt в final.txt.' },
    setup: { 'draft.txt': 'v1\n' },
    check: (s) => isFile(s, 'final.txt') && !node(s, 'draft.txt'),
  },
  {
    id: 'rm', command: 'rm', full: 'remove', syntax: 'rm [-r] [-f] path',
    what: { uz: 'O\'chiradi. Diqqat: savat yo\'q, qaytarib bo\'lmaydi!', en: 'Removes. Careful: there is no trash bin!', ru: 'Удаляет. Осторожно: корзины нет!' },
    when: { uz: 'Keraksiz yoki zararli fayllarni tozalash.', en: 'Clean up junk or malicious files.', ru: 'Убрать мусор или вредоносные файлы.' },
    task: { uz: 'virus.sh ni o\'chiring, readme.txt qolsin.', en: 'Delete virus.sh but keep readme.txt.', ru: 'Удалите virus.sh, но оставьте readme.txt.' },
    setup: { 'virus.sh': 'echo bad\n', 'readme.txt': 'keep\n' },
    check: (s) => !node(s, 'virus.sh') && isFile(s, 'readme.txt'),
  },
];

const FLAG = 'CT{h1dd3n_1n_pl41n_s1ght}';
const evidence = 'ip=10.0.0.66 user=root\n';

const unixChallenges: Challenge[] = [
  {
    id: 'base', difficulty: 1, points: 100,
    title: { uz: 'Shtab qurish', en: 'Build the base', ru: 'Создать штаб' },
    story: { uz: 'Agent, yangi operatsiya boshlandi.', en: 'Agent, a new operation has begun.', ru: 'Агент, началась новая операция.' },
    task: { uz: 'projects papkasini oching va ichida readme.txt yarating.', en: 'Create a projects directory with readme.txt inside.', ru: 'Создайте папку projects и в ней readme.txt.' },
    setup: {},
    hints: [
      { uz: 'Avval papka, keyin fayl.', en: 'Directory first, then the file.', ru: 'Сначала папка, потом файл.' },
      { uz: 'mkdir va touch buyruqlari.', en: 'Use mkdir and touch.', ru: 'Команды mkdir и touch.' },
    ],
    check: (s) => isFile(s, 'projects/readme.txt'),
  },
  {
    id: 'cleanup', difficulty: 2, points: 200,
    title: { uz: 'Buzilgan server', en: 'Breached server', ru: 'Взломанный сервер' },
    story: { uz: 'Serverga kimdir kirgan. Dalilni saqlab, zararli faylni yo\'q qiling.', en: 'Someone broke in. Preserve the evidence and destroy the malware.', ru: 'Кто-то проник на сервер. Сохраните улику и уничтожьте вредонос.' },
    task: { uz: 'evidence papkasiga logs/access.log nusxasini qo\'ying (asl fayl qolsin) va tmp/miner.sh ni o\'chiring.', en: 'Copy logs/access.log into an evidence directory (keep the original) and delete tmp/miner.sh.', ru: 'Скопируйте logs/access.log в папку evidence (оригинал оставьте) и удалите tmp/miner.sh.' },
    setup: { logs: { 'access.log': evidence }, tmp: { 'miner.sh': 'run miner\n' } },
    hints: [
      { uz: 'Avval evidence papkasini yarating.', en: 'Create evidence first.', ru: 'Сначала создайте evidence.' },
      { uz: 'cp nusxa oladi, rm o\'chiradi.', en: 'cp copies, rm deletes.', ru: 'cp копирует, rm удаляет.' },
    ],
    check: (s) =>
      content(s, 'evidence/access.log') === evidence && content(s, 'logs/access.log') === evidence && !node(s, 'tmp/miner.sh'),
  },
  {
    id: 'hunt', difficulty: 3, points: 300,
    title: { uz: 'Yashirin flag', en: 'The hidden flag', ru: 'Скрытый флаг' },
    story: { uz: 'Hujumchi tizimda iz qoldirgan.', en: 'The attacker left a trace in the system.', ru: 'Злоумышленник оставил след в системе.' },
    task: { uz: 'Flagni toping va yuboring: submit CT{...}', en: 'Find the flag and send it: submit CT{...}', ru: 'Найдите флаг и отправьте: submit CT{...}' },
    setup: {
      photos: { 'cat.jpg': 'meow\n' },
      work: { 'todo.txt': 'nothing here\n', '.cache': { old: { 'note.txt': 'look deeper\n' }, '.flag': `${FLAG}\n` } },
    },
    hints: [
      { uz: 'Hamma narsa ko\'rinib turmaydi.', en: 'Not everything is visible.', ru: 'Не всё видно сразу.' },
      { uz: 'ls -a bilan har bir papkani tekshiring, keyin cat.', en: 'Check every folder with ls -a, then cat.', ru: 'Проверьте папки через ls -a, затем cat.' },
    ],
    check: (_s, line) => line === `submit ${FLAG}`,
  },
];

const openLesson: Lesson = {
  id: 'open', command: 'open', full: 'open (macOS)', syntax: 'open file | open .',
  what: { uz: 'Fayl yoki papkani macOS dasturida ochadi.', en: 'Opens a file or folder in a macOS app.', ru: 'Открывает файл или папку в приложении macOS.' },
  when: { uz: 'Terminaldan Finder oynasiga tez o\'tish uchun.', en: 'To jump from the terminal to Finder.', ru: 'Чтобы быстро перейти из терминала в Finder.' },
  task: { uz: 'Joriy papkani Finder\'da oching.', en: 'Open the current folder in Finder.', ru: 'Откройте текущую папку в Finder.' },
  setup: { 'photo.jpg': 'img\n' },
  check: (_s, line, r) => r.ok && line === 'open .',
};

const windowsLessons: Lesson[] = [
  {
    id: 'cd', command: 'cd', full: 'change directory', syntax: 'cd | cd folder | cd ..',
    what: { uz: 'Argumentsiz joriy papkani ko\'rsatadi, argument bilan boshqa papkaga o\'tadi.', en: 'Without arguments shows the current folder; with one, moves there.', ru: 'Без аргументов показывает текущую папку, с аргументом переходит в неё.' },
    when: { uz: 'Qayerdaligingizni bilish va kerakli papkaga borish uchun.', en: 'To know where you are and get where you need.', ru: 'Чтобы понять, где вы, и перейти куда нужно.' },
    task: { uz: 'docs\\reports papkasiga kiring.', en: 'Go into docs\\reports.', ru: 'Перейдите в docs\\reports.' },
    setup: { docs: { reports: {} } },
    check: (s) => s.cwd === `${s.home}/docs/reports`,
  },
  {
    id: 'dir', command: 'dir', full: 'directory', syntax: 'dir [/a] [/b] [path]',
    what: { uz: 'Papka ichidagilarni ko\'rsatadi. /a yashirin fayllarni ham chiqaradi.', en: 'Lists folder contents. /a includes hidden files.', ru: 'Показывает содержимое папки. /a — со скрытыми файлами.' },
    when: { uz: 'Zararli dasturlar fayllariga "yashirin" atributini qo\'yadi.', en: 'Malware often sets the hidden attribute on its files.', ru: 'Вредоносы часто ставят файлам атрибут «скрытый».' },
    task: { uz: 'Yashirin fayllarni ham ko\'rsating.', en: 'List everything, including hidden files.', ru: 'Покажите всё, включая скрытые файлы.' },
    setup: { 'notes.txt': 'hello\n', 'secret.txt': 'psst\n' }, hidden: ['secret.txt'],
    check: (_s, line, r) => r.ok && /^dir\b.*\/a/i.test(line),
  },
  {
    id: 'mkdir', command: 'mkdir', full: 'make directory (md)', syntax: 'mkdir folder',
    what: { uz: 'Yangi papka yaratadi. md ham xuddi shu.', en: 'Creates a folder. md is the same.', ru: 'Создаёт папку. md — то же самое.' },
    when: { uz: 'Tekshiruv natijalari uchun alohida joy kerak bo\'lganda.', en: 'When you need a place for investigation results.', ru: 'Когда нужно место для результатов расследования.' },
    task: { uz: 'lab nomli papka yarating.', en: 'Create a folder named lab.', ru: 'Создайте папку lab.' },
    setup: {},
    check: (s) => node(s, 'lab')?.type === 'dir',
  },
  {
    id: 'echo', command: 'echo >', full: 'echo + redirect', syntax: 'echo text > file',
    what: { uz: 'Matnni chiqaradi; > bilan faylga yozadi.', en: 'Prints text; with > writes it to a file.', ru: 'Выводит текст; с > записывает его в файл.' },
    when: { uz: 'CMD\'da tez fayl yaratish uchun.', en: 'A quick way to create a file in CMD.', ru: 'Быстрый способ создать файл в CMD.' },
    task: { uz: 'todo.txt faylini ichiga biror matn yozib yarating.', en: 'Create todo.txt with some text in it.', ru: 'Создайте todo.txt с каким-нибудь текстом.' },
    setup: {},
    check: (s) => !!content(s, 'todo.txt')?.trim(),
  },
  {
    id: 'type', command: 'type', full: 'type', syntax: 'type file',
    what: { uz: 'Fayl ichini ekranga chiqaradi.', en: 'Prints the contents of a file.', ru: 'Выводит содержимое файла.' },
    when: { uz: 'Sozlama yoki logni tez ko\'rish uchun.', en: 'To quickly read a config or a log.', ru: 'Чтобы быстро прочитать конфиг или лог.' },
    task: { uz: 'message.txt ni o\'qing.', en: 'Read message.txt.', ru: 'Прочитайте message.txt.' },
    setup: { 'message.txt': 'The meeting is at midnight.\n' },
    check: (_s, line, r) => r.ok && /^type\s/i.test(line) && r.output.includes('midnight'),
  },
  {
    id: 'copy', command: 'copy', full: 'copy', syntax: 'copy source target',
    what: { uz: 'Fayldan nusxa oladi.', en: 'Copies a file.', ru: 'Копирует файл.' },
    when: { uz: 'O\'zgartirishdan oldin zaxira olish.', en: 'Back up before editing.', ru: 'Резервная копия перед правкой.' },
    task: { uz: 'config.txt dan config.bak nusxa oling.', en: 'Copy config.txt to config.bak.', ru: 'Скопируйте config.txt в config.bak.' },
    setup: { 'config.txt': 'port=3389\n' },
    check: (s) => content(s, 'config.bak') === 'port=3389\n' && isFile(s, 'config.txt'),
  },
  {
    id: 'ren', command: 'ren', full: 'rename', syntax: 'ren old new',
    what: { uz: 'Fayl nomini o\'zgartiradi.', en: 'Renames a file.', ru: 'Переименовывает файл.' },
    when: { uz: 'Shubhali faylni zararsizlantirish: kengaytmasini o\'zgartirish.', en: 'Defuse a suspicious file by changing its extension.', ru: 'Обезвредить подозрительный файл, сменив расширение.' },
    task: { uz: 'draft.txt nomini final.txt ga o\'zgartiring.', en: 'Rename draft.txt to final.txt.', ru: 'Переименуйте draft.txt в final.txt.' },
    setup: { 'draft.txt': 'v1\n' },
    check: (s) => isFile(s, 'final.txt') && !node(s, 'draft.txt'),
  },
  {
    id: 'del', command: 'del', full: 'delete', syntax: 'del file',
    what: { uz: 'Faylni o\'chiradi. Diqqat: savatga tushmaydi!', en: 'Deletes a file. Careful: no recycle bin!', ru: 'Удаляет файл. Осторожно: мимо корзины!' },
    when: { uz: 'Zararli fayllarni tozalash.', en: 'Clean up malicious files.', ru: 'Убрать вредоносные файлы.' },
    task: { uz: 'virus.bat ni o\'chiring, readme.txt qolsin.', en: 'Delete virus.bat but keep readme.txt.', ru: 'Удалите virus.bat, но оставьте readme.txt.' },
    setup: { 'virus.bat': 'bad\n', 'readme.txt': 'keep\n' },
    check: (s) => !node(s, 'virus.bat') && isFile(s, 'readme.txt'),
  },
];

const WIN_FLAG = 'CT{4ttr1b_h1dd3n}';
const running = (shell: Shell) => shell.processes.some((p) => p.name === 'miner.exe');

const windowsChallenges: Challenge[] = [
  { ...unixChallenges[0], task: { uz: 'projects papkasini oching va ichida readme.txt yarating.', en: 'Create a projects folder with readme.txt inside.', ru: 'Создайте папку projects и в ней readme.txt.' },
    hints: [unixChallenges[0].hints[0], { uz: 'mkdir va echo > buyruqlari.', en: 'Use mkdir and echo >.', ru: 'Команды mkdir и echo >.' }] },
  {
    id: 'cleanup', difficulty: 2, points: 200,
    title: { uz: 'Mayner ovi', en: 'Miner hunt', ru: 'Охота на майнер' },
    story: { uz: 'Kompyuter qizib ketyapti. Kimdir protsessorni ishlatyapti.', en: 'The computer is overheating. Someone is using the CPU.', ru: 'Компьютер перегревается. Кто-то грузит процессор.' },
    task: { uz: 'Zararli jarayonni to\'xtating va downloads\\miner.exe faylini o\'chiring.', en: 'Stop the malicious process and delete downloads\\miner.exe.', ru: 'Остановите вредоносный процесс и удалите downloads\\miner.exe.' },
    setup: { downloads: { 'miner.exe': 'MZ\n', 'photo.jpg': 'img\n' } },
    hints: [
      { uz: 'tasklist jarayonlarni ko\'rsatadi.', en: 'tasklist shows processes.', ru: 'tasklist показывает процессы.' },
      { uz: 'taskkill /PID <raqam> /F, keyin del.', en: 'taskkill /PID <number> /F, then del.', ru: 'taskkill /PID <номер> /F, затем del.' },
    ],
    check: (s) => !running(s) && !node(s, 'downloads/miner.exe') && isFile(s, 'downloads/photo.jpg'),
  },
  {
    ...unixChallenges[2],
    setup: { photos: { 'cat.jpg': 'meow\n' }, work: { 'todo.txt': 'nothing here\n', cache: { 'note.txt': 'look deeper\n', 'flag.txt': `${WIN_FLAG}\n` } } },
    hidden: ['work/cache', 'work/cache/flag.txt'],
    hints: [unixChallenges[2].hints[0], { uz: 'dir /a bilan tekshiring, keyin type.', en: 'Check with dir /a, then type.', ru: 'Проверьте через dir /a, затем type.' }],
    check: (_s, line) => line === `submit ${WIN_FLAG}`,
  },
];

const playground: Tree = {
  documents: { 'passwords.txt': 'never store passwords in plain text\n', 'report.txt': 'alpha\nbravo\nerror: disk\ncharlie\nerror: net\n' },
  downloads: { 'setup.log': 'ok\nok\nfail\n' },
  scripts: { 'scan.sh': 'echo scanning\n' },
  'readme.txt': 'Free practice. Type help.\n',
};

const sandbox: Sandbox = {
  id: 'sandbox', sandbox: true,
  title: { uz: 'Erkin mashq', en: 'Free practice', ru: 'Свободная практика' },
  story: { uz: 'Vazifa yo\'q: istalgan buyruqni sinab ko\'ring. help — buyruqlar ro\'yxati.', en: 'No task: try any command. help lists them.', ru: 'Без задания: пробуйте любые команды. help — список.' },
  task: { uz: 'Tajriba qiling.', en: 'Experiment.', ru: 'Экспериментируйте.' },
  setup: playground,
  check: () => false,
};

const order: Group[] = ['system', 'search', 'text', 'access', 'process', 'admin', 'network'];
const basics = (list: Lesson[]) => list.filter((l) => !l.group);
const grouped = (list: Lesson[]) => list.filter((l) => l.group);
const byGroup = (list: Lesson[]) => [...list].sort((a, b) => order.indexOf(a.group!) - order.indexOf(b.group!));

const unixPlan: Plan = {
  basics: ['base', 'hunt'], system: ['cleanup'], search: ['needle', 'quarantine'], text: ['topip', 'encoded', 'bruteforce', 'layers'],
  access: ['keys'], process: ['miner'], network: ['recon', 'port'],
};

export const levels: Record<OS, Level> = {
  linux: { plan: { ...unixPlan, admin: ['auditor'] }, lessons: [...unixLessons, ...byGroup([...linuxMissions, ...[...commonLessons, ...adminLessons, ...unixBoth, ...linuxOnly, ...programLessons, ...linuxPrograms].filter((l) => !retired.includes(l.id))])], challenges: [...unixChallenges, ...unixCtf, auditorChallenge], sandbox },
  macos: { plan: unixPlan, lessons: [...unixLessons, openLesson, ...byGroup([...commonLessons, ...unixBoth, ...macOnly, ...programLessons])], challenges: [...unixChallenges, ...unixCtf], sandbox },
  windows: { plan: { basics: ['base', 'hunt'], system: ['pieces'], search: ['needle'], text: ['bruteforce'], access: ['unhide'], process: ['cleanup'], network: ['port'] }, lessons: [...windowsLessons, ...basics(windowsMore), ...byGroup(grouped(windowsMore))], challenges: [...windowsChallenges, ...windowsCtf], sandbox },
  powershell: { plan: { basics: ['base', 'hunt'], system: ['cleanup'], search: ['needle', 'bruteforce'], text: ['unique'], access: ['tampered'], process: ['miner'], admin: ['lockdown'], network: ['port'] }, lessons: [...basics(powershellLessons), ...byGroup(grouped(powershellLessons))], challenges: powershellChallenges, sandbox },
};
