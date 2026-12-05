// PowerShell darslari va challenge'lari. Hammasi simulyatsiya
import { locate } from '../terminal/core';
import type { Tree } from '../terminal/fs';
import type { Result, Shell } from '../terminal/shell';
import type { Challenge, Check, Group, Lesson, Text } from './recruit';

type Words = [uz: string, en: string, ru: string];
const words = ([uz, en, ru]: Words): Text => ({ uz, en, ru });

function lesson(group: Group | undefined, id: string, command: string, full: string, syntax: string, what: Words, when: Words, task: Words, setup: Tree, check: Check, hidden?: string[]): Lesson {
  return { group, id, command, full, syntax, what: words(what), when: words(when), task: words(task), setup, check, hidden };
}

const node = (s: Shell, path: string) => locate(s, `${s.home}/${path}`).node;
const text = (s: Shell, path: string) => {
  const found = node(s, path);
  return found?.type === 'file' ? found.content : undefined;
};
const ran = (command: RegExp, expected?: RegExp) => (_s: Shell, line: string, r: Result) => r.ok && command.test(line) && (!expected || expected.test(r.output));
const running = (s: Shell, name: string) => s.processes.some((p) => p.name === name);
const log = 'boot ok\nLogin failed for admin from 10.0.0.66\nbackup ok\nLogin failed for root from 10.0.0.66\n';
const numbers = Array.from({ length: 12 }, (_, i) => `qator ${i + 1}`).join('\n') + '\n';

export const powershellLessons: Lesson[] = [
  lesson(undefined, 'location', 'Get-Location', 'qisqasi: pwd', 'Get-Location',
    ['Qaysi papkada turganingizni ko\'rsatadi. PowerShell buyruqlari Fe\'l-Ot ko\'rinishida.', 'Shows the current folder. PowerShell commands are Verb-Noun.', 'Показывает текущую папку. Команды PowerShell — «Глагол-Существительное».'],
    ['"Men qayerdaman?" savoliga javob.', 'Answers "Where am I?"', 'Отвечает на «Где я?»'],
    ['Turgan joyingizni aniqlang.', 'Find out where you are.', 'Узнайте, где вы.'], {}, ran(/^(get-location|pwd|gl)$/i, /agent/)),
  lesson(undefined, 'childitem', 'Get-ChildItem', 'qisqasi: ls, dir', 'Get-ChildItem [-Force]',
    ['Papka ichidagilarni ko\'rsatadi. -Force yashirinlarini ham.', 'Lists a folder. -Force includes hidden items.', 'Показывает папку. -Force — и скрытые.'],
    ['Zararli dasturlar fayllarini yashiradi.', 'Malware hides its files.', 'Вредоносы прячут файлы.'],
    ['Yashirin fayllarni ham ko\'rsating.', 'List everything, including hidden files.', 'Покажите всё, включая скрытые.'],
    { 'notes.txt': 'hi\n', 'secret.txt': 'psst\n' }, ran(/^(get-childitem|ls|dir|gci)\b.*-force/i, /secret/), ['secret.txt']),
  lesson(undefined, 'setlocation', 'Set-Location', 'qisqasi: cd', 'Set-Location folder',
    ['Boshqa papkaga o\'tadi.', 'Moves to another folder.', 'Переходит в другую папку.'],
    ['Loglar turgan joyga borish.', 'Going where the logs are.', 'Перейти к логам.'],
    ['docs\\reports papkasiga kiring.', 'Go into docs\\reports.', 'Перейдите в docs\\reports.'], { docs: { reports: {} } }, (s) => s.cwd === `${s.home}/docs/reports`),
  lesson(undefined, 'newitem', 'New-Item', 'qisqasi: ni', 'New-Item name -ItemType Directory | File',
    ['Fayl yoki papka yaratadi.', 'Creates a file or folder.', 'Создаёт файл или папку.'],
    ['Tekshiruv uchun ish joyi tayyorlash.', 'Preparing a workspace.', 'Подготовить рабочую папку.'],
    ['lab nomli papka yarating.', 'Create a folder named lab.', 'Создайте папку lab.'], {}, (s) => node(s, 'lab')?.type === 'dir'),
  lesson(undefined, 'setcontent', 'Set-Content', 'faylga yozish', 'Set-Content file -Value text',
    ['Faylga matn yozadi (eskisini almashtiradi).', 'Writes text to a file, replacing it.', 'Пишет текст в файл, заменяя его.'],
    ['Skriptdan sozlama yozish.', 'Writing a config from a script.', 'Записать настройку из скрипта.'],
    ['todo.txt ga biror matn yozing.', 'Write some text to todo.txt.', 'Запишите текст в todo.txt.'], {}, (s) => !!text(s, 'todo.txt')?.trim()),
  lesson(undefined, 'addcontent', 'Add-Content', 'fayl oxiriga qo\'shish', 'Add-Content file -Value text',
    ['Fayl oxiriga qator qo\'shadi.', 'Appends a line to a file.', 'Добавляет строку в конец файла.'],
    ['Logga yozuv qo\'shish.', 'Adding a log entry.', 'Добавить запись в лог.'],
    ['notes.txt oxiriga "done" qo\'shing.', 'Append "done" to notes.txt.', 'Добавьте «done» в notes.txt.'], { 'notes.txt': 'start\n' }, (s) => text(s, 'notes.txt') === 'start\ndone\n'),
  lesson(undefined, 'getcontent', 'Get-Content', 'qisqasi: cat, type', 'Get-Content file [-TotalCount N | -Tail N]',
    ['Fayl ichini o\'qiydi.', 'Reads a file.', 'Читает файл.'],
    ['Log yoki sozlamani ko\'rish.', 'Viewing a log or config.', 'Посмотреть лог или конфиг.'],
    ['list.txt ning oxirgi 2 qatorini chiqaring.', 'Show the last 2 lines of list.txt.', 'Выведите последние 2 строки list.txt.'], { 'list.txt': numbers }, ran(/-tail\s+2/i, /^qator 11\nqator 12$/)),
  lesson(undefined, 'copyitem', 'Copy-Item', 'qisqasi: cp', 'Copy-Item source target',
    ['Nusxa oladi.', 'Copies.', 'Копирует.'],
    ['O\'zgartirishdan oldin zaxira.', 'Backup before editing.', 'Копия перед правкой.'],
    ['config.txt dan config.bak oling.', 'Copy config.txt to config.bak.', 'Скопируйте config.txt в config.bak.'], { 'config.txt': 'port=1\n' }, (s) => text(s, 'config.bak') === 'port=1\n'),
  lesson(undefined, 'moveitem', 'Move-Item', 'qisqasi: mv', 'Move-Item source target',
    ['Ko\'chiradi.', 'Moves.', 'Перемещает.'],
    ['Shubhali faylni karantinga olish.', 'Quarantining a suspicious file.', 'Убрать в карантин.'],
    ['virus.ps1 ni quarantine ga ko\'chiring.', 'Move virus.ps1 into quarantine.', 'Переместите virus.ps1 в quarantine.'], { 'virus.ps1': 'x\n', quarantine: {} }, (s) => !!node(s, 'quarantine/virus.ps1') && !node(s, 'virus.ps1')),
  lesson(undefined, 'renameitem', 'Rename-Item', 'qisqasi: ren', 'Rename-Item old new',
    ['Nomini o\'zgartiradi.', 'Renames.', 'Переименовывает.'],
    ['Zararli skriptni zararsizlantirish.', 'Defusing a script.', 'Обезвредить скрипт.'],
    ['draft.txt ni final.txt qiling.', 'Rename draft.txt to final.txt.', 'Переименуйте draft.txt в final.txt.'], { 'draft.txt': 'v1\n' }, (s) => !!node(s, 'final.txt')),
  lesson(undefined, 'removeitem', 'Remove-Item', 'qisqasi: rm, del', 'Remove-Item path [-Recurse]',
    ['O\'chiradi. Savatga tushmaydi!', 'Deletes. No recycle bin!', 'Удаляет. Мимо корзины!'],
    ['Keraksiz papkalarni tozalash.', 'Cleaning junk folders.', 'Очистить мусорные папки.'],
    ['temp papkasini ichidagilari bilan o\'chiring.', 'Delete temp with its contents.', 'Удалите temp с содержимым.'], { temp: { 'a.tmp': 'x\n' } }, (s) => !node(s, 'temp')),
  lesson(undefined, 'gethelp', 'Get-Help', 'yordam', 'Get-Help command',
    ['Buyruq haqida ma\'lumot va qisqa nomlari.', 'Help about a command and its aliases.', 'Справка и псевдонимы команды.'],
    ['Yangi buyruqni o\'rganishda.', 'Learning a new command.', 'Изучая новую команду.'],
    ['Get-ChildItem haqida yordam oling.', 'Get help about Get-ChildItem.', 'Получите справку по Get-ChildItem.'], {}, ran(/^(get-help|help|man)\s+get-childitem$/i, /SYNOPSIS/)),
  lesson(undefined, 'getcommand', 'Get-Command', 'buyruq qidirish', 'Get-Command [word]',
    ['Buyruqlarni nomi bo\'yicha topadi.', 'Finds commands by name.', 'Ищет команды по имени.'],
    ['Buyruq nomini eslolmaganingizda.', 'When you cannot recall a name.', 'Если забыли название.'],
    ['Nomida "Net" bor buyruqlarni toping.', 'Find commands containing "Net".', 'Найдите команды со словом «Net».'], {}, ran(/^(get-command|gcm)\s+\*?net\*?$/i, /Get-NetTCPConnection/)),
  lesson(undefined, 'gethistory', 'Get-History', 'qisqasi: history', 'Get-History',
    ['Yozilgan buyruqlar.', 'Commands you typed.', 'Введённые команды.'],
    ['Tergovda nima qilinganini ko\'rish.', 'Forensics.', 'Расследование.'],
    ['Tarixni chiqaring.', 'Show the history.', 'Выведите историю.'], {}, ran(/^(get-history|history|h)$/i, /history|Get-History|h/i)),
  lesson(undefined, 'clearhost', 'Clear-Host', 'qisqasi: cls', 'Clear-Host',
    ['Ekranni tozalaydi.', 'Clears the screen.', 'Очищает экран.'],
    ['Ekran to\'lganda.', 'When the screen is crowded.', 'Когда экран переполнен.'],
    ['Ekranni tozalang.', 'Clear the screen.', 'Очистите экран.'], {}, ran(/^(clear-host|cls|clear)$/i)),

  lesson('system', 'whoami', 'whoami', 'who am I', 'whoami',
    ['Foydalanuvchi nomi.', 'Your user name.', 'Имя пользователя.'],
    ['Huquqlarni bilish.', 'Knowing your privileges.', 'Узнать свои права.'],
    ['Kim ekaningizni aniqlang.', 'Find who you are.', 'Узнайте, кто вы.'], {}, ran(/^whoami$/i, /agent/)),
  lesson('system', 'hostname', 'hostname', 'kompyuter nomi', 'hostname',
    ['Kompyuter nomi.', 'The computer name.', 'Имя компьютера.'],
    ['Mashinalarni adashtirmaslik.', 'Not confusing machines.', 'Не путать машины.'],
    ['Nomini chiqaring.', 'Print it.', 'Выведите имя.'], {}, ran(/^hostname$/i, /CYBER/)),
  lesson('system', 'getdate', 'Get-Date', 'sana va vaqt', 'Get-Date',
    ['Hozirgi sana va vaqt.', 'Current date and time.', 'Текущие дата и время.'],
    ['Log vaqtlarini solishtirish.', 'Matching log times.', 'Сверить время логов.'],
    ['Vaqtni chiqaring.', 'Print the time.', 'Выведите время.'], {}, ran(/^get-date$/i, /\d\d:\d\d/)),
  lesson('system', 'getservice', 'Get-Service', 'xizmatlar', 'Get-Service [name]',
    ['Xizmatlar va holati.', 'Services and their state.', 'Службы и их состояние.'],
    ['Keraksiz yoki xavfli xizmatlarni topish.', 'Finding risky services.', 'Найти опасные службы.'],
    ['RemoteRegistry holatini ko\'ring.', 'Check RemoteRegistry.', 'Проверьте RemoteRegistry.'], {}, ran(/^(get-service|gsv)\s+remoteregistry$/i, /Running/)),

  lesson('search', 'selectstring', 'Select-String', 'qisqasi: sls', 'Select-String -Pattern word -Path file',
    ['Fayldan so\'z bor qatorlarni topadi.', 'Finds lines containing a word.', 'Ищет строки со словом.'],
    ['Loglardan hujum izini topish.', 'Finding attacks in logs.', 'Искать следы атак в логах.'],
    ['system.log dan "failed" ni qidiring.', 'Search system.log for "failed".', 'Найдите «failed» в system.log.'], { 'system.log': log }, ran(/^(select-string|sls)\s/i, /failed/)),

  lesson('text', 'sortobject', 'Sort-Object', 'tartiblash', 'Get-Content file | Sort-Object [-Unique]',
    ['Qatorlarni tartiblaydi. Bu simulyatorda pipe matn uzatadi (haqiqiy PowerShell obyekt uzatadi).', 'Sorts lines. This simulator pipes text; real PowerShell pipes objects.', 'Сортирует строки. Здесь конвейер передаёт текст, а настоящий PowerShell — объекты.'],
    ['IP ro\'yxatidan takrorlarni olib tashlash.', 'Removing duplicate IPs.', 'Убрать повторы IP.'],
    ['ips.txt ni takrorsiz tartiblang.', 'Sort ips.txt without duplicates.', 'Отсортируйте ips.txt без повторов.'], { 'ips.txt': '10.0.0.9\n10.0.0.1\n10.0.0.9\n' }, ran(/\|\s*(sort-object|sort)\b.*-unique/i, /^10\.0\.0\.1\n10\.0\.0\.9$/)),
  lesson('text', 'selectobject', 'Select-Object', 'tanlab olish', '... | Select-Object -First N',
    ['Natijadan bir qismini oladi.', 'Takes part of the output.', 'Берёт часть вывода.'],
    ['Katta ro\'yxatning boshini ko\'rish.', 'Seeing the top of a long list.', 'Посмотреть начало списка.'],
    ['list.txt ning birinchi 3 qatorini pipe bilan oling.', 'Take the first 3 lines of list.txt with a pipe.', 'Возьмите первые 3 строки через конвейер.'], { 'list.txt': numbers }, ran(/\|\s*(select-object|select)\s+-first\s+3/i, /qator 3$/)),
  lesson('text', 'measureobject', 'Measure-Object', 'sanash', '... | Measure-Object -Line',
    ['Qatorlar sonini sanaydi.', 'Counts lines.', 'Считает строки.'],
    ['Nechta muvaffaqiyatsiz urinish bo\'lganini bilish.', 'Counting failed attempts.', 'Посчитать неудачные попытки.'],
    ['system.log dagi "failed" qatorlarni sanang.', 'Count the "failed" lines in system.log.', 'Посчитайте строки с «failed».'], { 'system.log': log }, ran(/\|\s*(measure-object|measure)\b/i, /\n2$/)),

  lesson('access', 'filehash', 'Get-FileHash', 'butunlikni tekshirish', 'Get-FileHash file',
    ['Faylning SHA256 "barmoq izi". Bir harf o\'zgarsa ham butunlay boshqa chiqadi.', 'The SHA256 fingerprint of a file. One changed letter changes it all.', 'SHA256-отпечаток файла. Изменится буква — изменится всё.'],
    ['Fayl almashtirilmaganini tekshirish.', 'Checking a file was not tampered with.', 'Проверить, что файл не подменён.'],
    ['setup.exe ning xeshini hisoblang.', 'Hash setup.exe.', 'Вычислите хеш setup.exe.'], { 'setup.exe': 'MZ\n' }, ran(/^get-filehash\s+\.?\\?setup\.exe$/i, /SHA256/)),

  lesson('process', 'getprocess', 'Get-Process', 'qisqasi: ps', 'Get-Process [name]',
    ['Jarayonlar ro\'yxati.', 'Running processes.', 'Список процессов.'],
    ['Begona dasturni topish.', 'Spotting a stranger.', 'Найти чужую программу.'],
    ['Jarayonlarni chiqaring.', 'List processes.', 'Выведите процессы.'], {}, ran(/^(get-process|ps|gps)$/i, /miner/)),
  lesson('process', 'stopprocess', 'Stop-Process', 'qisqasi: kill', 'Stop-Process -Id N | -Name x',
    ['Jarayonni to\'xtatadi.', 'Stops a process.', 'Завершает процесс.'],
    ['Zararli dasturni yopish.', 'Closing malware.', 'Закрыть вредонос.'],
    ['miner jarayonini to\'xtating.', 'Stop the miner process.', 'Остановите miner.'], {}, (s) => !running(s, 'miner.exe')),
  lesson('admin', 'stopservice', 'Stop-Service', 'xizmatni to\'xtatish', 'Stop-Service name',
    ['Xizmatni to\'xtatadi.', 'Stops a service.', 'Останавливает службу.'],
    ['Keraksiz masofaviy kirish xizmatini o\'chirish.', 'Disabling unneeded remote access.', 'Отключить лишний удалённый доступ.'],
    ['RemoteRegistry xizmatini to\'xtating.', 'Stop RemoteRegistry.', 'Остановите RemoteRegistry.'], {}, (s) => s.services.RemoteRegistry === false),
  lesson('admin', 'startservice', 'Start-Service', 'xizmatni ishga tushirish', 'Start-Service name',
    ['Xizmatni ishga tushiradi.', 'Starts a service.', 'Запускает службу.'],
    ['Yangilanish xizmatini qayta yoqish.', 'Re-enabling updates.', 'Снова включить обновления.'],
    ['wuauserv (Windows Update) ni yoqing.', 'Start wuauserv (Windows Update).', 'Запустите wuauserv.'], {}, (s) => s.services.wuauserv === true),

  lesson('network', 'netip', 'Get-NetIPAddress', 'IP manzillar', 'Get-NetIPAddress',
    ['Tarmoq manzillari.', 'Network addresses.', 'Сетевые адреса.'],
    ['O\'z IP ingizni bilish.', 'Finding your IP.', 'Узнать свой IP.'],
    ['Manzillarni chiqaring.', 'List addresses.', 'Выведите адреса.'], {}, ran(/^(get-netipaddress|ipconfig)$/i, /10\.0\.0\.2/)),
  lesson('network', 'testconnection', 'Test-Connection', 'qisqasi: ping', 'Test-Connection host',
    ['Kompyuter javob berayotganini tekshiradi.', 'Checks a host answers.', 'Проверяет ответ узла.'],
    ['Aloqani tekshirish.', 'Connectivity check.', 'Проверка связи.'],
    ['target.local ni tekshiring.', 'Test target.local.', 'Проверьте target.local.'], {}, ran(/^(test-connection|ping)\s+target\.local$/i, /Reply/)),
  lesson('network', 'resolvedns', 'Resolve-DnsName', 'DNS so\'rovi', 'Resolve-DnsName domain',
    ['Domen IP manzilini beradi.', 'Resolves a domain.', 'Разрешает домен.'],
    ['Domen qayerga qarayotganini bilish.', 'Seeing where a domain points.', 'Куда указывает домен.'],
    ['target.local ni so\'rang.', 'Resolve target.local.', 'Разрешите target.local.'], {}, ran(/^(resolve-dnsname|nslookup)\s+target\.local$/i, /10\.0\.0\.5/)),
  lesson('network', 'nettcp', 'Get-NetTCPConnection', 'portlar', 'Get-NetTCPConnection [-LocalPort N]',
    ['Ochiq portlar va ularni ochgan jarayon.', 'Open ports and their owners.', 'Открытые порты и их владельцы.'],
    ['"Orqa eshik" portni topish.', 'Finding a back door.', 'Найти «чёрный ход».'],
    ['4444-portni kim ochganini ko\'ring.', 'See who holds port 4444.', 'Кто занял порт 4444?'], {}, ran(/-localport\s+4444/i, /1337/)),
];

const FLAG = 'CT{p0w3r_sh3ll_hunt3r}';
const auth = 'Failed password for root from 10.0.0.23\nFailed password for root from 10.0.0.66\nAccepted password for root from 10.0.0.66\nAccepted password for agent from 10.0.0.2\n';
const t = (uz: string, en: string, ru: string) => ({ uz, en, ru });

export const powershellChallenges: Challenge[] = [
  {
    id: 'base', difficulty: 1, points: 100,
    title: t('Shtab qurish', 'Build the base', 'Создать штаб'), story: t('Agent, yangi operatsiya boshlandi.', 'Agent, a new operation has begun.', 'Агент, началась операция.'),
    task: t('projects papkasini oching va ichida readme.txt yarating.', 'Create a projects folder with readme.txt inside.', 'Создайте папку projects и в ней readme.txt.'),
    setup: {}, hints: [t('Avval papka, keyin fayl.', 'Folder first, then the file.', 'Сначала папка, потом файл.'), t('New-Item', 'New-Item', 'New-Item')],
    check: (s) => node(s, 'projects/readme.txt')?.type === 'file',
  },
  {
    id: 'hunt', difficulty: 2, points: 200,
    title: t('Yashirin flag', 'The hidden flag', 'Скрытый флаг'), story: t('Hujumchi iz qoldirgan.', 'The attacker left a trace.', 'Остался след.'),
    task: t('Flagni toping va yuboring: submit CT{...}', 'Find the flag: submit CT{...}', 'Найдите флаг: submit CT{...}'),
    setup: { work: { 'todo.txt': 'nothing\n', cache: { 'flag.txt': `${FLAG}\n` } } }, hidden: ['work/cache'],
    hints: [t('Hamma narsa ko\'rinmaydi.', 'Not everything is visible.', 'Не всё видно.'), t('Get-ChildItem -Force -Recurse', 'Get-ChildItem -Force -Recurse', 'Get-ChildItem -Force -Recurse')],
    check: (_s, line) => line === `submit ${FLAG}`,
  },
  {
    id: 'cleanup', difficulty: 1, points: 150,
    title: t('Dalilni saqlang', 'Preserve the evidence', 'Сохраните улику'), story: t('Serverga kimdir kirgan.', 'Someone broke in.', 'Кто-то проник на сервер.'),
    task: t('access.log nusxasini evidence papkasiga qo\'ying (asli qolsin) va dropper.ps1 ni o\'chiring.', 'Copy access.log into evidence (keep the original) and delete dropper.ps1.', 'Скопируйте access.log в evidence (оригинал оставьте) и удалите dropper.ps1.'),
    setup: { 'access.log': auth, 'dropper.ps1': 'bad\n', evidence: {} },
    hints: [t('Avval nusxa, keyin o\'chirish.', 'Copy first, delete second.', 'Сначала копия, потом удаление.'), t('Copy-Item, Remove-Item', 'Copy-Item, Remove-Item', 'Copy-Item, Remove-Item')],
    check: (s) => text(s, 'evidence/access.log') === auth && text(s, 'access.log') === auth && !node(s, 'dropper.ps1'),
  },
  {
    id: 'needle', difficulty: 1, points: 150,
    title: t('Loglardagi igna', 'Needle in the logs', 'Иголка в логах'), story: t('Hujumchi loglarga belgi qoldirgan.', 'The attacker left a mark in the logs.', 'Злоумышленник оставил метку.'),
    task: t('logs papkasidan flagni toping: submit CT{...}', 'Find the flag in the logs folder: submit CT{...}', 'Найдите флаг в папке logs: submit CT{...}'),
    setup: { logs: { 'web.log': 'GET /\n'.repeat(20), 'app.log': 'ok\n'.repeat(15) + 'note=CT{s3l3ct_th3_str1ng}\n', 'db.log': 'query ok\n'.repeat(15) } },
    hints: [t('Fayllarni bittalab o\'qimang.', 'Do not read files one by one.', 'Не читайте по одному.'), t('Select-String CT logs\\*.log', 'Select-String CT logs\\*.log', 'Select-String CT logs\\*.log')],
    check: (_s, line) => line === 'submit CT{s3l3ct_th3_str1ng}',
  },
  {
    id: 'unique', difficulty: 2, points: 200,
    title: t('Mehmonlar ro\'yxati', 'Visitor list', 'Список гостей'), story: t('Logda manzillar takrorlanib ketgan.', 'Addresses repeat all over the log.', 'Адреса в логе повторяются.'),
    task: t('ips.txt dagi manzillarni takrorsiz, tartiblab unique.txt ga yozing.', 'Write the addresses from ips.txt to unique.txt, sorted and without duplicates.', 'Запишите адреса из ips.txt в unique.txt без повторов, по порядку.'),
    setup: { 'ips.txt': '10.0.0.9\n10.0.0.66\n10.0.0.9\n10.0.0.2\n10.0.0.66\n' },
    hints: [t('Tartiblang va natijani faylga yo\'naltiring.', 'Sort, then redirect into a file.', 'Отсортируйте и перенаправьте в файл.'), t('Get-Content ips.txt | Sort-Object -Unique > unique.txt', 'Get-Content ips.txt | Sort-Object -Unique > unique.txt', 'Get-Content ips.txt | Sort-Object -Unique > unique.txt')],
    check: (s) => text(s, 'unique.txt')?.trim() === '10.0.0.2\n10.0.0.66\n10.0.0.9',
  },
  {
    id: 'miner', difficulty: 2, points: 200,
    title: t('Mayner ovi', 'Miner hunt', 'Охота на майнер'), story: t('Protsessor 97% band.', 'The CPU is at 97%.', 'Процессор занят на 97%.'),
    task: t('Zararli jarayonni to\'xtating va downloads\\miner.exe ni o\'chiring.', 'Stop the malicious process and delete downloads\\miner.exe.', 'Остановите процесс и удалите downloads\\miner.exe.'),
    setup: { downloads: { 'miner.exe': 'MZ\n', 'photo.jpg': 'img\n' } },
    hints: [t('Avval jarayon, keyin fayl.', 'Process first, then the file.', 'Сначала процесс, потом файл.'), t('Get-Process, Stop-Process, Remove-Item', 'Get-Process, Stop-Process, Remove-Item', 'Get-Process, Stop-Process, Remove-Item')],
    check: (s) => !running(s, 'miner.exe') && !node(s, 'downloads/miner.exe') && !!node(s, 'downloads/photo.jpg'),
  },
  {
    id: 'lockdown', difficulty: 2, points: 250,
    title: t('Eshiklarni yoping', 'Lock the doors', 'Закройте двери'), story: t('Keraksiz masofaviy xizmatlar ochiq, yangilanish esa o\'chiq.', 'Needless remote services run while updates are off.', 'Лишние службы работают, а обновления выключены.'),
    task: t('RemoteRegistry va WinRM ni to\'xtating, wuauserv ni yoqing.', 'Stop RemoteRegistry and WinRM, start wuauserv.', 'Остановите RemoteRegistry и WinRM, запустите wuauserv.'),
    setup: {},
    hints: [t('Avval xizmatlar holatini ko\'ring.', 'Check the services first.', 'Сначала посмотрите службы.'), t('Get-Service, Stop-Service, Start-Service', 'Get-Service, Stop-Service, Start-Service', 'Get-Service, Stop-Service, Start-Service')],
    check: (s) => !s.services.RemoteRegistry && !s.services.WinRM && s.services.wuauserv,
  },
  {
    id: 'port', difficulty: 2, points: 250,
    title: t('Orqa eshik', 'Back door', 'Чёрный ход'), story: t('4444-portni kimdir tinglayapti.', 'Something listens on 4444.', 'Кто-то слушает порт 4444.'),
    task: t('4444-portni ochgan jarayonni topib to\'xtating.', 'Find and stop the process on port 4444.', 'Найдите и остановите процесс на порту 4444.'),
    setup: {}, hints: [t('Avval portlarni ko\'ring.', 'Look at the ports first.', 'Сначала порты.'), t('Get-NetTCPConnection, keyin Stop-Process -Id', 'Get-NetTCPConnection, then Stop-Process -Id', 'Get-NetTCPConnection, затем Stop-Process -Id')],
    check: (s) => !running(s, 'miner.exe'),
  },
  {
    id: 'bruteforce', difficulty: 2, points: 300,
    title: t('Parol terish hujumi', 'Brute force', 'Перебор паролей'), story: t('Kimdir parolni terib kirib olgan.', 'Someone guessed their way in.', 'Кто-то подобрал пароль.'),
    task: t('auth.log dan root bo\'lib kirgan IP ni blocklist.txt ga yozing.', 'Write the IP that got in as root to blocklist.txt.', 'Запишите IP, вошедший как root, в blocklist.txt.'),
    setup: { 'auth.log': auth }, hints: [t('Muvaffaqiyatli kirishlarni qidiring.', 'Search successful logins.', 'Ищите успешные входы.'), t('Select-String Accepted auth.log, keyin Set-Content', 'Select-String Accepted auth.log, then Set-Content', 'Select-String Accepted auth.log, затем Set-Content')],
    check: (s) => text(s, 'blocklist.txt')?.trim() === '10.0.0.66',
  },
  {
    id: 'tampered', difficulty: 3, points: 400,
    title: t('Almashtirilgan fayl', 'Tampered file', 'Подменённый файл'), story: t('Uchta nusxadan bittasiga tegilgan.', 'One of three copies was altered.', 'Одну из трёх копий изменили.'),
    task: t('Get-FileHash bilan boshqalardan farq qiladigan faylni toping va uni o\'chiring.', 'Use Get-FileHash to find the file that differs, and delete it.', 'Найдите через Get-FileHash отличающийся файл и удалите его.'),
    setup: { release: { 'app1.exe': 'MZ build 7\n', 'app2.exe': 'MZ build 7 \n', 'app3.exe': 'MZ build 7\n' } },
    hints: [t('Bir xil fayllarning xeshi bir xil.', 'Identical files share a hash.', 'Одинаковые файлы — один хеш.'), t('Get-FileHash release\\app1.exe ...', 'Get-FileHash release\\app1.exe ...', 'Get-FileHash release\\app1.exe ...')],
    check: (s) => !node(s, 'release/app2.exe') && !!node(s, 'release/app1.exe') && !!node(s, 'release/app3.exe') && s.history.some((l) => /get-filehash/i.test(l)),
  },
];
