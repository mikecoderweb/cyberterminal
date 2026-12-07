// Regex yo'nalishi: grep va sed bilan muntazam ifodalar
import { getNode, type Tree } from '../terminal/fs';
import type { Shell } from '../terminal/shell';
import type { Challenge, Check, Lesson, Text } from './recruit';

const t = (uz: string, en: string, ru: string): Text => ({ uz, en, ru });

const lesson = (
  id: string, command: string, full: string, syntax: string, what: Text, when: Text, task: Text,
  setup: Tree, check: Check, extra: Pick<Lesson, 'group'> = {},
): Lesson => ({ id, command, full, syntax, what, when, task, setup, check, ...extra });

const files: Tree = {
  'app.log': 'INFO server started\nERROR database connection failed\nINFO user 42 logged in\nWARN disk usage 91%\nERROR request 500 failed\nINFO user 17 logged out\nerror: manual restart needed\n',
  'words.txt': 'cat\ncot\ncut\ncart\ncoat\ncute\n',
  'ids.txt': 'item-1\nitem-a\nitem-7\nitem-B\nitems\n',
  'pets.txt': 'cat food\ndog park\nbird seed\ncatfish\nhot dog\n',
  'phones.txt': '555-1234\n5551234\n555-12345\n55-1234\n123-4567\n',
  'spell.txt': 'color\ncolour\ncolr\ncolouur\n',
  'laugh.txt': 'ha\nhaha\nhahaha\nhah\nhhaa\n',
  'emails.txt': 'ann@mail.com\nbob@site.org\nbad@@x\nno-at-sign\nkim@work.uz\n',
  'wordlist.txt': 'cat\nconcat\ncat dog\ncategory\n',
  'contacts.txt': 'ann@mail.com\nbob@site.com\n',
  'card.txt': '4111 2222 3333 4444\n',
  'config.txt': '# comment\nport=80\n# another\ndebug=on\n',
};
const lab = (extra: Tree = {}): Tree => ({ ...files, ...extra });

const grepped = (line: string) => /^e?grep\s/.test(line.trim());
const sedded = (line: string) => /^sed\s/.test(line.trim());
const same = (r: { output: string }, expected: string) => r.output.trim() === expected;

export const regexLessons: Lesson[] = [
  lesson('literal', 'grep', 'search for text', 'grep error app.log',
    t('grep faylning har bir qatorini andoza (regex) bilan solishtiradi va mos qatorlarni çiqaradi. Oddiy so\'z — eng sodda andoza. Katta-kiçik harf farq qiladi.', 'grep compares every line of a file with a pattern (regex) and prints the matching lines. A plain word is the simplest pattern. Case matters.', 'grep сравнивает каждую строку файла с шаблоном (regex) и выводит подходящие. Простое слово — самый простой шаблон. Регистр важен.'),
    t('Logda kerakli qatorni topişda.', 'To find the line you need in a log.', 'Чтобы найти нужную строку в логе.'),
    t('app.log da kiçik harfli «error» so\'zi bor qatorni toping.', 'Find the line of app.log that holds the lowercase word "error".', 'Найдите в app.log строку со словом «error» строчными буквами.'),
    lab(), (_s, line, r) => r.ok && grepped(line) && same(r, 'error: manual restart needed')),
  lesson('start', '^', 'start of line', "grep '^ERROR' app.log",
    t('^ qatorning boşlanişini bildiradi: andoza faqat qator boşida bölsa mos keladi.', '^ means the start of a line: the pattern matches only at the beginning.', '^ означает начало строки: шаблон подходит только в самом начале.'),
    t('Matn oraliqda uçraşi emas, aynan boşlanişi muhim bölganda.', 'When only the beginning counts, not any place in the middle.', 'Когда важно именно начало, а не вхождение где-то посередине.'),
    t('ERROR bilan boşlanuvçi qatorlarni toping.', 'Find the lines that begin with ERROR.', 'Найдите строки, которые начинаются с ERROR.'),
    lab(), (_s, line, r) => r.ok && grepped(line) && line.includes('^') && r.output.trim().split('\n').length === 2 && r.output.startsWith('ERROR')),
  lesson('end', '$', 'end of line', "grep 'failed$' app.log",
    t('$ qator oxirini bildiradi. ^ va $ birga ishlatilsa, qator butunlay andozaga teng bölişi kerak.', '$ means the end of a line. Used together, ^ and $ demand that the whole line equals the pattern.', '$ означает конец строки. Вместе ^ и $ требуют, чтобы вся строка совпадала с шаблоном.'),
    t('Qator oxiridagi so\'z (masalan, failed) bo\'yiça saralaşda.', 'To filter by the word at the end of a line, such as failed.', 'Чтобы отбирать строки по слову в конце, например failed.'),
    t('«failed» so\'zi bilan tugaydigan qatorlarni toping.', 'Find the lines that end with "failed".', 'Найдите строки, которые заканчиваются на «failed».'),
    lab(), (_s, line, r) => r.ok && grepped(line) && line.includes('$') && r.output.trim().split('\n').length === 2 && r.output.trim().split('\n').every((l) => l.endsWith('failed'))),
  lesson('dot', '.', 'any character', "grep 'c.t' words.txt",
    t('Nuqta (.) istalgan BITTA belgini bildiradi: c.t — cat, cot, cut... Haqiqiy nuqtani qidirmoqçi bölsangiz, \\. deb yozing.', 'The dot (.) means any ONE character: c.t matches cat, cot, cut... To match a real dot, write \\.', 'Точка (.) означает любой ОДИН символ: c.t подходит к cat, cot, cut... Чтобы найти настоящую точку, пишите \\.'),
    t('Bir harfi noma\'lum yoki farq qiladigan so\'zlarni qidirişda.', 'To search for words where one letter is unknown or varies.', 'Чтобы искать слова, где одна буква неизвестна или меняется.'),
    t('words.txt da c, istalgan harf, t ketma-ketligi bor so\'zlarni toping.', 'In words.txt find the words with c, any letter, then t.', 'Найдите в words.txt слова с последовательностью c, любая буква, t.'),
    lab(), (_s, line, r) => r.ok && grepped(line) && line.includes('c.t') && r.output.trim().split('\n').join() === 'cat,cot,cut,cute'),
  lesson('class', '[ ]', 'character class', "grep 'item-[0-9]' ids.txt",
    t('Kvadrat qavs ichida mumkin bölgan belgilar yoziladi: [0-9] — raqam, [a-z] — kiçik harf, [^0-9] — raqam EMAS.', 'Square brackets list the allowed characters: [0-9] a digit, [a-z] a lowercase letter, [^0-9] anything but a digit.', 'В квадратных скобках перечисляют допустимые символы: [0-9] — цифра, [a-z] — строчная буква, [^0-9] — всё, кроме цифры.'),
    t('Bir joyda faqat ma\'lum turdagi belgi bölişi kerak bölganda.', 'When a spot may only hold a certain kind of character.', 'Когда в определённом месте допустим только символ определённого вида.'),
    t('ids.txt da «item-» dan keyin raqam kelgan qatorlarni toping.', 'In ids.txt find the lines where "item-" is followed by a digit.', 'Найдите в ids.txt строки, где после «item-» стоит цифра.'),
    lab(), (_s, line, r) => r.ok && grepped(line) && /\[/.test(line) && r.output.trim().split('\n').join() === 'item-1,item-7'),

  lesson('plus', '+', 'one or more', "grep -oE '[0-9]+' app.log",
    t('-E kengaytirilgan regexni yoqadi. + oldingi belgini bir yoki ko\'p marta takrorlaydi: [0-9]+ — butun son. -o esa qatorni emas, faqat mos kelgan qismni çiqaradi.', '-E turns on extended regex. + repeats the previous item one or more times: [0-9]+ is a whole number. -o prints only the matching part, not the whole line.', '-E включает расширенные регулярные выражения. + повторяет предыдущее один и более раз: [0-9]+ — целое число. -o выводит только совпавшую часть, а не всю строку.'),
    t('Matndan sonlar, manzillar, kodlarni ajratib olişda.', 'To pull numbers, addresses or codes out of text.', 'Чтобы вытащить из текста числа, адреса, коды.'),
    t('app.log dagi hamma sonlarni (faqat sonlarni) çiqaring.', 'Print every number in app.log, and only the numbers.', 'Выведите все числа из app.log, и только числа.'),
    lab(), (_s, line, r) => r.ok && grepped(line) && line.includes('-o') && same(r, '42\n91\n500\n17'), { group: 'patterns' }),
  lesson('alt', '|', 'either / or', "grep -E 'cat|dog' pets.txt",
    t('| «yoki» degani: cat|dog — cat yoki dog. Alternativalar qavs bilan guruhlanadi: (cat|dog)s.', '| means "or": cat|dog matches cat or dog. Group alternatives with parentheses: (cat|dog)s.', '| означает «или»: cat|dog — cat или dog. Варианты группируют скобками: (cat|dog)s.'),
    t('Bir nechta so\'zdan birortasini qidirişda.', 'To search for any of several words.', 'Чтобы искать любое из нескольких слов.'),
    t('pets.txt dan cat yoki dog bor qatorlarni toping.', 'Find the lines of pets.txt that contain cat or dog.', 'Найдите в pets.txt строки с cat или dog.'),
    lab(), (_s, line, r) => r.ok && grepped(line) && line.includes('|') && r.output.trim().split('\n').length === 4 && !r.output.includes('bird'), { group: 'patterns' }),
  lesson('braces', '{n}', 'exact repeat', "grep -E '^[0-9]{3}-[0-9]{4}$' phones.txt",
    t('{3} oldingi belgini aynan 3 marta, {2,4} — 2 dan 4 martagaçha takrorlaydi. ^ va $ bilan birga butun qatorni tekşiradi.', '{3} repeats the previous item exactly 3 times, {2,4} from 2 to 4 times. With ^ and $ it validates a whole line.', '{3} повторяет предыдущее ровно 3 раза, {2,4} — от 2 до 4. Вместе с ^ и $ проверяет всю строку.'),
    t('Telefon raqami, indeks yoki kod formatini tekşiriş uçun.', 'To validate the format of a phone number, zip or code.', 'Чтобы проверять формат телефона, индекса или кода.'),
    t('phones.txt da XXX-XXXX formatiga aynan mos qatorlarni toping.', 'In phones.txt find the lines that match the format XXX-XXXX exactly.', 'Найдите в phones.txt строки, точно соответствующие формату XXX-XXXX.'),
    lab(), (_s, line, r) => r.ok && grepped(line) && /\{3\}/.test(line) && r.output.trim().split('\n').join() === '555-1234,123-4567', { group: 'patterns' }),
  lesson('optional', '?', 'optional character', "grep -E 'colou?r' spell.txt",
    t('? oldingi belgi bölsa ham, bölmasa ham böladi degani: colou?r — color va colour ikkalasi.', '? makes the previous item optional: colou?r matches both color and colour.', '? делает предыдущий символ необязательным: colou?r подходит и к color, и к colour.'),
    t('Imlo variantlari (color/colour) yoki ko\'plik (-s) uçun.', 'For spelling variants (color/colour) or plurals (-s).', 'Для вариантов написания (color/colour) или множественного числа (-s).'),
    t('spell.txt dan color va colour ni toping, colr va colouur ni emas.', 'Find color and colour in spell.txt, but not colr or colouur.', 'Найдите в spell.txt color и colour, но не colr и colouur.'),
    lab(), (_s, line, r) => r.ok && grepped(line) && line.includes('?') && r.output.trim().split('\n').join() === 'color,colour', { group: 'patterns' }),
  lesson('group', '( )', 'groups', "grep -E '^(ha)+$' laugh.txt",
    t('Qavs belgilarni bitta guruhga yig\'adi, shunda + * ? butun guruhga ta\'sir qiladi: (ha)+ — ha, haha, hahaha...', 'Parentheses join characters into a group, so + * ? apply to the whole group: (ha)+ matches ha, haha, hahaha...', 'Скобки объединяют символы в группу, так что + * ? действуют на всю группу: (ha)+ — ha, haha, hahaha...'),
    t('Takrorlanuvçi bo\'lakni (so\'z, raqam guruhi) tekşirişda.', 'To check a repeating chunk such as a word or a group of digits.', 'Чтобы проверять повторяющийся фрагмент: слово, группу цифр.'),
    t('laugh.txt da faqat «ha» ning takrorlaridan iborat qatorlarni toping.', 'In laugh.txt find the lines made only of repeated "ha".', 'Найдите в laugh.txt строки, состоящие только из повторов «ha».'),
    lab(), (_s, line, r) => r.ok && grepped(line) && line.includes('(') && r.output.trim().split('\n').join() === 'ha,haha,hahaha', { group: 'patterns' }),
  lesson('shorthand', '\\w \\d', 'shorthand classes', "grep -P '^\\w+@\\w+\\.\\w+$' emails.txt",
    t('-P (Perl) qisqa yozuvlarni beradi: \\d — raqam, \\w — harf/raqam/_ , \\s — bo\'şliq. Bu bilan andozalar ancha qisqa bölali.', '-P (Perl) gives shorthands: \\d a digit, \\w a letter/digit/underscore, \\s whitespace. Patterns get much shorter.', '-P (Perl) даёт сокращения: \\d — цифра, \\w — буква/цифра/_, \\s — пробел. Шаблоны становятся намного короче.'),
    t('Email, sana, ID kabi tipik shakllarni tekşirişda.', 'To validate common shapes such as emails, dates or IDs.', 'Чтобы проверять типичные форматы: email, даты, ID.'),
    t('emails.txt da to\'g\'ri shakldagi (so\'z@so\'z.so\'z) manzillarni toping.', 'In emails.txt find the well-formed addresses (word@word.word).', 'Найдите в emails.txt корректные адреса (слово@слово.слово).'),
    lab(), (_s, line, r) => r.ok && grepped(line) && /\\w/.test(line) && line.includes('-P') && r.output.trim().split('\n').join() === 'ann@mail.com,bob@site.org,kim@work.uz', { group: 'patterns' }),
  lesson('word', '-w', 'whole words', 'grep -w cat wordlist.txt',
    t('-w andozani butun so\'z sifatida qidiradi: «cat» ni topadi, lekin «concat» va «category» ni emas. Regexda xuddi şu vazifani \\b (so\'z çegarasi) bajaradi.', '-w matches the pattern as a whole word: it finds "cat" but not "concat" or "category". In regex the same job is done by \\b (word boundary).', '-w ищет шаблон как целое слово: находит «cat», но не «concat» и «category». В regex то же делает \\b (граница слова).'),
    t('Qisqa so\'z boşqa so\'zlar ichida uçrab xato natija bermasligi uçun.', 'So a short word hiding inside other words does not pollute results.', 'Чтобы короткое слово внутри других слов не давало лишних результатов.'),
    t('wordlist.txt da «cat» so\'zining özini (butun so\'z) toping.', 'In wordlist.txt find "cat" as a whole word.', 'Найдите в wordlist.txt слово «cat» целиком.'),
    lab(), (_s, line, r) => r.ok && grepped(line) && (line.includes('-w') || line.includes('\\b')) && r.output.trim().split('\n').join() === 'cat,cat dog', { group: 'patterns' }),

  lesson('sed', 's///', 'replace text', "sed 's/cat/dog/' pets.txt",
    t('sed s/eski/yangi/ har bir qatordagi birinçi mos qismni almaştiradi; oxiriga g qöyilsa — hammasini. Fayl özgarmaydi, natija ekranga çiqadi.', 'sed s/old/new/ replaces the first match in every line; add g at the end for all of them. The file stays untouched and the result goes to the screen.', 'sed s/старое/новое/ заменяет первое совпадение в каждой строке; с g на конце — все. Файл не меняется, результат выводится на экран.'),
    t('Matnni ommaviy tuzatişda: nom, manzil, so\'zni almaştiriş.', 'To fix text in bulk: change a name, address or word.', 'Чтобы массово править текст: заменять имя, адрес, слово.'),
    t('pets.txt da hamma «cat» ni «dog» ga almaştirib körsating.', 'Show pets.txt with every "cat" replaced by "dog".', 'Покажите pets.txt, заменив каждое «cat» на «dog».'),
    lab(), (_s, line, r) => r.ok && sedded(line) && r.output.split('\n')[0] === 'dog food' && r.output.includes('dogfish'), { group: 'replace' }),
  lesson('backref', '\\1', 'captured groups', "sed -E 's/([a-z]+)@([a-z]+)\\.com/\\2:\\1/' contacts.txt",
    t('sed -E da (...) guruhi ushlab qolinadi, almaştirişda \\1, \\2 bilan qayta ishlatiladi. Shu yöl bilan bölaklarni joyini almaştirsa böladi.', 'In sed -E a (...) group is captured and reused in the replacement as \\1, \\2. This lets you rearrange pieces.', 'В sed -E группа (...) запоминается и подставляется в замене как \\1, \\2. Так можно переставлять части местами.'),
    t('Ma\'lumot formatini özgartirişda (email → login:domen).', 'To reformat data, for example email into login:domain.', 'Чтобы менять формат данных, например email в логин:домен.'),
    t('contacts.txt dagi har bir ism@domen.com ni domen:ism ko\'rinişiga keltiring.', 'Turn every name@domain.com of contacts.txt into domain:name.', 'Превратите каждый имя@домен.com из contacts.txt в домен:имя.'),
    lab(), (_s, line, r) => r.ok && sedded(line) && line.includes('\\2') && same(r, 'mail:ann\nsite:bob'), { group: 'replace' }),
  lesson('mask', 's///g', 'replace everywhere', "sed -E 's/[0-9]{4} /**** /g' card.txt",
    t('g belgisi qatordagi HAMMA mos qismni almaştiradi. Maxfiy ma\'lumotni (karta raqami) yashirişda şu keng ishlatiladi.', 'The g flag replaces EVERY match on the line. It is widely used to hide secrets such as card numbers.', 'Флаг g заменяет ВСЕ совпадения в строке. Так часто скрывают секреты, например номера карт.'),
    t('Loglarni boşqalarga ko\'rsatişdan oldin maxfiy qismini yashirişda.', 'To hide the sensitive part of logs before showing them to others.', 'Чтобы скрыть чувствительную часть логов перед тем, как показывать их другим.'),
    t('card.txt da faqat oxirgi 4 raqamni qoldirib, qolganini **** bilan almaştiring.', 'Replace all but the last 4 digits of card.txt with ****.', 'Замените в card.txt все цифры, кроме последних четырёх, на ****.'),
    lab(), (_s, line, r) => r.ok && sedded(line) && line.includes('g') && same(r, '**** **** **** 4444'), { group: 'replace' }),
  lesson('del', 'sed /re/d', 'delete lines', "sed '/^#/d' config.txt",
    t('sed \'/andoza/d\' mos qatorlarni çiqarmaydi (öçiradi). sed -i esa natijani faylning özigayoq yozadi.', "sed '/pattern/d' drops the matching lines. sed -i writes the result back into the file itself.", "sed '/шаблон/d' отбрасывает подходящие строки. sed -i записывает результат прямо в файл."),
    t('Sozlama faylidan izohlarni olib tashlaşda.', 'To strip comments from a config file.', 'Чтобы убрать комментарии из конфигурационного файла.'),
    t('config.txt dan # bilan boşlanuvçi izoh qatorlarini olib tashlab körsating.', 'Show config.txt without its comment lines that start with #.', 'Покажите config.txt без строк-комментариев, начинающихся с #.'),
    lab(), (_s, line, r) => r.ok && sedded(line) && line.includes('/d') && same(r, 'port=80\ndebug=on'), { group: 'replace' }),
];

const FLAG = { tokens: 'CT{gr3p_th3_t0k3n}', attacker: 'CT{203_0_113_9}' };

const challenge = (id: string, difficulty: 1 | 2 | 3, points: number, title: Text, story: Text, task: Text, setup: Tree, hints: Text[], check: Check): Challenge => ({
  id, difficulty, points, title, story, task, setup, hints, check,
});

const textOf = (shell: Shell, name: string) => {
  const node = getNode(shell.root, `${shell.home}/${name}`);
  return node?.type === 'file' ? node.content : undefined;
};

export const regexChallenges: Challenge[] = [
  challenge('tokens', 1, 150,
    t('Logdagi token', 'The token in the log', 'Токен в логе'),
    t('audit.log katta, ichida esa bitta yashirin token bor: CT{...} shaklida.', 'audit.log is long and hides a single token shaped like CT{...}.', 'audit.log длинный и скрывает один токен вида CT{...}.'),
    t('Regex bilan faqat tokenni çiqaring va submit CT{...} bilan yuboring.', 'Pull out only the token with a regex and send it with submit CT{...}.', 'Вытащите только токен через regex и отправьте его через submit CT{...}.'),
    { 'audit.log': `login ok user=ann\nlogin ok user=bob\ndebug cache=warm\nsecret token=${FLAG.tokens} issued\nlogout user=ann\n` },
    [t("grep -oE 'CT\\{[a-z0-9_]+\\}' audit.log", "grep -oE 'CT\\{[a-z0-9_]+\\}' audit.log", "grep -oE 'CT\\{[a-z0-9_]+\\}' audit.log")],
    (_s, line) => line === `submit ${FLAG.tokens}`),
  challenge('attacker', 2, 250,
    t('Hujumçi IP', 'The attacker IP', 'IP атакующего'),
    t('auth.log da ko\'p urinişlar bor. Eng ko\'p «Failed password» bergan manzil — hujumçi.', 'auth.log is full of attempts. The address with the most "Failed password" lines is the attacker.', 'В auth.log много попыток. Адрес с наибольшим числом «Failed password» — атакующий.'),
    t('Hujumçi IP sini toping va nuqtalarni _ ga almaştirib yuboring: 1.2.3.4 → submit CT{1_2_3_4}.', 'Find the attacker IP and send it with dots replaced by _: 1.2.3.4 becomes submit CT{1_2_3_4}.', 'Найдите IP атакующего и отправьте его, заменив точки на _: 1.2.3.4 → submit CT{1_2_3_4}.'),
    {
      'auth.log': [
        'Dec 7 10:00:01 Failed password for root from 203.0.113.9 port 51022', 'Dec 7 10:00:03 Accepted password for bob from 192.0.2.7 port 40100',
        'Dec 7 10:00:05 Failed password for admin from 203.0.113.9 port 51024', 'Dec 7 10:00:09 Failed password for guest from 198.51.100.4 port 3022',
        'Dec 7 10:00:11 Failed password for root from 203.0.113.9 port 51030', 'Dec 7 10:00:15 Failed password for test from 203.0.113.9 port 51041',
        'Dec 7 10:00:20 Accepted password for ann from 192.0.2.8 port 40222',
      ].join('\n') + '\n',
    },
    [t("grep Failed auth.log | grep -oE '[0-9]+\\.[0-9]+\\.[0-9]+\\.[0-9]+' | sort | uniq -c", "grep Failed auth.log | grep -oE '[0-9]+\\.[0-9]+\\.[0-9]+\\.[0-9]+' | sort | uniq -c", "grep Failed auth.log | grep -oE '[0-9]+\\.[0-9]+\\.[0-9]+\\.[0-9]+' | sort | uniq -c")],
    (_s, line) => line === `submit ${FLAG.attacker}`),
  challenge('scrub', 3, 300,
    t('Maxfiylikni himoyalaş', 'Privacy scrub', 'Чистка приватных данных'),
    t('clients.txt ni tashqi hamkorga yuborişadi, lekin unda mijozlarning emaillari bor.', 'clients.txt is about to go to an outside partner, but it holds customer emails.', 'clients.txt собираются отправить внешнему партнёру, но в нём email клиентов.'),
    t('Fayl ichidagi har bir emailni <hidden> ga almaştiring (sed -i), qolgan matn va qatorlar sonini saqlang.', 'Replace every email inside the file with <hidden> using sed -i, keeping the other text and the number of lines.', 'Замените в файле каждый email на <hidden> через sed -i, сохранив остальной текст и число строк.'),
    { 'clients.txt': 'Ali ali@mail.uz 90 123 45 67\nVali vali.k@site.org 91 555 00 11\nDilnoza dil_n@mail.uz 93 777 88 99\nBek bek@work.co.uk 94 100 20 30\n' },
    [t("sed -i -E 's/[A-Za-z0-9_.]+@[A-Za-z0-9.]+/<hidden>/' clients.txt", "sed -i -E 's/[A-Za-z0-9_.]+@[A-Za-z0-9.]+/<hidden>/' clients.txt", "sed -i -E 's/[A-Za-z0-9_.]+@[A-Za-z0-9.]+/<hidden>/' clients.txt")],
    (s) => {
      const text = textOf(s, 'clients.txt');
      if (!text) return false;
      const rows = text.trim().split('\n');
      return rows.length === 4 && !text.includes('@') && rows.every((r) => r.includes(' <hidden> ')) && rows[0].startsWith('Ali ') && rows[3].endsWith('94 100 20 30');
    }),
];

export const regexPlayground: Tree = lab({ 'readme.txt': 'Regex practice: grep and sed on the files here. Type help.\n' });
