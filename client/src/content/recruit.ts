import { locate } from '../terminal/core';
import type { Tree } from '../terminal/fs';
import type { OS, Result, Shell } from '../terminal/shell';
import { auditorChallenge, unixCtf, windowsCtf } from './ctf';
import { linuxOnly, linuxPrograms, macOnly, programLessons, unixBoth } from './unix-lessons';
import { adminLessons, commonLessons } from './module1';
import { windowsMore } from './windows-lessons';
import { linuxExtra, unixExtra, windowsExtra } from './extra-lessons';
import { linuxMissions, retired } from './missions';
import { powershellChallenges, powershellLessons } from './powershell';
import { gitChallenges, gitLessons, gitPlayground } from './git';
import { bashChallenges, bashLessons, bashPlayground } from './bash';
import { dockerChallenges, dockerLessons, dockerPlayground } from './docker';
import { nmapChallenges, nmapLessons, nmapPlayground } from './nmap';
import { sqlChallenges, sqlLessons, sqlPlayground } from './sql';
import { regexChallenges, regexLessons, regexPlayground } from './regex';
import { sshChallenges, sshLessons, sshPlayground } from './ssh';
import { socChallenges, socLessons, socPlayground } from './soc';
import { webChallenges, webLessons, webPlayground } from './web';
import { forensicsChallenges, forensicsLessons, forensicsPlayground } from './forensics';
import { pythonChallenges, pythonLessons, pythonPlayground } from './python';
import { netbasicsChallenges, netbasicsLessons, netbasicsPlayground } from './netbasics';
import { k8sChallenges, k8sLessons, k8sPlayground } from './k8s';
import { npmChallenges, npmLessons, npmPlayground } from './npm';
import { forensicsMore, forensicsMoreChallenges, hardeningMore, hardeningMoreChallenges, irMore, irMoreChallenges, netdefMore, netdefMoreChallenges, pythonMore, pythonMoreChallenges } from './security-extra';
import { toolboxes, type Toolbox } from './toolbox';
import { coreTrack } from './coretrack';
import { appsecChallenges, appsecLessons, appsecPlayground } from './appsec';
import { cloudChallenges, cloudLessons, cloudPlayground } from './cloud';
import { irChallenges, irLessons, irPlayground } from './ir';
import { netdefChallenges, netdefLessons, netdefPlayground } from './netdef';
import { hardeningChallenges, hardeningLessons, hardeningPlayground } from './hardening';
import { cryptoChallenges, cryptoLessons, cryptoPlayground } from './crypto';

export type Text = { uz: string; en: string; ru: string };
export type Check = (shell: Shell, line: string, result: Result) => boolean;
type Task = { id: string; task: Text; setup: Tree; hidden?: string[]; check: Check };
export type Lesson = Task & { command: string; full: string; what: Text; when: Text; syntax: string; group?: Group };
export type Group = 'system' | 'search' | 'text' | 'access' | 'process' | 'admin' | 'network' | 'history' | 'branches' | 'variables' | 'logic' | 'loops' | 'advanced' | 'remote' | 'containers' | 'images' | 'scanning' | 'packets' | 'queries' | 'tables' | 'patterns' | 'replace' | 'keys' | 'servers' | 'objects' | 'detect' | 'defend' | 'injection' | 'broken' | 'passwords' | 'ciphers' | 'metadata' | 'hidden' | 'recover' | 'storage' | 'iam' | 'dns' | 'ports' | 'pods' | 'deploy' | 'packages' | 'scripts' | 'evidence' | 'timeline' | 'functions' | 'automation' | 'exposure' | 'investigate' | 'accounts' | 'updates' | 'analysis' | 'reporting' | 'foothold' | 'privesc' | 'cWeb' | 'cNetwork' | 'cCrypto' | 'cMalware' | 'cIr' | 'cSiem' | 'cIam' | 'cCloud' | 'cPass' | 'cSocial' | 'cFrame' | 'cVulns' | 'cPentest' | 'cCoding' | 'cEndpoint' | 'cWifi' | 'cPrivacy';
export type Challenge = Task & { title: Text; story: Text; difficulty: 1 | 2 | 3; points: number; hints: Text[]; steps?: { text: Text; tip?: string; done: (shell: Shell) => boolean }[] };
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
    what: { uz: 'Hozir qaysi papkada turganingizni körsatadi.', en: 'Shows which directory you are in.', ru: 'Показывает, в какой папке вы находитесь.' },
    when: { uz: 'Serverga kirgaç, birinçi savol: "Men qayerdaman?"', en: 'After logging into a server the first question is "Where am I?"', ru: 'После входа на сервер первый вопрос: «Где я?»' },
    task: { uz: 'Turgan joyingizni aniqlang.', en: 'Find out where you are.', ru: 'Узнайте, где вы находитесь.' },
    setup: {},
    check: (_s, line, r) => r.ok && line === 'pwd',
  },
  {
    id: 'ls', command: 'ls', full: 'list', syntax: 'ls [-a] [-l] [path]',
    what: { uz: 'Papka içidagilarni körsatadi. -a yaşirin fayllarni ham, -l batafsil körinişni beradi.', en: 'Lists directory contents. -a includes hidden files, -l shows details.', ru: 'Показывает содержимое папки. -a — со скрытыми файлами, -l — подробно.' },
    when: { uz: 'Hujumçilar fayllarni köpinça nuqta bilan boşlab yaşiradi.', en: 'Attackers often hide files by starting their names with a dot.', ru: 'Злоумышленники часто прячут файлы, начиная имя с точки.' },
    task: { uz: 'Yaşirin fayllarni ham körsating.', en: 'List everything, including hidden files.', ru: 'Покажите всё, включая скрытые файлы.' },
    setup: { docs: {}, 'notes.txt': 'hello\n', '.secret': 'psst\n' },
    check: (_s, line, r) => r.ok && used(line, 'ls') && /\s-\w*a/.test(line),
  },
  {
    id: 'cd', command: 'cd', full: 'change directory', syntax: 'cd [dir] | cd .. | cd ~',
    what: { uz: 'Boşqa papkaga ötadi. ".." bir poğona yuqori, "~" uy papkasi.', en: 'Moves to another directory. ".." goes up, "~" is your home.', ru: 'Переходит в другую папку. «..» — на уровень выше, «~» — домой.' },
    when: { uz: 'Loglar yoki sozlamalar turgan papkaga boriş uçun.', en: 'To get to the folder with logs or configs.', ru: 'Чтобы попасть в папку с логами или настройками.' },
    task: { uz: 'docs/reports papkasiga kiring.', en: 'Go into docs/reports.', ru: 'Перейдите в docs/reports.' },
    setup: { docs: { reports: {} } },
    check: (s) => s.cwd === `${s.home}/docs/reports`,
  },
  {
    id: 'mkdir', command: 'mkdir', full: 'make directory', syntax: 'mkdir [-p] dir',
    what: { uz: 'Yangi papka yaratadi. -p içma-iç papkalarni birdan yaratadi.', en: 'Creates a directory. -p creates nested ones at once.', ru: 'Создаёт папку. -p создаёт сразу вложенные.' },
    when: { uz: 'Tekşiruv natijalari uçun alohida joy kerak bölganda.', en: 'When you need a place for investigation results.', ru: 'Когда нужно место для результатов расследования.' },
    task: { uz: 'lab nomli papka yarating.', en: 'Create a directory named lab.', ru: 'Создайте папку lab.' },
    setup: {},
    check: (s) => node(s, 'lab')?.type === 'dir',
  },
  {
    id: 'touch', command: 'touch', full: 'touch', syntax: 'touch file',
    what: { uz: 'Böş fayl yaratadi.', en: 'Creates an empty file.', ru: 'Создаёт пустой файл.' },
    when: { uz: 'Tez qayd fayli oçiş uçun.', en: 'To quickly start a notes file.', ru: 'Чтобы быстро завести файл заметок.' },
    task: { uz: 'todo.txt faylini yarating.', en: 'Create todo.txt.', ru: 'Создайте todo.txt.' },
    setup: {},
    check: (s) => isFile(s, 'todo.txt'),
  },
  {
    id: 'cat', command: 'cat', full: 'concatenate', syntax: 'cat [-n] file',
    what: { uz: 'Fayl içini ekranga çiqaradi.', en: 'Prints the contents of a file.', ru: 'Выводит содержимое файла.' },
    when: { uz: 'Sozlama yoki logni tez köriş uçun.', en: 'To quickly read a config or a log.', ru: 'Чтобы быстро прочитать конфиг или лог.' },
    task: { uz: 'message.txt içida nima yozilganini öqing.', en: 'Read what is inside message.txt.', ru: 'Прочитайте, что внутри message.txt.' },
    setup: { 'message.txt': 'The meeting is at midnight.\n' },
    check: (_s, line, r) => r.ok && used(line, 'cat') && r.output.includes('midnight'),
  },
  {
    id: 'cp', command: 'cp', full: 'copy', syntax: 'cp [-r] source target',
    what: { uz: 'Nusxa oladi. Papka uçun -r kerak.', en: 'Copies. Use -r for directories.', ru: 'Копирует. Для папок нужен -r.' },
    when: { uz: 'Sozlama faylini özgartirişdan oldin zaxira oliş.', en: 'Back up a config before editing it.', ru: 'Сделать резервную копию конфига перед правкой.' },
    task: { uz: 'config.txt dan config.bak nusxa oling.', en: 'Copy config.txt to config.bak.', ru: 'Скопируйте config.txt в config.bak.' },
    setup: { 'config.txt': 'port=22\n' },
    check: (s) => content(s, 'config.bak') === 'port=22\n' && isFile(s, 'config.txt'),
  },
  {
    id: 'mv', command: 'mv', full: 'move', syntax: 'mv source target',
    what: { uz: 'Köçiradi yoki nomini özgartiradi.', en: 'Moves or renames.', ru: 'Перемещает или переименовывает.' },
    when: { uz: 'Şubhali faylni karantin papkasiga oliş.', en: 'Move a suspicious file into quarantine.', ru: 'Убрать подозрительный файл в карантин.' },
    task: { uz: 'draft.txt nomini final.txt ga özgartiring.', en: 'Rename draft.txt to final.txt.', ru: 'Переименуйте draft.txt в final.txt.' },
    setup: { 'draft.txt': 'v1\n' },
    check: (s) => isFile(s, 'final.txt') && !node(s, 'draft.txt'),
  },
  {
    id: 'rm', command: 'rm', full: 'remove', syntax: 'rm [-r] [-f] path',
    what: { uz: 'Öçiradi. Diqqat: savat yöq, qaytarib bölmaydi!', en: 'Removes. Careful: there is no trash bin!', ru: 'Удаляет. Осторожно: корзины нет!' },
    when: { uz: 'Keraksiz yoki zararli fayllarni tozalaş.', en: 'Clean up junk or malicious files.', ru: 'Убрать мусор или вредоносные файлы.' },
    task: { uz: 'virus.sh ni öçiring, readme.txt qolsin.', en: 'Delete virus.sh but keep readme.txt.', ru: 'Удалите virus.sh, но оставьте readme.txt.' },
    setup: { 'virus.sh': 'echo bad\n', 'readme.txt': 'keep\n' },
    check: (s) => !node(s, 'virus.sh') && isFile(s, 'readme.txt'),
  },
];

const FLAG = 'CT{h1dd3n_1n_pl41n_s1ght}';
const evidence = 'ip=10.0.0.66 user=root\n';

const unixChallenges: Challenge[] = [
  {
    id: 'base', difficulty: 1, points: 100,
    title: { uz: 'Ştab quriş', en: 'Build the base', ru: 'Создать штаб' },
    story: { uz: 'Agent, yangi operatsiya boşlandi.', en: 'Agent, a new operation has begun.', ru: 'Агент, началась новая операция.' },
    task: { uz: 'projects papkasini yarating va içida readme.txt faylini yarating. 3 ta kiçik qadam:', en: 'Create a projects directory with readme.txt inside. Three small steps:', ru: 'Создайте папку projects и в ней readme.txt. Три маленьких шага:' },
    setup: {},
    hints: [
      { uz: 'Avval papka, keyin fayl.', en: 'Directory first, then the file.', ru: 'Сначала папка, потом файл.' },
      { uz: 'mkdir va touch buyruqlari.', en: 'Use mkdir and touch.', ru: 'Команды mkdir и touch.' },
    ],
    steps: [
      { text: { uz: 'projects nomli papka yarating.', en: 'Create a directory named projects.', ru: 'Создайте папку projects.' }, tip: 'mkdir <nom>', done: (s) => node(s, 'projects')?.type === 'dir' },
      { text: { uz: 'Şu papkaning içiga kiring.', en: 'Go into that directory.', ru: 'Перейдите в эту папку.' }, tip: 'cd <papka>', done: (s) => s.cwd === `${s.home}/projects` || isFile(s, 'projects/readme.txt') },
      { text: { uz: 'readme.txt nomli fayl yarating.', en: 'Create a file named readme.txt.', ru: 'Создайте файл readme.txt.' }, tip: 'touch <fayl>', done: (s) => isFile(s, 'projects/readme.txt') },
    ],
    check: (s) => isFile(s, 'projects/readme.txt'),
  },
  {
    id: 'cleanup', difficulty: 2, points: 200,
    title: { uz: 'Buzilgan server', en: 'Breached server', ru: 'Взломанный сервер' },
    story: { uz: 'Serverga kimdir kirgan. Dalilni saqlab, zararli faylni yöq qiling.', en: 'Someone broke in. Preserve the evidence and destroy the malware.', ru: 'Кто-то проник на сервер. Сохраните улику и уничтожьте вредонос.' },
    task: { uz: 'evidence papkasiga logs/access.log nusxasini qöying (asl fayl qolsin) va tmp/miner.sh ni öçiring.', en: 'Copy logs/access.log into an evidence directory (keep the original) and delete tmp/miner.sh.', ru: 'Скопируйте logs/access.log в папку evidence (оригинал оставьте) и удалите tmp/miner.sh.' },
    setup: { logs: { 'access.log': evidence }, tmp: { 'miner.sh': 'run miner\n' } },
    hints: [
      { uz: 'Avval evidence papkasini yarating.', en: 'Create evidence first.', ru: 'Сначала создайте evidence.' },
      { uz: 'cp nusxa oladi, rm öçiradi.', en: 'cp copies, rm deletes.', ru: 'cp копирует, rm удаляет.' },
    ],
    check: (s) =>
      content(s, 'evidence/access.log') === evidence && content(s, 'logs/access.log') === evidence && !node(s, 'tmp/miner.sh'),
  },
  {
    id: 'hunt', difficulty: 3, points: 300,
    title: { uz: 'Yaşirin flag', en: 'The hidden flag', ru: 'Скрытый флаг' },
    story: { uz: 'Hujumçi tizimda iz qoldirgan.', en: 'The attacker left a trace in the system.', ru: 'Злоумышленник оставил след в системе.' },
    task: { uz: 'Flagni toping va yuboring: submit CT{...}', en: 'Find the flag and send it: submit CT{...}', ru: 'Найдите флаг и отправьте: submit CT{...}' },
    setup: {
      photos: { 'cat.jpg': 'meow\n' },
      work: { 'todo.txt': 'nothing here\n', '.cache': { old: { 'note.txt': 'look deeper\n' }, '.flag': `${FLAG}\n` } },
    },
    hints: [
      { uz: 'Hamma narsa körinib turmaydi.', en: 'Not everything is visible.', ru: 'Не всё видно сразу.' },
      { uz: 'ls -a bilan har bir papkani tekşiring, keyin cat.', en: 'Check every folder with ls -a, then cat.', ru: 'Проверьте папки через ls -a, затем cat.' },
    ],
    check: (_s, line) => line === `submit ${FLAG}`,
  },
];

const openLesson: Lesson = {
  id: 'open', command: 'open', full: 'open (macOS)', syntax: 'open file | open .',
  what: { uz: 'Fayl yoki papkani macOS dasturida oçadi.', en: 'Opens a file or folder in a macOS app.', ru: 'Открывает файл или папку в приложении macOS.' },
  when: { uz: 'Terminaldan Finder oynasiga tez ötiş uçun.', en: 'To jump from the terminal to Finder.', ru: 'Чтобы быстро перейти из терминала в Finder.' },
  task: { uz: 'Joriy papkani Finder\'da oçing.', en: 'Open the current folder in Finder.', ru: 'Откройте текущую папку в Finder.' },
  setup: { 'photo.jpg': 'img\n' },
  check: (_s, line, r) => r.ok && line === 'open .',
};

const windowsLessons: Lesson[] = [
  {
    id: 'cd', command: 'cd', full: 'change directory', syntax: 'cd | cd folder | cd ..',
    what: { uz: 'Argumentsiz joriy papkani körsatadi, argument bilan boşqa papkaga ötadi.', en: 'Without arguments shows the current folder; with one, moves there.', ru: 'Без аргументов показывает текущую папку, с аргументом переходит в неё.' },
    when: { uz: 'Qayerdaligingizni biliş va kerakli papkaga boriş uçun.', en: 'To know where you are and get where you need.', ru: 'Чтобы понять, где вы, и перейти куда нужно.' },
    task: { uz: 'docs\\reports papkasiga kiring.', en: 'Go into docs\\reports.', ru: 'Перейдите в docs\\reports.' },
    setup: { docs: { reports: {} } },
    check: (s) => s.cwd === `${s.home}/docs/reports`,
  },
  {
    id: 'dir', command: 'dir', full: 'directory', syntax: 'dir [/a] [/b] [path]',
    what: { uz: 'Papka içidagilarni körsatadi. /a yaşirin fayllarni ham çiqaradi.', en: 'Lists folder contents. /a includes hidden files.', ru: 'Показывает содержимое папки. /a — со скрытыми файлами.' },
    when: { uz: 'Zararli dasturlar fayllariga "yaşirin" atributini qöyadi.', en: 'Malware often sets the hidden attribute on its files.', ru: 'Вредоносы часто ставят файлам атрибут «скрытый».' },
    task: { uz: 'Yaşirin fayllarni ham körsating.', en: 'List everything, including hidden files.', ru: 'Покажите всё, включая скрытые файлы.' },
    setup: { 'notes.txt': 'hello\n', 'secret.txt': 'psst\n' }, hidden: ['secret.txt'],
    check: (_s, line, r) => r.ok && /^dir\b.*\/a/i.test(line),
  },
  {
    id: 'mkdir', command: 'mkdir', full: 'make directory (md)', syntax: 'mkdir folder',
    what: { uz: 'Yangi papka yaratadi. md ham xuddi şu.', en: 'Creates a folder. md is the same.', ru: 'Создаёт папку. md — то же самое.' },
    when: { uz: 'Tekşiruv natijalari uçun alohida joy kerak bölganda.', en: 'When you need a place for investigation results.', ru: 'Когда нужно место для результатов расследования.' },
    task: { uz: 'lab nomli papka yarating.', en: 'Create a folder named lab.', ru: 'Создайте папку lab.' },
    setup: {},
    check: (s) => node(s, 'lab')?.type === 'dir',
  },
  {
    id: 'echo', command: 'echo >', full: 'echo + redirect', syntax: 'echo text > file',
    what: { uz: 'Matnni çiqaradi; > bilan faylga yozadi.', en: 'Prints text; with > writes it to a file.', ru: 'Выводит текст; с > записывает его в файл.' },
    when: { uz: 'CMD\'da tez fayl yaratiş uçun.', en: 'A quick way to create a file in CMD.', ru: 'Быстрый способ создать файл в CMD.' },
    task: { uz: 'todo.txt faylini içiga biror matn yozib yarating.', en: 'Create todo.txt with some text in it.', ru: 'Создайте todo.txt с каким-нибудь текстом.' },
    setup: {},
    check: (s) => !!content(s, 'todo.txt')?.trim(),
  },
  {
    id: 'type', command: 'type', full: 'type', syntax: 'type file',
    what: { uz: 'Fayl içini ekranga çiqaradi.', en: 'Prints the contents of a file.', ru: 'Выводит содержимое файла.' },
    when: { uz: 'Sozlama yoki logni tez köriş uçun.', en: 'To quickly read a config or a log.', ru: 'Чтобы быстро прочитать конфиг или лог.' },
    task: { uz: 'message.txt ni öqing.', en: 'Read message.txt.', ru: 'Прочитайте message.txt.' },
    setup: { 'message.txt': 'The meeting is at midnight.\n' },
    check: (_s, line, r) => r.ok && /^type\s/i.test(line) && r.output.includes('midnight'),
  },
  {
    id: 'copy', command: 'copy', full: 'copy', syntax: 'copy source target',
    what: { uz: 'Fayldan nusxa oladi.', en: 'Copies a file.', ru: 'Копирует файл.' },
    when: { uz: 'Özgartirişdan oldin zaxira oliş.', en: 'Back up before editing.', ru: 'Резервная копия перед правкой.' },
    task: { uz: 'config.txt dan config.bak nusxa oling.', en: 'Copy config.txt to config.bak.', ru: 'Скопируйте config.txt в config.bak.' },
    setup: { 'config.txt': 'port=3389\n' },
    check: (s) => content(s, 'config.bak') === 'port=3389\n' && isFile(s, 'config.txt'),
  },
  {
    id: 'ren', command: 'ren', full: 'rename', syntax: 'ren old new',
    what: { uz: 'Fayl nomini özgartiradi.', en: 'Renames a file.', ru: 'Переименовывает файл.' },
    when: { uz: 'Şubhali faylni zararsizlantiriş: kengaytmasini özgartiriş.', en: 'Defuse a suspicious file by changing its extension.', ru: 'Обезвредить подозрительный файл, сменив расширение.' },
    task: { uz: 'draft.txt nomini final.txt ga özgartiring.', en: 'Rename draft.txt to final.txt.', ru: 'Переименуйте draft.txt в final.txt.' },
    setup: { 'draft.txt': 'v1\n' },
    check: (s) => isFile(s, 'final.txt') && !node(s, 'draft.txt'),
  },
  {
    id: 'del', command: 'del', full: 'delete', syntax: 'del file',
    what: { uz: 'Faylni öçiradi. Diqqat: savatga tuşmaydi!', en: 'Deletes a file. Careful: no recycle bin!', ru: 'Удаляет файл. Осторожно: мимо корзины!' },
    when: { uz: 'Zararli fayllarni tozalaş.', en: 'Clean up malicious files.', ru: 'Убрать вредоносные файлы.' },
    task: { uz: 'virus.bat ni öçiring, readme.txt qolsin.', en: 'Delete virus.bat but keep readme.txt.', ru: 'Удалите virus.bat, но оставьте readme.txt.' },
    setup: { 'virus.bat': 'bad\n', 'readme.txt': 'keep\n' },
    check: (s) => !node(s, 'virus.bat') && isFile(s, 'readme.txt'),
  },
];

const WIN_FLAG = 'CT{4ttr1b_h1dd3n}';
const running = (shell: Shell) => shell.processes.some((p) => p.name === 'miner.exe');

const windowsChallenges: Challenge[] = [
  // Windows'da cd qadami va Unix buyruq shakllari kerak emas
  { ...unixChallenges[0], steps: unixChallenges[0].steps!.filter((_, i) => i !== 1).map(({ tip: _tip, ...step }) => step), task: { uz: 'projects papkasini oçing va içida readme.txt yarating.', en: 'Create a projects folder with readme.txt inside.', ru: 'Создайте папку projects и в ней readme.txt.' },
    hints: [unixChallenges[0].hints[0], { uz: 'mkdir va echo > buyruqlari.', en: 'Use mkdir and echo >.', ru: 'Команды mkdir и echo >.' }] },
  {
    id: 'cleanup', difficulty: 2, points: 200,
    title: { uz: 'Mayner ovi', en: 'Miner hunt', ru: 'Охота на майнер' },
    story: { uz: 'Kompyuter qizib ketyapti. Kimdir protsessorni işlatyapti.', en: 'The computer is overheating. Someone is using the CPU.', ru: 'Компьютер перегревается. Кто-то грузит процессор.' },
    task: { uz: 'Zararli jarayonni töxtating va downloads\\miner.exe faylini öçiring.', en: 'Stop the malicious process and delete downloads\\miner.exe.', ru: 'Остановите вредоносный процесс и удалите downloads\\miner.exe.' },
    setup: { downloads: { 'miner.exe': 'MZ\n', 'photo.jpg': 'img\n' } },
    hints: [
      { uz: 'tasklist jarayonlarni körsatadi.', en: 'tasklist shows processes.', ru: 'tasklist показывает процессы.' },
      { uz: 'taskkill /PID <raqam> /F, keyin del.', en: 'taskkill /PID <number> /F, then del.', ru: 'taskkill /PID <номер> /F, затем del.' },
    ],
    check: (s) => !running(s) && !node(s, 'downloads/miner.exe') && isFile(s, 'downloads/photo.jpg'),
  },
  {
    ...unixChallenges[2],
    setup: { photos: { 'cat.jpg': 'meow\n' }, work: { 'todo.txt': 'nothing here\n', cache: { 'note.txt': 'look deeper\n', 'flag.txt': `${WIN_FLAG}\n` } } },
    hidden: ['work/cache', 'work/cache/flag.txt'],
    hints: [unixChallenges[2].hints[0], { uz: 'dir /a bilan tekşiring, keyin type.', en: 'Check with dir /a, then type.', ru: 'Проверьте через dir /a, затем type.' }],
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
  title: { uz: 'Erkin maşq', en: 'Free practice', ru: 'Свободная практика' },
  story: { uz: 'Vazifa yöq: istalgan buyruqni sinab köring. help — buyruqlar röyxati.', en: 'No task: try any command. help lists them.', ru: 'Без задания: пробуйте любые команды. help — список.' },
  task: { uz: 'Tajriba qiling.', en: 'Experiment.', ru: 'Экспериментируйте.' },
  setup: playground,
  check: () => false,
};

const order: Group[] = ['system', 'search', 'text', 'access', 'process', 'admin', 'network', 'history', 'branches', 'variables', 'logic', 'loops', 'advanced', 'remote', 'containers', 'images', 'scanning', 'packets', 'queries', 'tables', 'patterns', 'replace', 'keys', 'servers', 'objects', 'detect', 'defend', 'injection', 'broken', 'passwords', 'ciphers', 'metadata', 'hidden', 'recover', 'storage', 'iam', 'dns', 'ports', 'pods', 'deploy', 'packages', 'scripts', 'evidence', 'timeline', 'functions', 'automation', 'exposure', 'investigate', 'accounts', 'updates', 'analysis', 'reporting'];
const basics = (list: Lesson[]) => list.filter((l) => !l.group);
const grouped = (list: Lesson[]) => list.filter((l) => l.group);
const byGroup = (list: Lesson[]) => [...list].sort((a, b) => order.indexOf(a.group!) - order.indexOf(b.group!));

const unixPlan: Plan = {
  basics: ['base', 'hunt'], system: ['cleanup'], search: ['needle', 'quarantine'], text: ['topip', 'encoded', 'bruteforce', 'layers'],
  access: ['keys'], process: ['miner'], network: ['recon', 'port'],
};

/** Vosita yo'nalishi: darslar, challenge'lar va erkin mashq bir joyda tuzilgan */
function fromToolbox({ plan, lessons, challenges, playground, tip }: Toolbox): Level {
  return {
    plan,
    lessons: [...basics(lessons), ...byGroup(grouped(lessons))],
    challenges,
    sandbox: { ...sandbox, setup: playground, story: { uz: `Vazifa yöq: ${tip} bilan erkin tajriba qiling. help — röyxat.`, en: `No task: experiment freely with ${tip}. help lists the commands.`, ru: `Без задания: свободно пробуйте ${tip}. help — список.` } },
  };
}

export const levels: Record<OS, Level> = {
  osint: fromToolbox(toolboxes.osint),
  webfuzz: fromToolbox(toolboxes.webfuzz),
  hydra: fromToolbox(toolboxes.hydra),
  burp: fromToolbox(toolboxes.burp),
  owasp: fromToolbox(toolboxes.owasp),
  wifi: fromToolbox(toolboxes.wifi),
  ddos: fromToolbox(toolboxes.ddos),
  mitm: fromToolbox(toolboxes.mitm),
  mitre: fromToolbox(toolboxes.mitre),
  arsenal: fromToolbox(toolboxes.arsenal),
  core: { plan: coreTrack.plan, lessons: coreTrack.lessons, challenges: coreTrack.challenges, sandbox: { ...sandbox, setup: coreTrack.playground, story: { uz: 'Vazifa yöq: dalil fayllarini ls, cat, grep bilan örganing.', en: 'No task: explore the evidence files with ls, cat and grep.', ru: 'Без задания: изучайте файлы через ls, cat, grep.' } } },
  wazuh: fromToolbox(toolboxes.wazuh),
  metasploit: fromToolbox(toolboxes.metasploit),
  machine: fromToolbox(toolboxes.machine),
  netbasics: {
    plan: { basics: ['online'], dns: ['resolve'], ports: ['backdoor'] },
    lessons: [...basics(netbasicsLessons), ...byGroup(grouped(netbasicsLessons))],
    challenges: netbasicsChallenges,
    sandbox: { ...sandbox, setup: netbasicsPlayground, story: { uz: 'Vazifa yöq: ip a, ping, dig, ss bilan erkin tajriba qiling. help — röyxat.', en: 'No task: experiment freely with ip a, ping, dig, ss. help lists the commands.', ru: 'Без задания: свободно пробуйте ip a, ping, dig, ss. help — список.' } },
  },
  k8s: {
    plan: { basics: ['crash'], pods: ['rogue'], deploy: ['traffic'] },
    lessons: [...basics(k8sLessons), ...byGroup(grouped(k8sLessons))],
    challenges: k8sChallenges,
    sandbox: { ...sandbox, setup: k8sPlayground, story: { uz: 'Vazifa yöq: kubectl bilan erkin tajriba qiling. help — röyxat.', en: 'No task: experiment freely with kubectl. help lists the commands.', ru: 'Без задания: свободно пробуйте kubectl. help — список.' } },
  },
  npm: {
    plan: { basics: ['bootstrap'], packages: ['evil'], scripts: ['secret'] },
    lessons: [...basics(npmLessons), ...byGroup(grouped(npmLessons))],
    challenges: npmChallenges,
    sandbox: { ...sandbox, setup: npmPlayground, story: { uz: 'Vazifa yöq: npm, node bilan erkin tajriba qiling. help — röyxat.', en: 'No task: experiment freely with npm, node. help lists the commands.', ru: 'Без задания: свободно пробуйте npm, node. help — список.' } },
  },
  linux: { plan: { ...unixPlan, admin: ['auditor'] }, lessons: [...unixLessons, ...byGroup([...linuxMissions, ...[...commonLessons, ...adminLessons, ...unixBoth, ...linuxOnly, ...programLessons, ...linuxPrograms, ...unixExtra, ...linuxExtra].filter((l) => !retired.includes(l.id))])], challenges: [...unixChallenges, ...unixCtf, auditorChallenge], sandbox },
  macos: { plan: unixPlan, lessons: [...unixLessons, openLesson, ...byGroup([...commonLessons, ...unixBoth, ...macOnly, ...programLessons, ...unixExtra])], challenges: [...unixChallenges, ...unixCtf], sandbox },
  windows: { plan: { basics: ['base', 'hunt'], system: ['pieces'], search: ['needle'], text: ['bruteforce'], access: ['unhide'], process: ['cleanup'], network: ['port'] }, lessons: [...windowsLessons, ...basics(windowsMore), ...byGroup([...grouped(windowsMore), ...windowsExtra])], challenges: [...windowsChallenges, ...windowsCtf], sandbox },
  git: {
    plan: { basics: ['first'], history: ['oops', 'history'], branches: ['conflict'], advanced: ['hotfix'], remote: ['sync'] },
    lessons: [...basics(gitLessons), ...byGroup(grouped(gitLessons))],
    challenges: gitChallenges,
    sandbox: { ...sandbox, setup: gitPlayground, story: { uz: 'Vazifa yöq: Git buyruqlarini erkin sinab köring. help — röyxat.', en: 'No task: try any Git command freely. help lists them.', ru: 'Без задания: пробуйте команды Git. help — список.' } },
  },
  bash: {
    plan: { basics: ['greeter'], variables: ['vault'], logic: ['guard'], loops: ['logreport'] },
    lessons: [...basics(bashLessons), ...byGroup(grouped(bashLessons))],
    challenges: bashChallenges,
    sandbox: { ...sandbox, setup: bashPlayground, story: { uz: 'Vazifa yöq: skriptlar yozib, if, for va while ni erkin sinab köring. help — röyxat.', en: 'No task: write scripts and try if, for and while freely. help lists the commands.', ru: 'Без задания: пишите скрипты и пробуйте if, for и while. help — список команд.' } },
  },
  docker: {
    plan: { basics: ['cleanup'], containers: ['webserver'], images: ['rescue'] },
    lessons: [...basics(dockerLessons), ...byGroup(grouped(dockerLessons))],
    challenges: dockerChallenges,
    sandbox: { ...sandbox, setup: dockerPlayground, story: { uz: 'Vazifa yöq: Docker buyruqlarini erkin sinab köring. help — röyxat.', en: 'No task: try any Docker command freely. help lists them.', ru: 'Без задания: пробуйте команды Docker. help — список.' } },
  },
  nmap: {
    plan: { basics: ['recon'], scanning: ['hidden'], packets: ['leak'] },
    lessons: [...basics(nmapLessons), ...byGroup(grouped(nmapLessons))],
    challenges: nmapChallenges,
    sandbox: { ...sandbox, setup: nmapPlayground, story: { uz: 'Vazifa yöq: tarmoqni erkin skanerlang, capture.pcap ni öqing. help — röyxat.', en: 'No task: scan the network freely and read capture.pcap. help lists the commands.', ru: 'Без задания: свободно сканируйте сеть и читайте capture.pcap. help — список.' } },
  },
  sql: {
    plan: { basics: ['notes'], queries: ['topspender'], tables: ['spam'] },
    lessons: [...basics(sqlLessons), ...byGroup(grouped(sqlLessons))],
    challenges: sqlChallenges,
    sandbox: { ...sandbox, setup: sqlPlayground, story: { uz: 'Vazifa yöq: sqlite3 shop.db bilan erkin sörov yozing. help — röyxat.', en: 'No task: write any query with sqlite3 shop.db. help lists the commands.', ru: 'Без задания: пишите любые запросы через sqlite3 shop.db. help — список.' } },
  },
  regex: {
    plan: { basics: ['tokens'], patterns: ['attacker'], replace: ['scrub'] },
    lessons: [...basics(regexLessons), ...byGroup(grouped(regexLessons))],
    challenges: regexChallenges,
    sandbox: { ...sandbox, setup: regexPlayground, story: { uz: 'Vazifa yöq: grep va sed bilan erkin tajriba qiling. help — röyxat.', en: 'No task: experiment freely with grep and sed. help lists the commands.', ru: 'Без задания: свободно экспериментируйте с grep и sed. help — список.' } },
  },
  soc: {
    plan: { basics: ['bruteforce'], detect: ['injection'], defend: ['flood'] },
    lessons: [...basics(socLessons), ...byGroup(grouped(socLessons))],
    challenges: socChallenges,
    sandbox: { ...sandbox, setup: socPlayground, story: { uz: 'Vazifa yöq: auth.log va access.log ni erkin tahlil qiling. help — röyxat.', en: 'No task: analyse auth.log and access.log freely. help lists the commands.', ru: 'Без задания: свободно анализируйте auth.log и access.log. help — список.' } },
  },
  appsec: {
    plan: { injection: ['fixxss'], access: ['fixauth'], exposure: ['fixbucket'] },
    // Tartib: avval injection, keyin ruxsatlar, so'ng ochiq qolgan xizmatlar
    lessons: ['injection', 'access', 'exposure'].flatMap((group) => appsecLessons.filter((l) => l.group === group)),
    challenges: appsecChallenges,
    sandbox: { ...sandbox, setup: appsecPlayground, story: { uz: 'Vazifa yöq: zaif fayllarni ls, cat, grep va sed bilan erkin örganing.', en: 'No task: explore the vulnerable files with ls, cat, grep and sed.', ru: 'Без задания: изучайте уязвимые файлы через ls, cat, grep и sed.' } },
  },
  web: {
    plan: { basics: ['recon'], injection: ['bypass'], broken: ['otherorder'] },
    lessons: [...basics(webLessons), ...byGroup(grouped(webLessons))],
    challenges: webChallenges,
    sandbox: { ...sandbox, setup: webPlayground, story: { uz: 'Vazifa yöq: shop.local va safe.local ni curl bilan erkin tekşiring. help — röyxat.', en: 'No task: probe shop.local and safe.local with curl. help lists the commands.', ru: 'Без задания: свободно проверяйте shop.local и safe.local через curl. help — список.' } },
  },
  hardening: {
    plan: { basics: ['ssh'], access: ['hygiene'], process: ['minimal'], network: ['firewall'], accounts: ['accounts'], updates: ['leftovers'] },
    lessons: [...basics(hardeningLessons), ...byGroup(grouped([...hardeningLessons, ...hardeningMore]))],
    challenges: [...hardeningChallenges, ...hardeningMoreChallenges],
    sandbox: { ...sandbox, setup: hardeningPlayground, story: {"uz": "Vazifa yöq: sshd_config, id_rsa, ufw va xizmatlar bilan erkin tajriba qiling. help — röyxat.", "en": "No task: experiment freely with sshd_config, id_rsa, ufw and services. help lists the commands.", "ru": "Без задания: свободно экспериментируйте с sshd_config, id_rsa, ufw и службами. help — список."} },
  },
  netdef: {
    plan: { basics: ['scanner'], packets: ['cleartext'], detect: ['exfil'], defend: ['stop'], exposure: ['oldversion'], investigate: ['probe'] },
    lessons: [...basics(netdefLessons), ...byGroup(grouped([...netdefLessons, ...netdefMore]))],
    challenges: [...netdefChallenges, ...netdefMoreChallenges],
    sandbox: { ...sandbox, setup: netdefPlayground, story: {"uz": "Vazifa yöq: capture.pcap, dns.pcap va login.pcap ni tshark bilan, firewallni ufw va iptables bilan erkin tekşiring. help — röyxat.", "en": "No task: explore capture.pcap, dns.pcap and login.pcap with tshark and the firewall with ufw and iptables. help lists the commands.", "ru": "Без задания: изучайте capture.pcap, dns.pcap и login.pcap через tshark, а файрвол — через ufw и iptables. help — список."} },
  },
  ir: {
    plan: { basics: ['identify'], detect: ['breach'], defend: ['contain'], recover: ['cleanup'], analysis: ['c2port'], reporting: ['closeout'] },
    lessons: [...basics(irLessons), ...byGroup(grouped([...irLessons, ...irMore]))],
    challenges: [...irChallenges, ...irMoreChallenges],
    sandbox: { ...sandbox, setup: irPlayground, story: {"uz": "Vazifa yöq: auth.log, history.txt va cron.d ni erkin tekşiring. help — röyxat.", "en": "No task: explore auth.log, history.txt and cron.d freely. help lists the commands.", "ru": "Без задания: свободно изучайте auth.log, history.txt и cron.d. help — список."} },
  },
  cloud: {
    plan: { basics: ['findleak'], storage: ['lockdown'], iam: ['leastpriv'], network: ['closeports'] },
    lessons: [...basics(cloudLessons), ...byGroup(grouped(cloudLessons))],
    challenges: cloudChallenges,
    sandbox: { ...sandbox, setup: cloudPlayground, story: {"uz": "Vazifa yöq: aws s3, iam va ec2 buyruqlari bilan simulyatsiya qilingan bulutni erkin tekşiring. help — röyxat.", "en": "No task: explore the simulated cloud with aws s3, iam and ec2. help lists the commands.", "ru": "Без задания: свободно изучайте симулированное облако через aws s3, iam и ec2. help — список."} },
  },
  python: {
    plan: { basics: ['pwlen'], loops: ['failed'], advanced: ['crackpy'], functions: ['bigports'], automation: ['topip'] },
    lessons: [...basics(pythonLessons), ...byGroup(grouped([...pythonLessons, ...pythonMore]))],
    challenges: [...pythonChallenges, ...pythonMoreChallenges],
    sandbox: { ...sandbox, setup: pythonPlayground, story: {"uz": "Vazifa yöq: python3 -c \"...\" yoki python3 skript.py bilan erkin tajriba qiling. help — röyxat.", "en": "No task: experiment freely with python3 -c \"...\" or python3 script.py. help lists the commands.", "ru": "Без задания: свободно экспериментируйте с python3 -c \"...\" или python3 скрипт.py. help — список."} },
  },
  forensics: {
    plan: { basics: ['disguised'], metadata: ['author'], hidden: ['payload'], evidence: ['tampered'], timeline: ['firstlogin'] },
    lessons: [...basics(forensicsLessons), ...byGroup(grouped([...forensicsLessons, ...forensicsMore]))],
    challenges: [...forensicsChallenges, ...forensicsMoreChallenges],
    sandbox: { ...sandbox, setup: forensicsPlayground, story: { uz: 'Vazifa yöq: file, xxd, strings va exiftool bilan dalillarni erkin tekşiring. help — röyxat.', en: 'No task: examine the evidence freely with file, xxd, strings and exiftool. help lists the commands.', ru: 'Без задания: свободно изучайте улики через file, xxd, strings и exiftool. help — список.' } },
  },
  crypto: {
    plan: { basics: ['integrity'], passwords: ['cracker'], ciphers: ['decode'] },
    lessons: [...basics(cryptoLessons), ...byGroup(grouped(cryptoLessons))],
    challenges: cryptoChallenges,
    sandbox: { ...sandbox, setup: cryptoPlayground, story: { uz: 'Vazifa yöq: sha256sum, base64, tr, crack bilan erkin tajriba qiling. help — röyxat.', en: 'No task: experiment freely with sha256sum, base64, tr and crack. help lists the commands.', ru: 'Без задания: свободно экспериментируйте с sha256sum, base64, tr и crack. help — список.' } },
  },
  ssh: {
    plan: { basics: ['jump'], keys: ['locked'], servers: ['alias'] },
    lessons: [...basics(sshLessons), ...byGroup(grouped(sshLessons))],
    challenges: sshChallenges,
    sandbox: { ...sandbox, setup: sshPlayground, story: { uz: 'Vazifa yöq: ssh, ssh-keygen, scp bilan erkin tajriba qiling. help — röyxat.', en: 'No task: experiment freely with ssh, ssh-keygen and scp. help lists the commands.', ru: 'Без задания: свободно пробуйте ssh, ssh-keygen и scp. help — список.' } },
  },
  powershell: { plan: { basics: ['base', 'hunt'], system: ['cleanup'], search: ['needle', 'bruteforce'], text: ['unique'], access: ['tampered'], process: ['miner'], admin: ['lockdown'], network: ['port'], variables: ['pscalc'], logic: ['psfizz'], loops: ['psscript'], objects: ['psobjects'] }, lessons: [...basics(powershellLessons), ...byGroup(grouped(powershellLessons))], challenges: powershellChallenges, sandbox },
};
