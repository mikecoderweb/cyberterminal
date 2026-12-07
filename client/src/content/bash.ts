// Bash scripting yo'nalishi: skript yozish, o'zgaruvchilar, shartlar, tsikllar va funksiyalar
import { getNode } from '../terminal/fs';
import type { Tree } from '../terminal/fs';
import type { Shell } from '../terminal/shell';
import type { Challenge, Check, Lesson, Text } from './recruit';

const t = (uz: string, en: string, ru: string): Text => ({ uz, en, ru });

const lesson = (
  id: string, command: string, full: string, syntax: string, what: Text, when: Text, task: Text,
  setup: Tree, check: Check, extra: Pick<Lesson, 'group'> = {},
): Lesson => ({ id, command, full, syntax, what, when, task, setup, check, ...extra });

/** O'zgaruvchi: oddiy yoki eksport qilingan */
const variable = (shell: Shell, name: string) => shell.locals[name] ?? shell.env[name];
const text = (shell: Shell, path: string) => {
  const node = getNode(shell.root, `${shell.home}/${path}`);
  return node?.type === 'file' ? node.content : undefined;
};
const typed = (shell: Shell, pattern: RegExp) => shell.history.some((line) => pattern.test(line));

const FLAG = 'CT{b4sh_3xp0rt3d}';

export const bashLessons: Lesson[] = [
  lesson('run', 'bash', 'run a script', 'bash script.sh [args]',
    t('Skript — ichida buyruqlar yozilgan oddiy fayl. bash uni yuqoridan pastga qarab bajaradi.', 'A script is a plain file full of commands. bash runs it from top to bottom.', 'Скрипт — обычный файл с командами. bash выполняет его сверху вниз.'),
    t('Bir xil buyruqlarni har safar qayta yozmaslik uçun.', 'So you never retype the same commands.', 'Чтобы не набирать одни и те же команды заново.'),
    t('hello.sh skriptini işlating.', 'Run the script hello.sh.', 'Запустите скрипт hello.sh.'),
    { 'hello.sh': '#!/bin/bash\necho "Hello from a script!"\necho "Every line runs in order."\n' },
    (_s, line, r) => r.ok && /^bash\s+hello\.sh$/.test(line) && r.output.includes('Hello from a script')),

  lesson('executable', './script', 'make it executable', 'chmod +x script.sh ; ./script.sh',
    t('chmod +x faylga bajariş huquqini beradi. Shundan keyin skriptni bash siz, ./ bilan işlatsa böladi.', 'chmod +x gives a file permission to be executed. After that you can run the script with ./ and no bash.', 'chmod +x даёт файлу право на запуск. После этого скрипт запускается через ./ без bash.'),
    t('Skript oddiy buyruq kabi işlaşi uçun.', 'To make a script behave like any other command.', 'Чтобы скрипт работал как обычная команда.'),
    t('backup.sh ni bajariladigan qiling va ./ bilan işlating.', 'Make backup.sh executable and run it with ./', 'Сделайте backup.sh исполняемым и запустите через ./'),
    { 'backup.sh': '#!/bin/bash\necho "Backup started"\necho "Backup finished"\n' },
    (_s, line, r) => r.ok && /^\.\/backup\.sh$/.test(line) && r.output.includes('Backup finished')),

  lesson('write', 'echo >', 'write a script', "echo 'commands' > file.sh",
    t("echo '...' > fayl matnni faylga yozadi, >> esa oxiriga qöşadi. Birinçi qatorga #!/bin/bash yozilsa, bu bash skripti ekani körinadi.", "echo '...' > file writes text into a file; >> appends. A first line #!/bin/bash marks it as a bash script.", "echo '...' > файл записывает текст в файл, >> дописывает в конец. Первая строка #!/bin/bash показывает, что это скрипт bash."),
    t('Tez va kiçik skript kerak bölganda.', 'When you need a quick, small script.', 'Когда нужен быстрый маленький скрипт.'),
    t('hi.sh yarating: u «Hi!» çiqarsin. Keyin uni işlating.', 'Create hi.sh that prints "Hi!", then run it.', 'Создайте hi.sh, который печатает «Hi!», и запустите его.'),
    {},
    (s, line, r) => r.ok && /^bash\s+hi\.sh$/.test(line) && r.output.trim() === 'Hi!' && /echo/.test(text(s, 'hi.sh') ?? '')),

  lesson('args', '$1 $#', 'script arguments', 'bash script.sh arg1 arg2',
    t('Skript nomidan keyin yozilgan sözlar skript ichida $1, $2... bölib keladi; $# — ularning soni.', 'Words after the script name arrive inside as $1, $2...; $# is how many there are.', 'Слова после имени скрипта внутри доступны как $1, $2...; $# — их количество.'),
    t('Bitta skript har xil qiymatlar bilan işlaşi uçun.', 'So one script can work with different values.', 'Чтобы один скрипт работал с разными значениями.'),
    t('greet.sh ni Aziz argumenti bilan işlating.', 'Run greet.sh with the argument Aziz.', 'Запустите greet.sh с аргументом Aziz.'),
    { 'greet.sh': '#!/bin/bash\necho "Hello, $1!"\necho "You passed $# argument(s)."\n' },
    (_s, line, r) => r.ok && /^bash\s+greet\.sh\s+Aziz$/.test(line) && r.output.includes('Hello, Aziz!')),

  lesson('variable', 'NAME=value', 'variables', 'NAME=value ; echo $NAME',
    t('Özgaruvçi — nomlangan qiymat. Tenglik atrofida probel bölmasin: city=Tashkent. Qiymat $city bilan olinadi.', 'A variable is a named value. No spaces around the equals sign: city=Tashkent. Read it with $city.', 'Переменная — именованное значение. Вокруг = без пробелов: city=Tashkent. Читается как $city.'),
    t('Bir qiymatni skriptning köp joyida işlatiş uçun.', 'To reuse one value in many places of a script.', 'Чтобы использовать одно значение в разных местах скрипта.'),
    t('city özgaruvçisiga Tashkent ni yozing va echo bilan çiqaring.', 'Store Tashkent in the variable city and print it with echo.', 'Запишите Tashkent в переменную city и выведите через echo.'),
    {},
    (s, line, r) => r.ok && /echo/.test(line) && variable(s, 'city') === 'Tashkent' && r.output.trim() === 'Tashkent',
    { group: 'variables' }),

  lesson('export', 'export', 'share with scripts', 'export NAME',
    t('Oddiy özgaruvçini skriptlar körmaydi. export uni skriptlarga ham ochadi.', 'Scripts cannot see an ordinary variable. export makes it visible to them.', 'Скрипты не видят обычную переменную. export открывает её и для них.'),
    t('Skript sozlamani (masalan, kalitni) tashqaridan olişi kerak bölganda.', 'When a script must receive a setting (say, a key) from outside.', 'Когда скрипту нужно получить настройку (например, ключ) снаружи.'),
    t('GREETING=Salom yarating va show.sh ni işlating (ism bo\'ş çiqadi). Keyin GREETING ni export qilib, yana işlating.', 'Create GREETING=Salom and run show.sh (the name comes out empty). Then export GREETING and run it again.', 'Создайте GREETING=Salom и запустите show.sh (имя пустое). Затем сделайте export GREETING и запустите снова.'),
    { 'show.sh': '#!/bin/bash\necho "Hello, $GREETING!"\n' },
    (s, line, r) => r.ok && /^bash\s+show\.sh$/.test(line) && r.output.includes('Hello, Salom!') && s.env.GREETING === 'Salom',
    { group: 'variables' }),

  lesson('substitution', '$( )', 'command result as value', 'var=$(command)',
    t('$(buyruq) buyruqni işlatadi va natijasini şu joyga qöyadi.', '$(command) runs the command and puts its output right there.', '$(команда) выполняет команду и подставляет её вывод на это место.'),
    t('Buyruq natijasini özgaruvçida saqlaş yoki boşqa buyruqqa berişda.', "To keep a command's output in a variable or feed it to another command.", 'Чтобы сохранить вывод команды в переменную или передать другой команде.'),
    t('Papkadagi fayllar sonini count özgaruvçisiga yozing va çiqaring.', 'Store the number of files in this folder in count and print it.', 'Запишите число файлов в папке в count и выведите.'),
    { 'a.txt': '', 'b.txt': '', 'c.txt': '', 'd.txt': '' },
    (s, _line, r) => r.ok && variable(s, 'count') === '4' && r.output.trim() === '4' && typed(s, /\$\(/),
    { group: 'variables' }),

  lesson('arithmetic', '$(( ))', 'calculate', 'total=$((a * b))',
    t('$((...)) ichida butun sonlar bilan hisoblanadi: + - * / % va qavslar.', 'Inside $((...)) integers are calculated: + - * / % and parentheses.', 'Внутри $((...)) считаются целые числа: + - * / % и скобки.'),
    t('Hisoblagiç, jami summa va sanoq uçun.', 'For counters, totals and sums.', 'Для счётчиков, сумм и подсчётов.'),
    t('price=12 va qty=5 yarating, total özgaruvçisiga ularning köpaytmasini hisoblab, çiqaring.', 'Create price=12 and qty=5, calculate their product into total and print it.', 'Создайте price=12 и qty=5, посчитайте их произведение в total и выведите.'),
    {},
    (s, _line, r) => r.ok && variable(s, 'total') === '60' && r.output.trim() === '60' && typed(s, /\$\(\(/),
    { group: 'variables' }),

  lesson('read', 'read', 'ask for input', 'read -p "Name? " NAME',
    t('read terminalda bir qator kiritişni kutadi va uni özgaruvçiga yozadi. -p savol matnini körsatadi.', 'read waits for one line of input and stores it in a variable. -p shows a question first.', 'read ждёт одну строку ввода и записывает её в переменную. -p выводит вопрос.'),
    t("Skript foydalanuvçidan ism, parol yoki tasdiq so'rashi kerak bölganda.", 'When a script must ask the user for a name, a choice or a confirmation.', 'Когда скрипту нужно спросить у пользователя имя, выбор или подтверждение.'),
    t('read name deb yozing, ismingizni kiriting va echo bilan «Hello, <ism>!» çiqaring.', 'Type read name, enter your name, then print "Hello, <name>!" with echo.', 'Введите read name, затем своё имя и выведите «Hello, <имя>!» через echo.'),
    {},
    (s, line, r) => r.ok && /^echo\b/.test(line) && !!variable(s, 'name') && r.output.trim() === `Hello, ${variable(s, 'name')}!` && typed(s, /^read\b/),
    { group: 'variables' }),

  lesson('default', '${x:-y}', 'default values', 'echo ${NAME:-guest}',
    t("${NAME:-qiymat} — NAME bo'ş yoki yöq bölsa «qiymat» olinadi. ${#NAME} esa matn uzunligini beradi.", '${NAME:-value} uses value when NAME is empty or unset. ${#NAME} gives the length of the text.', '${NAME:-значение} берёт значение, если NAME пуста или не задана. ${#NAME} даёт длину текста.'),
    t("Foydalanuvçi qiymat bermasa, skript ma'qul standart qiymat bilan işlaşi uçun.", 'So a script falls back to a sensible default when nothing is provided.', 'Чтобы скрипт использовал разумное значение по умолчанию, если ничего не передали.'),
    t('user özgaruvçisi yöq. «Hello, guest!» çiqaring (${user:-guest} bilan). Keyin user=Aziz qilib, qayta çiqaring.', 'The variable user is not set. Print "Hello, guest!" using ${user:-guest}, then set user=Aziz and print again.', 'Переменная user не задана. Выведите «Hello, guest!» через ${user:-guest}, затем задайте user=Aziz и выведите снова.'),
    {},
    (s, line, r) => r.ok && /\$\{user:-/.test(line) && r.output.trim() === 'Hello, Aziz!' && typed(s, /Hello, \$\{user:-guest\}/) && variable(s, 'user') === 'Aziz',
    { group: 'variables' }),

  lesson('test', '[ ]', 'check a condition', '[ -f file ] && echo yes',
    t('[ ] shartni tekşiradi: -f — fayl bormi, -d — papka bormi, -z — matn böşmi. Şart rost bölsa, && dan keyingi buyruq işlaydi. Qavs ichidagi probellar şart!', '[ ] tests a condition: -f is it a file, -d is it a folder, -z is the text empty. If true, the command after && runs. The spaces inside the brackets are required!', '[ ] проверяет условие: -f — это файл, -d — папка, -z — пуст ли текст. Если истинно, выполняется команда после &&. Пробелы внутри скобок обязательны!'),
    t('Skript harakat qilişdan oldin vaziyatni tekşirişi uçun.', 'So a script checks the situation before it acts.', 'Чтобы скрипт проверял обстановку, прежде чем действовать.'),
    t('[ -f ] bilan notes.txt borligini tekşiring va bor bölsa «exists» çiqaring.', 'Use [ -f ] to check that notes.txt exists and print "exists" if it does.', 'Проверьте через [ -f ], что notes.txt существует, и выведите «exists».'),
    { 'notes.txt': 'remember the milk\n' },
    (_s, line, r) => r.ok && /^(\[|test)\s/.test(line) && r.output.trim() === 'exists',
    { group: 'logic' }),

  lesson('if', 'if', 'branches', 'if [ cond ]; then A; else B; fi',
    t('if şart rost bölsa then qismini, aks holda else qismini bajaradi. fi — tugaş belgisi.', 'if runs the then part when the condition is true, otherwise the else part. fi closes it.', 'if выполняет часть then, если условие истинно, иначе — часть else. fi закрывает конструкцию.'),
    t('Skript vaziyatga qarab har xil yöl tutişi uçun.', 'So a script can take different paths.', 'Чтобы скрипт выбирал путь по обстановке.'),
    t('if bilan report.txt ni tekşiring: bor bölsa «ready», yöq bölsa «missing» çiqaring. Bir qatorda yozing (; bilan).', 'With if, test report.txt: print "ready" if it exists, otherwise "missing". Write it on one line (with ;).', 'Через if проверьте report.txt: если есть — «ready», иначе — «missing». Одной строкой (через ;).'),
    { 'report.txt': 'all good\n' },
    (_s, line, r) => r.ok && /^if\b/.test(line) && r.output.trim() === 'ready',
    { group: 'logic' }),

  lesson('compare', '-eq -gt', 'compare values', '[ $a -gt 5 ] ; [ "$a" = "yes" ]',
    t('Sonlar -eq, -ne, -lt, -le, -gt, -ge bilan, matnlar = va != bilan soliştiriladi.', 'Numbers compare with -eq -ne -lt -le -gt -ge; text compares with = and !=.', 'Числа сравниваются через -eq -ne -lt -le -gt -ge, строки — через = и !=.'),
    t('Qiymat çegaradan oşgan-oşmaganini tekşiriş uçun.', 'To check whether a value passed a limit.', 'Чтобы проверить, превысило ли значение порог.'),
    t('age=20 yarating. Agar age 18 dan kam bölmasa «adult», aks holda «minor» çiqaring.', 'Set age=20. Print "adult" if age is at least 18, otherwise "minor".', 'Задайте age=20. Если age не меньше 18 — «adult», иначе — «minor».'),
    {},
    (s, line, r) => r.ok && /-g[et]\b/.test(line) && variable(s, 'age') === '20' && r.output.trim() === 'adult',
    { group: 'logic' }),

  lesson('both', '[[ && ]]', 'combine conditions', '[[ -f a && -f b ]] ; cmd1 && cmd2 || cmd3',
    t('[[ ]] ichida && («va») va || («yoki») bilan bir nechta şartni birlaştirsa böladi. Buyruqlar orasida ham: a && b — a muvaffaqiyatli bölsa b; a || b — a xato bölsa b.', 'Inside [[ ]] you can join conditions with && (and) and || (or). Between commands too: a && b runs b if a worked; a || b runs b if a failed.', 'Внутри [[ ]] условия соединяют через && («и») и || («или»). Между командами тоже: a && b выполняет b, если a удалась; a || b — если a не удалась.'),
    t('Bir nechta fayl yoki shartni bir qadamda tekşiriş uçun.', 'To check several files or conditions in one step.', 'Чтобы проверить сразу несколько файлов или условий.'),
    t('notes.txt va todo.txt ikkalasi bölsa «both», aks holda «missing» çiqaring ([[ ]] bilan, bir qatorda).', 'Print "both" if notes.txt and todo.txt both exist, otherwise "missing" (use [[ ]], on one line).', 'Выведите «both», если есть и notes.txt, и todo.txt, иначе «missing» (через [[ ]], одной строкой).'),
    { 'notes.txt': '', 'todo.txt': '' },
    (_s, line, r) => r.ok && /\[\[/.test(line) && /&&/.test(line) && r.output.trim() === 'both',
    { group: 'logic' }),

  lesson('case', 'case', 'pick by pattern', 'case $x in a) cmd;; *) cmd;; esac',
    t('case qiymatni naqşlar bilan soliştirib, mos keluvçi qismni bajaradi. Har qism ;; bilan tugaydi, * — «boşqa hammasi».', 'case compares a value with patterns and runs the matching part. Each part ends with ;; and * means "anything else".', 'case сравнивает значение с шаблонами и выполняет подходящую часть. Каждая часть заканчивается на ;;, а * — «всё остальное».'),
    t("Köp variantli tanlovda if/elif zanjiri o'rniga.", 'Instead of a long if/elif chain for many options.', 'Вместо длинной цепочки if/elif при многих вариантах.'),
    t('cmd=stop özgaruvçisi uçun case yozing: start bölsa «starting», stop bölsa «stopping», boşqasi «unknown» çiqarsin. Bir qatorda yozing.', 'With cmd=stop, write a case that prints "starting" for start, "stopping" for stop and "unknown" otherwise. One line.', 'Для cmd=stop напишите case: start — «starting», stop — «stopping», иначе — «unknown». Одной строкой.'),
    {},
    (s, line, r) => r.ok && /\bcase\b/.test(line) && /\besac\b/.test(line) && variable(s, 'cmd') === 'stop' && r.output.trim() === 'stopping',
    { group: 'logic' }),

  lesson('for', 'for', 'repeat for each', 'for x in list; do ...; done',
    t('for röyxatdagi har bir element uçun do ... done oralığidagi buyruqlarni bir marta bajaradi. *.txt — hamma .txt fayllar.', 'for runs the commands between do and done once for every item in the list. *.txt means every .txt file.', 'for выполняет команды между do и done по разу для каждого элемента списка. *.txt — все файлы .txt.'),
    t('Bir işni köp faylga yoki qiymatga takrorlaş uçun.', 'To repeat one job over many files or values.', 'Чтобы повторить одно действие для многих файлов или значений.'),
    t('for bilan hamma .txt fayllarni «file: nom» körinişida çiqaring.', 'With for, print every .txt file as "file: name".', 'Через for выведите все файлы .txt в виде «file: имя».'),
    { 'notes.txt': '', 'todo.txt': '', 'ideas.txt': '', 'old.log': '' },
    (_s, line, r) => r.ok && /^for\b/.test(line) && ['notes', 'todo', 'ideas'].every((n) => r.output.includes(`file: ${n}.txt`)) && !r.output.includes('old.log'),
    { group: 'loops' }),

  lesson('seq', 'seq', 'number sequences', 'for i in $(seq 1 5); do ...; done',
    t('seq 1 5 — 1 dan 5 gaça sonlarni çiqaradi. Uni for bilan birlaştirsangiz, sanoq tsikli çiqadi.', 'seq 1 5 prints the numbers 1 to 5. Combined with for it gives a counting loop.', 'seq 1 5 выводит числа от 1 до 5. Вместе с for получается цикл со счётом.'),
    t('Aniq sonda takrorlaş yoki sonlarni qöşişda.', 'To repeat an exact number of times or to add numbers up.', 'Чтобы повторить точное число раз или сложить числа.'),
    t('sum=0 dan boşlab, 1 dan 5 gaça sonlar yiğindisini hisoblang va sum ni çiqaring.', 'Starting from sum=0, add up the numbers 1 to 5 and print sum.', 'Начиная с sum=0, сложите числа от 1 до 5 и выведите sum.'),
    {},
    (_s, line, r) => r.ok && /\bfor\b/.test(line) && /seq/.test(line) && r.output.trim() === '15',
    { group: 'loops' }),

  lesson('while', 'while', 'repeat while true', 'while [ cond ]; do ...; done',
    t('while şart rost bölgan vaqtda takrorlaydi. Tsikl ichida şartni özgartirmasangiz, u hech qaçon tugamaydi!', 'while repeats as long as the condition is true. If nothing in the loop changes the condition, it never ends!', 'while повторяет, пока условие истинно. Если внутри цикла ничего не меняет условие, он не закончится никогда!'),
    t('Necha marta takrorlaşi oldindan malum bölmaganda.', "When you don't know in advance how many repeats you need.", 'Когда заранее неизвестно, сколько нужно повторов.'),
    t('n=3 dan boşlab 3, 2, 1 deb sanab çiqing: while va n=$((n-1)) dan foydalaning.', 'Count down 3, 2, 1 starting from n=3 using while and n=$((n-1)).', 'Отсчитайте 3, 2, 1, начиная с n=3: используйте while и n=$((n-1)).'),
    {},
    (_s, line, r) => r.ok && /\bwhile\b/.test(line) && r.output.trim().split(/\s+/).join(' ') === '3 2 1',
    { group: 'loops' }),

  lesson('function', 'function', 'name your code', 'name() { commands; }',
    t('Funksiya — nomlangan buyruqlar guruhi. Bir marta yoziladi, keyin nomi bilan çaqiriladi; argumentlari $1, $2 bölib keladi.', 'A function is a named group of commands. Write it once, then call it by name; its arguments arrive as $1, $2.', 'Функция — именованная группа команд. Пишется один раз, затем вызывается по имени; аргументы приходят как $1, $2.'),
    t('Skriptda bir xil kod takrorlana boşlaganda.', 'When a script starts repeating the same code.', 'Когда в скрипте начинается повтор одного и того же кода.'),
    t('hello funksiyasini yozing: u «Hello, $1!» çiqarsin. Uni Aziz bilan çaqiring.', 'Write a function hello that prints "Hello, $1!" and call it with Aziz.', 'Напишите функцию hello, печатающую «Hello, $1!», и вызовите её с Aziz.'),
    {},
    (s, _line, r) => r.ok && r.output.trim() === 'Hello, Aziz!' && typed(s, /hello\s*\(\)|function\s+hello/),
    { group: 'loops' }),

  lesson('exitcode', '$?', 'exit code', 'command ; echo $?',
    t('Har bir buyruq tugaganda kod qaytaradi: 0 — muvaffaqiyat, boşqa son — xato. $? oxirgi kodni körsatadi.', 'Every command ends with a code: 0 means success, anything else an error. $? shows the last one.', 'Каждая команда завершается кодом: 0 — успех, иное — ошибка. $? показывает последний.'),
    t('Skript oldingi qadam muvaffaqiyatli bölganini bilişi uçun.', 'So a script knows whether the previous step worked.', 'Чтобы скрипт знал, удался ли предыдущий шаг.'),
    t('notes.txt dan «zzz» ni qidiring (topilmaydi) va çiqiş kodini çiqaring. Bir qatorda yozing.', 'Search notes.txt for "zzz" (it is not there) and print the exit code. Write it on one line.', 'Найдите «zzz» в notes.txt (его там нет) и выведите код возврата. Одной строкой.'),
    { 'notes.txt': 'hello world\n' },
    (_s, line, r) => r.ok && /grep/.test(line) && /echo\s+\$\?/.test(line) && r.output.trim() === '1',
    { group: 'loops' }),
];

const challenge = (
  id: string, difficulty: 1 | 2 | 3, points: number, title: Text, story: Text, task: Text, setup: Tree, hints: Text[], check: Check,
): Challenge => ({ id, difficulty, points, title, story, task, setup, hints, check });

export const bashChallenges: Challenge[] = [
  challenge('greeter', 1, 100,
    t('Salomlaşuvçi skript', 'Greeter script', 'Скрипт-приветствие'),
    t('Jamoa uçun kiçik skript kerak: u ism qabul qilib, salomlaşsin.', 'The team needs a tiny script that takes a name and greets it.', 'Команде нужен маленький скрипт, который принимает имя и здоровается.'),
    t('greet.sh yozing: u «Hello, <ism>!» çiqarsin (ism — birinçi argument). Uni bajariladigan qilib, ./greet.sh Aziz deb işlating.', 'Write greet.sh that prints "Hello, <name>!" (the name is the first argument). Make it executable and run ./greet.sh Aziz.', 'Напишите greet.sh, печатающий «Hello, <имя>!» (имя — первый аргумент). Сделайте его исполняемым и запустите ./greet.sh Aziz.'),
    {},
    [
      t("Skriptni echo bilan yozing: echo 'echo Hello, $1!' > greet.sh", "Write the script with echo: echo 'echo Hello, $1!' > greet.sh", "Запишите скрипт через echo: echo 'echo Hello, $1!' > greet.sh"),
      t('Keyin chmod +x greet.sh, so\'ng ./greet.sh Aziz.', 'Then chmod +x greet.sh, then ./greet.sh Aziz.', 'Затем chmod +x greet.sh, потом ./greet.sh Aziz.'),
    ],
    (_s, line, r) => {
      const name = line.trim().split(/\s+/)[1];
      return r.ok && /^\.\/greet\.sh\s+\S+$/.test(line) && r.output.trim() === `Hello, ${name}!`;
    }),

  challenge('vault', 2, 200,
    t('Seyf kaliti', 'The vault', 'Сейф'),
    t('vault.sh flagni faqat PASSCODE özgaruvçisi to\'ğri bölsa beradi. Kod pass.txt da turibdi.', 'vault.sh only reveals the flag when the variable PASSCODE is right. The code sits in pass.txt.', 'vault.sh выдаёт флаг, только если переменная PASSCODE верна. Код лежит в pass.txt.'),
    t('Kodni pass.txt dan oling, PASSCODE sifatida export qiling, vault.sh ni işlating va flagni submit CT{...} bilan yuboring.', 'Read the code from pass.txt, export it as PASSCODE, run vault.sh and send the flag with submit CT{...}.', 'Возьмите код из pass.txt, экспортируйте его как PASSCODE, запустите vault.sh и отправьте флаг через submit CT{...}.'),
    {
      'pass.txt': 'open-sesame\n',
      'vault.sh': `#!/bin/bash\nif [ "$PASSCODE" = "open-sesame" ]; then\n  echo "${FLAG}"\nelse\n  echo "Access denied"\nfi\n`,
    },
    [
      t('cat pass.txt kodni körsatadi. Uni $(cat pass.txt) bilan özgaruvçiga yozsa böladi.', 'cat pass.txt shows the code. $(cat pass.txt) puts it into a variable.', 'cat pass.txt покажет код. $(cat pass.txt) положит его в переменную.'),
      t('export PASSCODE=$(cat pass.txt), keyin bash vault.sh.', 'export PASSCODE=$(cat pass.txt), then bash vault.sh.', 'export PASSCODE=$(cat pass.txt), затем bash vault.sh.'),
    ],
    (_s, line) => line === `submit ${FLAG}`),

  challenge('guard', 2, 250,
    t('Qorovul', 'The guard', 'Страж'),
    t('Zaxira skripti fayl bormi-yöqligini tekşirmay, xato bermoqda. Unga qorovul kerak.', 'The backup script crashes because it never checks whether a file exists. It needs a guard.', 'Скрипт резервного копирования падает, потому что не проверяет, есть ли файл. Ему нужен страж.'),
    t('check.sh yozing: birinçi argument fayl bölsa «found», bölmasa «missing» çiqarsin. Uni notes.txt va nope.txt bilan işlating (bash check.sh ...).', 'Write check.sh: it prints "found" if its first argument is a file, otherwise "missing". Run it on notes.txt and on nope.txt (bash check.sh ...).', 'Напишите check.sh: если первый аргумент — файл, печатает «found», иначе «missing». Запустите на notes.txt и на nope.txt (bash check.sh ...).'),
    { 'notes.txt': 'data\n' },
    [
      t('Skript ichida [ -f $1 ] va if kerak.', 'Inside the script you need [ -f $1 ] and if.', 'Внутри скрипта нужны [ -f $1 ] и if.'),
      t("echo 'if [ -f $1 ]; then echo found; else echo missing; fi' > check.sh", "echo 'if [ -f $1 ]; then echo found; else echo missing; fi' > check.sh", "echo 'if [ -f $1 ]; then echo found; else echo missing; fi' > check.sh"),
    ],
    (s, line, r) =>
      r.ok && /^bash\s+check\.sh\s+nope\.txt$/.test(line) && r.output.trim() === 'missing' && typed(s, /^bash\s+check\.sh\s+notes\.txt$/) && /\[|test/.test(text(s, 'check.sh') ?? '')),

  challenge('logreport', 3, 300,
    t('Log hisoboti', 'Log report', 'Отчёт по логам'),
    t('Serverda uç ta log fayl bor. Ularning har birida nechta xato borligini bilmoqçimiz.', 'Three log files sit on the server. We want to know how many errors each one holds.', 'На сервере три лога. Хотим знать, сколько ошибок в каждом.'),
    t('logs papkasidagi har bir .log uçun «logs/nom.log: soni» qatorini report.txt ga yozing (soni — ERROR bor qatorlar). for va grep -c dan foydalaning.', 'For every .log in logs, write a line "logs/name.log: count" into report.txt (count = lines containing ERROR). Use for and grep -c.', 'Для каждого .log в папке logs запишите в report.txt строку «logs/имя.log: число» (число — строк с ERROR). Используйте for и grep -c.'),
    {
      logs: {
        'app.log': 'INFO start\nERROR disk\nERROR net\nERROR cpu\n',
        'db.log': 'INFO ok\nERROR timeout\n',
        'web.log': 'INFO ok\nINFO ok\n',
      },
    },
    [
      t('for f in logs/*.log; do ...; done', 'for f in logs/*.log; do ...; done', 'for f in logs/*.log; do ...; done'),
      t('Tsikl ichida: echo "$f: $(grep -c ERROR $f)". Natijani done > report.txt bilan faylga yönaltiring.', 'Inside the loop: echo "$f: $(grep -c ERROR $f)". Redirect the whole result with done > report.txt.', 'Внутри цикла: echo "$f: $(grep -c ERROR $f)". Весь результат перенаправьте через done > report.txt.'),
    ],
    (s) => {
      const report = text(s, 'report.txt');
      const expected: Record<string, number> = { app: 3, db: 1, web: 0 };
      const rows = (report ?? '').trim().split('\n');
      return !!report && rows.length === 3 && Object.entries(expected).every(([name, count]) => rows.some((row) => new RegExp(`${name}\\.log\\D+${count}$`).test(row.trim())));
    }),
];

export const bashPlayground: Tree = {
  'readme.txt': 'Bash scripting practice. Type help.\n',
  'hello.sh': '#!/bin/bash\necho "Hello from a script!"\n',
  'notes.txt': 'remember the milk\n',
  logs: { 'app.log': 'INFO start\nERROR disk\n' },
};
