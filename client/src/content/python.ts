// Python for Security yönalişi: xavfsizlik uchun Python asoslari (kichik o'quv interpretatorida, hammasi simulyatsiya)
import type { Tree } from '../terminal/fs';
import { sha256 } from '../terminal/sec';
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
const py = (line: string) => /^python3?\s/.test(line.trim());

const AUTH = [
  'Dec 05 10:01 sshd: Accepted password for agent from 10.0.0.2',
  'Dec 05 10:07 sshd: Failed password for root from 198.51.100.77',
  'Dec 05 10:08 sshd: Failed password for root from 198.51.100.77',
  'Dec 05 10:09 sshd: Failed password for admin from 198.51.100.77',
  'Dec 05 10:12 sshd: Failed password for guest from 203.0.113.4',
  'Dec 05 10:15 sshd: Accepted password for agent from 10.0.0.2',
  '',
].join('\n');
const FAILED = AUTH.split('\n').filter((l) => l.includes('Failed')).length;
const WORDS = 'sunshine\nletmein\ndragon\nqwerty\nfootball\n';
const TARGET = sha256('dragon');

const SCAN = `# Oddiy port tekshiruvchi: ochiq portlar royxati bilan ishlaydi
ports = {22: "ssh", 80: "http", 3306: "mysql", 8080: "proxy"}
open_ports = [22, 80, 3306]
for port in ports:
    if port in open_ports:
        print(port, ports[port], "OPEN")
`;

const lab = (extra: Tree = {}): Tree => ({
  'hello.py': 'print("Hello, hacker!")\n',
  'scan.py': SCAN,
  'auth.log': AUTH,
  'words.txt': WORDS,
  ...extra,
});

export const pythonLessons: Lesson[] = [
  lesson('hello', 'python3', 'run a script', 'python3 hello.py',
    t('Python — xavfsizlikchilarning eng sevimli tili: oddiy yoziladi, kutubxonalari juda ko\'p. python3 fayl.py skriptni ishga tushiradi. print() ekranga chiqaradi. (Bu yerda kichik o\'quv Python interpretatori ishlaydi — haqiqiy Python ning faqat kerakli qismi.)', 'Python is the favourite language of security people: easy to write with plenty of libraries. python3 file.py runs a script and print() writes to the screen. (A small learning interpreter runs here: only the part of real Python you need.)', 'Python — любимый язык специалистов по безопасности: пишется просто, библиотек много. python3 файл.py запускает скрипт, print() выводит на экран. (Здесь работает небольшой учебный интерпретатор — только нужная часть настоящего Python.)'),
    t('Hujum yoki tahlilni avtomatlashtirish uchun kichik skript yozasiz.', 'You write a small script to automate an attack simulation or an analysis.', 'Вы пишете небольшой скрипт, чтобы автоматизировать атаку-симуляцию или анализ.'),
    t('hello.py skriptini ishga tushiring.', 'Run the hello.py script.', 'Запустите скрипт hello.py.'),
    lab(), (_s, line, r) => r.ok && /^python3?\s+hello\.py/.test(line) && out(r) === 'Hello, hacker!'),
  lesson('vars', 'python3 -c', 'variables', 'python3 -c "x = 5; print(x * 2)"',
    t('-c belgisi bilan bitta qatorli kodni darhol ishga tushirasiz. O\'zgaruvchi — qiymatga berilgan nom: x = 5. Nuqtali vergul (;) bir qatorga bir necha buyruq yozadi.', 'With -c you run a one-line piece of code at once. A variable is a name for a value: x = 5. A semicolon (;) puts several statements on one line.', 'С -c вы сразу выполняете однострочный код. Переменная — имя для значения: x = 5. Точка с запятой (;) позволяет написать несколько операторов в одной строке.'),
    t('Tezkor hisob-kitob va sinov uchun terminaldagi «Python kalkulyator».', 'A quick "Python calculator" in the terminal for calculations and tests.', '«Калькулятор на Python» в терминале для быстрых расчётов и проверок.'),
    t('x = 5 deb, x * 2 ni chiqaring.', 'Set x = 5 and print x * 2.', 'Задайте x = 5 и выведите x * 2.'),
    lab(), (_s, line, r) => r.ok && py(line) && /-c/.test(line) && /x\s*=\s*5/.test(line) && out(r) === '10'),
  lesson('strings', 'python3 -c', 'text methods', 'python3 -c "print(\'Hello\'.upper())"',
    t('Matn (string) ustida ko\'p ish qilinadi: upper() katta harf, lower() kichik, split() bo\'laklarga ajratadi, replace() almashtiradi. Log qatorlarini tahlil qilish aynan shu usullarga tayanadi.', 'Strings get a lot of work: upper() makes capitals, lower() small letters, split() cuts into parts and replace() swaps text. Log analysis leans on exactly these methods.', 'Со строками делают много: upper() — заглавные, lower() — строчные, split() — режет на части, replace() — заменяет. Анализ логов опирается именно на эти методы.'),
    t('Log, parol va URL kabi matnlarni ajratib olish uchun.', 'For pulling apart logs, passwords and URLs.', 'Чтобы разбирать логи, пароли и URL.'),
    t('"hello hacker" matnini katta harflarga aylantirib chiqaring.', 'Print "hello hacker" in capital letters.', 'Выведите «hello hacker» заглавными буквами.'),
    lab(), (_s, line, r) => r.ok && py(line) && /upper\(\)/.test(line) && out(r) === 'HELLO HACKER'),
  lesson('listcomp', 'python3 -c', 'lists and loops', 'python3 -c "print([i * i for i in range(5)])"',
    t('Ro\'yxat (list) — qiymatlar to\'plami. «for» sikli har bir elementni aylanib chiqadi, range(5) — 0 dan 4 gacha sonlar. Qavs ichida yozilgan qisqa sikl (list comprehension) yangi ro\'yxat yasaydi: [i * i for i in range(5)].', 'A list is a collection of values. A for loop walks every item, and range(5) gives 0 to 4. A short loop inside brackets (list comprehension) builds a new list: [i * i for i in range(5)].', 'Список (list) — набор значений. Цикл for проходит по каждому элементу, range(5) даёт числа от 0 до 4. Короткий цикл в скобках (list comprehension) строит новый список: [i * i for i in range(5)].'),
    t('Minglab qatorni bir zumda filtrlash va o\'zgartirish uchun.', 'To filter and transform thousands of lines instantly.', 'Чтобы мгновенно фильтровать и преобразовывать тысячи строк.'),
    t('0 dan 4 gacha sonlarning kvadratlari ro\'yxatini chiqaring.', 'Print the list of squares of the numbers 0 to 4.', 'Выведите список квадратов чисел от 0 до 4.'),
    lab(), (_s, line, r) => r.ok && py(line) && out(r) === '[0, 1, 4, 9, 16]', { group: 'loops' }),
  lesson('readlog', 'python3 -c', 'read a file', 'python3 -c "print(open(\'auth.log\').read().splitlines()[0])"',
    t('open("fayl").read() faylni matn sifatida o\'qiydi, splitlines() uni qatorlar ro\'yxatiga aylantiradi. [0] — birinchi qator. Python da hisoblash 0 dan boshlanadi.', 'open("file").read() reads a file as text and splitlines() turns it into a list of lines. [0] is the first line. Python counts from 0.', 'open("файл").read() читает файл как текст, splitlines() превращает его в список строк. [0] — первая строка. Python считает с 0.'),
    t('Log faylni qo\'lda emas, skript bilan tahlil qilishning birinchi qadami.', 'The first step of analysing a log with a script instead of by hand.', 'Первый шаг анализа лога скриптом, а не вручную.'),
    t('auth.log ning birinchi qatorini chiqaring.', 'Print the first line of auth.log.', 'Выведите первую строку auth.log.'),
    lab(), (_s, line, r) => r.ok && py(line) && /auth\.log/.test(line) && out(r) === AUTH.split('\n')[0], { group: 'loops' }),
  lesson('scan', 'python3', 'read a dictionary script', 'python3 scan.py',
    t('Lug\'at (dict) — «kalit: qiymat» juftliklari: {22: "ssh"}. scan.py ro\'yxatdagi portlar ochiq yoki yo\'qligini tekshiradi. Avval cat scan.py bilan o\'qing, keyin ishga tushiring: kod nima qilishini tushunish — Python o\'rganishning yarmi.', 'A dictionary (dict) holds "key: value" pairs: {22: "ssh"}. scan.py checks which listed ports are open. Read it with cat scan.py first, then run it: understanding what code does is half of learning Python.', 'Словарь (dict) хранит пары «ключ: значение»: {22: "ssh"}. scan.py проверяет, какие порты из списка открыты. Сначала прочитайте его через cat scan.py, затем запустите: понять, что делает код, — половина изучения Python.'),
    t('Port skanerlar va boshqa xavfsizlik vositalari ichida aynan shunday sikllar bor.', 'Port scanners and other security tools are full of exactly such loops.', 'Именно такие циклы внутри сканеров портов и других инструментов безопасности.'),
    t('scan.py ni ishga tushiring.', 'Run scan.py.', 'Запустите scan.py.'),
    lab(), (_s, line, r) => r.ok && /^python3?\s+scan\.py/.test(line) && out(r).includes('3306 mysql OPEN') && !out(r).includes('8080'), { group: 'advanced' }),
  lesson('hash', 'python3 -c', 'hashlib', 'python3 -c "import hashlib; print(hashlib.sha256(b\'hello\').hexdigest())"',
    t('import bilan tayyor kutubxonani chaqirasiz. hashlib — xeshlar (sha256, md5) kutubxonasi. b\'matn\' — bayt ko\'rinishidagi matn; hexdigest() natijani 16 lik ko\'rinishda beradi.', 'import loads a ready-made library. hashlib is the hash library (sha256, md5). b\'text\' is text as bytes and hexdigest() gives the result in hexadecimal.', 'import подключает готовую библиотеку. hashlib — библиотека хешей (sha256, md5). b\'текст\' — текст в виде байтов, hexdigest() выдаёт результат в шестнадцатеричном виде.'),
    t('Fayl yaxlitligini tekşiriş va parol xeshlari bilan ishlaşda.', 'For checking file integrity and working with password hashes.', 'Для проверки целостности файлов и работы с хешами паролей.'),
    t('«hello» ning SHA-256 xeshini hisoblang.', 'Compute the SHA-256 hash of "hello".', 'Посчитайте SHA-256 хеш «hello».'),
    lab(), (_s, line, r) => r.ok && py(line) && /hashlib/.test(line) && out(r) === sha256('hello'), { group: 'advanced' }),
];

const FLAG = { crack: 'CT{dragon}' };

export const pythonChallenges: Challenge[] = [
  challenge('pwlen', 1, 150,
    t('Parol uzunligi', 'Password length', 'Длина пароля'),
    t('Parol siyosati: kamida 12 belgi. Python bilan «Tr0ub4dor&3» parolining uzunligini tekshiring.', 'Password policy: at least 12 characters. Use Python to check the length of "Tr0ub4dor&3".', 'Политика паролей: минимум 12 символов. Проверьте длину пароля «Tr0ub4dor&3» через Python.'),
    t('len() bilan parol uzunligini chiqaring.', 'Print the password length with len().', 'Выведите длину пароля через len().'),
    lab(),
    [t('python3 -c "print(len(\'Tr0ub4dor&3\'))"', 'python3 -c "print(len(\'Tr0ub4dor&3\'))"', 'python3 -c "print(len(\'Tr0ub4dor&3\'))"')],
    (_s, line, r) => r.ok && py(line) && /len\(/.test(line) && /Tr0ub4dor&3/.test(line) && out(r) === '11'),
  challenge('failed', 2, 250,
    t('Xato kirishlarni sanash', 'Count failed logins', 'Подсчёт неудачных входов'),
    t('SOC so\'radi: auth.log da nechta muvaffaqiyatsiz kirish bor? Qo\'lda sanamang — skript yozing.', 'The SOC asks: how many failed logins are in auth.log? Do not count by hand; script it.', 'SOC спрашивает: сколько неудачных входов в auth.log? Не считайте вручную — напишите скрипт.'),
    t('Python bilan «Failed» so\'zi bor qatorlar sonini chiqaring.', 'Use Python to print how many lines contain "Failed".', 'Выведите через Python число строк со словом «Failed».'),
    lab(),
    [t('open(...).read().splitlines() va [l for l in ... if "Failed" in l] ning len() i.', 'open(...).read().splitlines() and len() of [l for l in ... if "Failed" in l].', 'open(...).read().splitlines() и len() от [l for l in ... if "Failed" in l].')],
    (_s, line, r) => r.ok && py(line) && /auth\.log/.test(line) && /len\(/.test(line) && out(r) === String(FAILED)),
  challenge('crackpy', 3, 400,
    t('Python bilan parol topish', 'Crack with Python', 'Подбор пароля на Python'),
    t(`Qo'lga tushgan xesh: ${TARGET}. Parol words.txt lug'atida bor. hashlib bilan har bir so'zni xeshlab, mosini toping.`, `A captured hash: ${TARGET}. The password is in the words.txt wordlist. Hash every word with hashlib and find the match.`, `Перехваченный хеш: ${TARGET}. Пароль есть в словаре words.txt. Захешируйте каждое слово через hashlib и найдите совпадение.`),
    t('Mos so\'zni topib yuboring: submit CT{so\'z}.', 'Find the matching word and send it: submit CT{word}.', 'Найдите подходящее слово и отправьте: submit CT{слово}.'),
    lab(),
    [t('Ro\'yxat ichida sikl: [w for w in open(\'words.txt\').read().split() if hashlib.sha256(w.encode()).hexdigest() == \'...\']', 'A list comprehension: [w for w in open(\'words.txt\').read().split() if hashlib.sha256(w.encode()).hexdigest() == \'...\']', 'Список через цикл: [w for w in open(\'words.txt\').read().split() if hashlib.sha256(w.encode()).hexdigest() == \'...\']')],
    (_s, line) => line === `submit ${FLAG.crack}`),
];

export const pythonPlayground: Tree = lab({ 'readme.txt': 'Python lab: python3 -c "..." or python3 script.py on hello.py, scan.py, auth.log, words.txt. Type help.\n' });
export const pythonTarget = TARGET;
