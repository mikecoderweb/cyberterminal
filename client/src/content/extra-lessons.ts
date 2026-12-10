// Arxivlar, yo'naltirish, jadval va Windows'ning qo'shimcha buyruqlari
import { locate } from '../terminal/core';
import type { Tree } from '../terminal/fs';
import type { Shell } from '../terminal/shell';
import type { Check, Group, Lesson, Text } from './recruit';

type Words = [uz: string, en: string, ru: string];
const words = ([uz, en, ru]: Words): Text => ({ uz, en, ru });

function lesson(group: Group, id: string, command: string, full: string, syntax: string, what: Words, when: Words, task: Words, setup: Tree, check: Check): Lesson {
  return { group, id, command, full, syntax, what: words(what), when: words(when), task: words(task), setup, check };
}

const node = (shell: Shell, path: string) => locate(shell, `${shell.home}/${path}`).node;
const text = (shell: Shell, path: string) => {
  const found = node(shell, path);
  return found?.type === 'file' ? found.content : undefined;
};
const typed = (shell: Shell, pattern: RegExp) => shell.history.some((line) => pattern.test(line));

/** Linux va macOS */
export const unixExtra: Lesson[] = [
  lesson('text', 'echo', 'echo', 'echo', 'echo text',
    ['Yozgan matningizni ekranga çiqaradi.', 'Prints the text you give it.', 'Выводит заданный текст на экран.'],
    ['Skriptda xabar çiqariş yoki özgaruvçi qiymatini körişda.', 'To print a message in a script or check a variable.', 'Чтобы вывести сообщение в скрипте или проверить переменную.'],
    ['Ekranga hello sözini çiqaring.', 'Print the word hello.', 'Выведите слово hello.'],
    {}, (_s, line, r) => r.ok && /^echo\s/.test(line) && !line.includes('>') && r.output.trim() === 'hello'),
  lesson('text', 'redirect', '> >>', 'redirect output', 'command > file | command >> file',
    ['> natijani faylga yozadi (eskisini öçirib), >> fayl oxiriga qöşadi.', '> writes output to a file (replacing it), >> appends to the end.', '> записывает вывод в файл (заменяя его), >> дописывает в конец.'],
    ['Buyruq natijasini saqlab qöyiş yoki logga qator qöşiş.', 'Saving command output or adding a line to a log.', 'Сохранить вывод команды или добавить строку в лог.'],
    ['list.txt fayliga avval milk, keyin >> bilan bread yozing.', 'Write milk into list.txt, then add bread with >>.', 'Запишите в list.txt слово milk, затем добавьте bread через >>.'],
    {}, (s) => text(s, 'list.txt') === 'milk\nbread\n'),
  lesson('text', 'tar', 'tar', 'tape archive', 'tar -czf archive.tar.gz folder | tar -xzf archive.tar.gz',
    ['Köp faylni bitta arxivga yiğadi: -c yaratiş, -x oçiş, -t içini köriş, -z siqiş, -f fayl nomi.', 'Packs many files into one archive: -c create, -x extract, -t list, -z compress, -f file name.', 'Собирает файлы в один архив: -c создать, -x распаковать, -t список, -z сжать, -f имя файла.'],
    ['Zaxira nusxa oliş va serverlar orasida papka köçiriş.', 'Backups and moving folders between servers.', 'Резервные копии и перенос папок между серверами.'],
    ['logs papkasini logs.tar.gz arxiviga yiğing.', 'Pack the logs folder into logs.tar.gz.', 'Упакуйте папку logs в logs.tar.gz.'],
    { logs: { 'app.log': 'start\n', 'error.log': 'none\n' } }, (s, line, r) => r.ok && /^tar\s/.test(line) && !!text(s, 'logs.tar.gz')?.includes('app.log')),
  lesson('text', 'zip', 'zip / unzip', 'zip archive', 'zip -r archive.zip folder | unzip archive.zip',
    ['zip papkani siqib bitta faylga soladi, unzip uni qayta oçadi.', 'zip compresses a folder into one file, unzip opens it again.', 'zip сжимает папку в один файл, unzip распаковывает его.'],
    ['Fayllarni Windows yoki macOS foydalanuvçisiga yuborişda.', 'Sending files to Windows or macOS users.', 'Чтобы отправить файлы пользователям Windows или macOS.'],
    ['photos papkasini photos.zip ga yiğing, keyin papkani öçirib (rm -r photos), unzip bilan qayta tiklang.', 'Zip the photos folder into photos.zip, delete it (rm -r photos), then restore it with unzip.', 'Упакуйте папку photos в photos.zip, удалите её (rm -r photos) и восстановите через unzip.'],
    { photos: { 'cat.jpg': 'meow\n' } }, (s, line, r) => r.ok && /^unzip\s/.test(line) && !!node(s, 'photos/cat.jpg') && typed(s, /^rm\s.*photos/)),
  lesson('text', 'xargs', 'xargs', 'build commands from input', 'command | xargs other',
    ['Oldingi buyruq çiqarganlarini keyingi buyruqqa argument qilib beradi.', 'Turns the output of one command into arguments of the next.', 'Превращает вывод одной команды в аргументы следующей.'],
    ['Topilgan hamma faylni birdaniga öçiriş yoki tekşiriş.', 'Deleting or checking every file that was found.', 'Удалить или проверить сразу все найденные файлы.'],
    ['Hamma .tmp fayllarni toping va xargs bilan öçiring.', 'Find all .tmp files and delete them with xargs.', 'Найдите все .tmp-файлы и удалите их через xargs.'],
    { 'a.tmp': 'x\n', 'b.tmp': 'y\n', 'keep.txt': 'z\n' }, (s, line, r) => r.ok && /\|\s*xargs\s+rm/.test(line) && !node(s, 'a.tmp') && !node(s, 'b.tmp') && !!node(s, 'keep.txt')),
];

/** Faqat Linux */
export const linuxExtra: Lesson[] = [
  lesson('system', 'alias', 'alias', 'alias', "alias name='command'",
    ['Uzun buyruqqa qisqa nom beradi.', 'Gives a long command a short name.', 'Даёт длинной команде короткое имя.'],
    ['Har kuni teriladigan buyruqlarni qisqartirişda.', 'To shorten commands you type every day.', 'Чтобы сократить команды, которые набираете каждый день.'],
    ["ll degan nom yarating: alias ll='ls -la', keyin ll ni işlating.", "Create ll with alias ll='ls -la', then run ll.", "Создайте ll: alias ll='ls -la', затем выполните ll."],
    { 'note.txt': 'x\n' }, (s, line, r) => r.ok && line.trim() === 'll' && !!s.aliases?.ll && r.output.includes('note.txt')),
  lesson('process', 'crontab', 'crontab', 'cron table', 'crontab -l | crontab file',
    ['Buyruqlarni jadval böyiça özi işga tuşiradi. «0 3 * * *» — har kuni soat 03:00.', 'Runs commands on a schedule. "0 3 * * *" means every day at 03:00.', 'Запускает команды по расписанию. «0 3 * * *» — каждый день в 03:00.'],
    ['Zaxira nusxani avtomatlaştiriş. Hujumçilar ham şu yerga yaşirinadi, tekşirib turing.', 'Automating backups. Attackers hide here too, so check it.', 'Автоматические бэкапы. Злоумышленники тоже прячутся здесь — проверяйте.'],
    ['jobs.txt dagi jadvalni örnating (crontab jobs.txt) va crontab -l bilan tekşiring.', 'Install the schedule from jobs.txt (crontab jobs.txt) and check it with crontab -l.', 'Установите расписание из jobs.txt (crontab jobs.txt) и проверьте через crontab -l.'],
    { 'jobs.txt': '0 3 * * * /home/agent/backup.sh\n' }, (_s, line, r) => r.ok && /^crontab\s+-l$/.test(line.trim()) && r.output.includes('backup.sh')),
];

/** Windows CMD */
export const windowsExtra: Lesson[] = [
  lesson('system', 'shutdown', 'shutdown', 'shut down', 'shutdown /s /t seconds | shutdown /a',
    ['Kompyuterni öçiradi. /t neça soniyadan keyin, /a bekor qiladi.', 'Shuts the computer down. /t sets the delay, /a cancels it.', 'Выключает компьютер. /t задаёт задержку, /a отменяет.'],
    ['Rejali öçiriş yoki kutilmagan öçirişni töxtatişda.', 'Planned shutdowns, or stopping an unexpected one.', 'Плановое выключение или отмена неожиданного.'],
    ['600 soniyadan keyin öçirişni belgilang, keyin bekor qiling.', 'Schedule a shutdown in 600 seconds, then cancel it.', 'Запланируйте выключение через 600 секунд, затем отмените.'],
    {}, (s, line, r) => r.ok && /^shutdown\s+\/a$/i.test(line.trim()) && !s.shutdownAt),
  lesson('system', 'xcopy', 'xcopy', 'extended copy', 'xcopy source target /e /i',
    ['Papkani içidagi hamma narsasi bilan nusxalaydi.', 'Copies a folder with everything inside it.', 'Копирует папку со всем содержимым.'],
    ['Loyihaning zaxira nusxasini olişda.', 'Backing up a project folder.', 'Резервная копия папки проекта.'],
    ['docs papkasini backup nomi bilan nusxalang.', 'Copy the docs folder to backup.', 'Скопируйте папку docs в backup.'],
    { docs: { 'a.txt': 'one\n', old: { 'b.txt': 'two\n' } } }, (s) => !!node(s, 'backup/a.txt') && !!node(s, 'backup/old/b.txt') && !!node(s, 'docs/a.txt')),
  lesson('text', 'fc', 'fc', 'file compare', 'fc file1 file2',
    ['Ikki faylni soliştirib, farqli qatorlarni körsatadi.', 'Compares two files and shows the lines that differ.', 'Сравнивает два файла и показывает отличающиеся строки.'],
    ['Sozlama faylini kim özgartirganini aniqlaşda.', 'Spotting what changed in a config file.', 'Узнать, что изменилось в файле настроек.'],
    ['original.txt va current.txt ni soliştiring.', 'Compare original.txt with current.txt.', 'Сравните original.txt и current.txt.'],
    { 'original.txt': 'port=80\n', 'current.txt': 'port=4444\n' }, (_s, line, r) => r.ok && /^fc\s/i.test(line) && r.output.includes('4444')),
  lesson('access', 'netuser', 'net user', 'user accounts', 'net user | net user name /add',
    ['Kompyuterdagi foydalanuvçilar röyxati; /add qöşadi, /delete öçiradi.', 'Lists the accounts; /add creates one, /delete removes it.', 'Список учётных записей; /add создаёт, /delete удаляет.'],
    ['Begona akkaunt paydo bölmaganini tekşirişda.', 'Checking no unknown account has appeared.', 'Проверить, не появилась ли чужая учётная запись.'],
    ['Foydalanuvçilar röyxatini çiqaring.', 'List the user accounts.', 'Выведите список пользователей.'],
    {}, (_s, line, r) => r.ok && /^net\s+user$/i.test(line.trim()) && r.output.includes('agent')),
  lesson('network', 'tracert', 'tracert', 'trace route', 'tracert host',
    ['Paket manzilga qaysi routerlar orqali borişini körsatadi.', 'Shows which routers a packet passes on the way.', 'Показывает, через какие маршрутизаторы идёт пакет.'],
    ['Aloqa qayerda uzilayotganini topişda.', 'Finding where a connection breaks.', 'Найти, где обрывается связь.'],
    ['target.local gaça bölgan yölni köring.', 'Trace the route to target.local.', 'Проследите маршрут до target.local.'],
    {}, (_s, line, r) => r.ok && /^tracert\s+target\.local/i.test(line) && r.output.includes('Trace complete')),
  lesson('network', 'nslookup', 'nslookup', 'name server lookup', 'nslookup name',
    ['Sayt nomining IP manzilini DNS dan söraydi.', 'Asks DNS for the IP address of a name.', 'Спрашивает у DNS IP-адрес по имени.'],
    ['Sayt oçilmasa yoki soxta manzilga olib borsa.', 'When a site does not open or leads to a fake address.', 'Если сайт не открывается или ведёт на поддельный адрес.'],
    ['target.local ning IP manzilini toping.', 'Find the IP address of target.local.', 'Узнайте IP-адрес target.local.'],
    {}, (_s, line, r) => r.ok && /^nslookup\s+target\.local/i.test(line) && r.output.includes('10.0.0.5')),
];
