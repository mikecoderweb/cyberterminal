// Windows CMD darslari (asosiy 8 tadan tashqari). Hammasi simulyatsiya
import { locate } from '../terminal/core';
import type { Tree } from '../terminal/fs';
import type { Shell } from '../terminal/shell';
import type { Check, Group, Lesson, Text } from './recruit';

type Words = [uz: string, en: string, ru: string];
const words = ([uz, en, ru]: Words): Text => ({ uz, en, ru });

function lesson(group: Group | undefined, id: string, command: string, full: string, syntax: string, what: Words, when: Words, task: Words, setup: Tree, check: Check, hidden?: string[]): Lesson {
  return { group, id, command, full, syntax, what: words(what), when: words(when), task: words(task), setup, check, hidden };
}

const node = (shell: Shell, path: string) => locate(shell, `${shell.home}/${path}`).node;
const shows = (command: RegExp, expected: RegExp): Check => (_s, line, r) => r.ok && command.test(line) && expected.test(r.output);

const log = 'boot ok\nLogin failed for admin from 10.0.0.66\nbackup ok\nLogin failed for root from 10.0.0.66\n';

export const windowsMore: Lesson[] = [
  // Asosiy bo'lim davomi
  lesson(undefined, 'move', 'move', 'move', 'move source target',
    ['Faylni boşqa joyga köçiradi.', 'Moves a file somewhere else.', 'Перемещает файл в другое место.'],
    ['Şubhali faylni karantinga oliş.', 'Moving a suspicious file into quarantine.', 'Убрать подозрительный файл в карантин.'],
    ['virus.bat ni quarantine papkasiga köçiring.', 'Move virus.bat into the quarantine folder.', 'Переместите virus.bat в папку quarantine.'],
    { 'virus.bat': 'bad\n', quarantine: {} }, (s) => !!node(s, 'quarantine/virus.bat') && !node(s, 'virus.bat')),
  lesson(undefined, 'rmdir', 'rmdir', 'remove directory (rd)', 'rmdir /s /q folder',
    ['Papkani öçiradi. /s içidagilari bilan, /q söramasdan.', 'Removes a folder. /s with contents, /q without asking.', 'Удаляет папку. /s — с содержимым, /q — без вопросов.'],
    ['Vaqtinçalik yoki zararli papkani tozalaş. Ehtiyot böling!', 'Cleaning temporary or malicious folders. Be careful!', 'Очистка временных или вредных папок. Осторожно!'],
    ['temp papkasini içidagilari bilan öçiring.', 'Delete the temp folder with its contents.', 'Удалите папку temp вместе с содержимым.'],
    { temp: { 'a.tmp': 'x\n' } }, (s) => !node(s, 'temp')),
  lesson(undefined, 'tree', 'tree', 'tree', 'tree /f',
    ['Papkalar tuzilişini daraxt körinişida çizadi. /f fayllarni ham körsatadi.', 'Draws the folder structure. /f includes files.', 'Рисует структуру папок. /f показывает и файлы.'],
    ['Notaniş papka içini bir qaraşda köriş.', 'Seeing an unfamiliar folder at a glance.', 'Быстро изучить незнакомую папку.'],
    ['Daraxtni fayllari bilan çiqaring.', 'Show the tree including files.', 'Выведите дерево вместе с файлами.'],
    { project: { src: { 'main.py': 'x\n' }, 'readme.txt': 'x\n' } }, shows(/^tree\b.*\/f/i, /main\.py/)),
  lesson(undefined, 'cls', 'cls', 'clear screen', 'cls',
    ['Ekranni tozalaydi.', 'Clears the screen.', 'Очищает экран.'],
    ['Çiqişlar köpayib ketganda.', 'When the screen gets crowded.', 'Когда на экране слишком много текста.'],
    ['Ekranni tozalang.', 'Clear the screen.', 'Очистите экран.'],
    {}, (_s, line, r) => r.ok && /^cls$/i.test(line)),
  lesson(undefined, 'help', 'help', 'help', 'help [command]',
    ['Buyruqlar röyxati yoki bitta buyruq haqida ma\'lumot.', 'Lists commands or explains one.', 'Список команд или справка по одной.'],
    ['Buyruqni unutganingizda birinçi yordamçi.', 'Your first stop when you forget a command.', 'Первое место, если забыли команду.'],
    ['copy buyruği haqida yordam oling.', 'Get help about copy.', 'Получите справку по copy.'],
    {}, shows(/^help\s+copy$/i, /Cop/)),
  lesson(undefined, 'history', 'history', 'command history', 'history',
    ['Yozilgan buyruqlar röyxati.', 'Lists the commands you typed.', 'Список введённых команд.'],
    ['Tergovda: bu kompyuterda nima qilinganini köriş.', 'Forensics: what was done on this machine.', 'Расследование: что делали на этом компьютере.'],
    ['Buyruqlar tarixini çiqaring.', 'Show the command history.', 'Выведите историю команд.'],
    {}, (_s, line, r) => r.ok && /^history$/i.test(line)),

  lesson('system', 'whoami', 'whoami', 'who am I', 'whoami',
    ['Qaysi foydalanuvçi ekaningizni körsatadi.', 'Shows which user you are.', 'Показывает, кто вы в системе.'],
    ['Kirgaç huquqlaringizni biliş uçun.', 'To learn your privileges after getting in.', 'Чтобы узнать свои права после входа.'],
    ['Foydalanuvçi nomingizni aniqlang.', 'Find your user name.', 'Узнайте своё имя пользователя.'],
    {}, shows(/^whoami$/i, /agent/)),
  lesson('system', 'hostname', 'hostname', 'host name', 'hostname',
    ['Kompyuter nomini körsatadi.', 'Shows the computer name.', 'Показывает имя компьютера.'],
    ['Qaysi maşinada işlayotganingizni adaştirmaslik uçun.', 'So you do not confuse machines.', 'Чтобы не перепутать машины.'],
    ['Kompyuter nomini çiqaring.', 'Print the computer name.', 'Выведите имя компьютера.'],
    {}, shows(/^hostname$/i, /CYBER/)),
  lesson('system', 'ver', 'ver', 'version', 'ver',
    ['Windows versiyasini körsatadi.', 'Shows the Windows version.', 'Показывает версию Windows.'],
    ['Versiyaga qarab zaifliklar va yangilanişlar farq qiladi.', 'Vulnerabilities and patches depend on the version.', 'От версии зависят уязвимости и обновления.'],
    ['Versiyani aniqlang.', 'Find the version.', 'Узнайте версию.'],
    {}, shows(/^ver$/i, /Version/)),
  lesson('system', 'systeminfo', 'systeminfo', 'system information', 'systeminfo',
    ['Tizim haqida batafsil ma\'lumot.', 'Detailed system information.', 'Подробные сведения о системе.'],
    ['OS Gathering: tekşiruvning birinçi qadami.', 'OS gathering: the first step of an audit.', 'Сбор сведений об ОС: первый шаг проверки.'],
    ['Tizim ma\'lumotini çiqaring.', 'Print system information.', 'Выведите сведения о системе.'],
    {}, shows(/^systeminfo$/i, /OS Name/)),
  lesson('system', 'set', 'set', 'environment variables', 'set',
    ['Muhit özgaruvçilarini körsatadi.', 'Shows environment variables.', 'Показывает переменные окружения.'],
    ['Ularda ba\'zan parol va kalitlar qolib ketadi.', 'Passwords and keys are sometimes left there.', 'Там иногда остаются пароли и ключи.'],
    ['Özgaruvçilar röyxatini çiqaring.', 'List the variables.', 'Выведите список переменных.'],
    {}, shows(/^set$/i, /USERNAME=/)),
  lesson('system', 'date', 'date /t', 'date and time', 'date /t | time /t',
    ['Sana (date) va vaqtni (time) körsatadi.', 'Shows the date and the time.', 'Показывает дату и время.'],
    ['Loglardagi hodisalarni vaqt bilan soliştiriş.', 'Matching log events against the clock.', 'Сопоставить события логов со временем.'],
    ['Bugungi sanani çiqaring.', 'Print today\'s date.', 'Выведите сегодняшнюю дату.'],
    {}, shows(/^date(\s+\/t)?$/i, /\d/)),
  lesson('system', 'where', 'where', 'locate a program', 'where name',
    ['Buyruq fayli qayerda turganini körsatadi.', 'Shows where a program lives.', 'Показывает, где лежит программа.'],
    ['Soxta dastur tizim buyruği örnini egallamaganini tekşiriş.', 'Checking that nothing impersonates a system tool.', 'Проверить, не подменили ли системную утилиту.'],
    ['ping qayerda joylaşganini toping.', 'Find where ping lives.', 'Найдите, где находится ping.'],
    {}, shows(/^where\s+ping$/i, /System32/)),

  lesson('search', 'findstr', 'findstr', 'find string', 'findstr [/i /n /v] word file',
    ['Fayldan söz bor qatorlarni topadi. /i harf kattaligini farqlamaydi.', 'Finds lines containing a word. /i ignores case.', 'Ищет строки со словом. /i — без учёта регистра.'],
    ['Loglardan muvaffaqiyatsiz kirişlarni topiş.', 'Finding failed logins in logs.', 'Найти неудачные входы в логах.'],
    ['system.log dan "failed" bor qatorlarni çiqaring.', 'Show lines containing "failed" in system.log.', 'Выведите строки с «failed» из system.log.'],
    { 'system.log': log }, shows(/^findstr\s/i, /failed/)),

  lesson('text', 'more', 'more', 'page output', 'type file | more',
    ['Uzun çiqişni sahifalab körsatadi.', 'Shows long output page by page.', 'Показывает длинный вывод по страницам.'],
    ['Katta fayllarni öqişda.', 'When reading big files.', 'При чтении больших файлов.'],
    ['notes.txt ni more orqali öqing (pipe bilan).', 'Read notes.txt through more using a pipe.', 'Прочитайте notes.txt через more с помощью конвейера.'],
    { 'notes.txt': 'line one\nline two\n' }, shows(/\|\s*more\b/i, /line two/)),
  lesson('text', 'sort', 'sort', 'sort', 'sort file [/r]',
    ['Qatorlarni tartiblaydi. /r teskari tartib.', 'Sorts lines. /r reverses.', 'Сортирует строки. /r — в обратном порядке.'],
    ['IP yoki nomlar röyxatini tartibga soliş.', 'Ordering a list of IPs or names.', 'Упорядочить список IP или имён.'],
    ['names.txt ni tartiblab çiqaring.', 'Print names.txt sorted.', 'Выведите names.txt отсортированным.'],
    { 'names.txt': 'zafar\nali\nmadina\n' }, shows(/^sort\s/i, /ali\nmadina\nzafar/)),

  lesson('access', 'attrib', 'attrib', 'file attributes', 'attrib [+h -h +r -r] file',
    ['Fayl atributlarini körsatadi va özgartiradi: H yaşirin, R faqat öqiş.', 'Shows or changes attributes: H hidden, R read-only.', 'Показывает и меняет атрибуты: H — скрытый, R — только чтение.'],
    ['Muhim faylni tasodifan özgartirişdan himoyalaş.', 'Protecting an important file from accidental edits.', 'Защитить важный файл от случайной правки.'],
    ['passwords.txt ni faqat öqiladigan qiling.', 'Make passwords.txt read-only.', 'Сделайте passwords.txt доступным только для чтения.'],
    { 'passwords.txt': 'x\n' }, (s) => { const n = node(s, 'passwords.txt'); return !!n && (n.mode & 0o200) === 0; }),

  lesson('process', 'tasklist', 'tasklist', 'task list', 'tasklist',
    ['Işlab turgan jarayonlar röyxati.', 'Lists running processes.', 'Список запущенных процессов.'],
    ['Protsessorni yeyayotgan begona dasturni topiş.', 'Spotting a strange program eating the CPU.', 'Найти чужую программу, грузящую процессор.'],
    ['Jarayonlar röyxatini çiqaring.', 'List the processes.', 'Выведите список процессов.'],
    {}, shows(/^tasklist$/i, /miner\.exe/)),
  lesson('process', 'taskkill', 'taskkill', 'task kill', 'taskkill /PID number /F | /IM name /F',
    ['Jarayonni töxtatadi.', 'Stops a process.', 'Завершает процесс.'],
    ['Zararli yoki qotib qolgan dasturni yopiş.', 'Closing a malicious or frozen program.', 'Закрыть вредоносную или зависшую программу.'],
    ['miner.exe jarayonini töxtating.', 'Stop the miner.exe process.', 'Остановите процесс miner.exe.'],
    {}, (s) => !s.processes.some((p) => p.name === 'miner.exe')),

  lesson('network', 'ipconfig', 'ipconfig', 'IP configuration', 'ipconfig [/all]',
    ['Tarmoq sozlamalari: IP, niqob, şlyuz. /all MAC manzilni ham beradi.', 'Network settings. /all adds the MAC address.', 'Настройки сети. /all добавляет MAC-адрес.'],
    ['Tarmoq muammosini yoki öz manzilingizni aniqlaş.', 'Diagnosing the network or finding your address.', 'Диагностика сети или поиск своего адреса.'],
    ['MAC manzil ham körinadigan qilib çiqaring.', 'Show the output including the MAC address.', 'Выведите вместе с MAC-адресом.'],
    {}, shows(/^ipconfig\s+\/all$/i, /Physical Address/)),
  lesson('network', 'ping', 'ping', 'ping', 'ping host',
    ['Kompyuter javob berayotganini tekşiradi.', 'Checks that a host answers.', 'Проверяет, отвечает ли узел.'],
    ['Aloqa bor-yöqligini birinçi tekşiriş.', 'The first connectivity check.', 'Первая проверка связи.'],
    ['target.local ga ping yuboring.', 'Ping target.local.', 'Выполните ping target.local.'],
    {}, shows(/^ping\s.*target\.local/i, /Reply from/)),
  lesson('network', 'netstat', 'netstat -ano', 'network statistics', 'netstat -ano',
    ['Oçiq portlar va ularni oçgan jarayon PID\'ini körsatadi.', 'Shows open ports and the owning PID.', 'Показывает открытые порты и PID владельца.'],
    ['Kutilmagan "orqa eşik" portni topiş.', 'Finding an unexpected back-door port.', 'Найти неожиданный порт-«чёрный ход».'],
    ['Portlarni PID bilan çiqaring.', 'List ports with PIDs.', 'Выведите порты с PID.'],
    {}, shows(/^netstat\s+-\w*o/i, /LISTENING/)),
];
