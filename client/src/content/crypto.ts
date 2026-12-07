// Kriptografiya yönalişi: xeshlar, parollar va oddiy shifrlar (hammasi simulyatsiya)
import { md5, sha256 } from '../terminal/sec';
import type { Tree } from '../terminal/fs';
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
const first = (line: string) => line.trim().split(/\s+/)[0];

const HELLO = 'hello world\n';
const WORDS = 'password\n123456\nqwerty\nletmein\ndragon\nfootball\nwelcome\nqwerty123\n';
const crackable = `ann:${md5('letmein')}\nbob:${md5('zq!9Vx#2mL')}\ncarl:${md5('dragon')}\n`;
// Bir xil parol, har xil tuz: xeshlar farq qiladi
const salted = `bob:a1:${md5('a1qwerty123')}\ncarl:b2:${md5('b2qwerty123')}\n`;
const unsalted = `bob:${md5('qwerty123')}\ncarl:${md5('qwerty123')}\n`;

export const cryptoLessons: Lesson[] = [
  lesson('sha256', 'sha256sum', 'fingerprint of a file', 'sha256sum hello.txt',
    t('Xeş funksiyasi fayldan qisqa «barmoq izi» (xeş) hisoblaydi. Fayl bir belgiga özgarsa ham xeş butunlay boşqa bölib ketadi. sha256sum 64 belgili xeş beradi.', 'A hash function turns a file into a short "fingerprint". Change even one character and the hash is completely different. sha256sum prints a 64-character hash.', 'Хеш-функция превращает файл в короткий «отпечаток». Изменится хоть один символ — хеш станет совсем другим. sha256sum выдаёт 64-символьный хеш.'),
    t('Yuklab olingan dastur asl nusxa ekanini tekşirişda.', 'To check that a downloaded program is the genuine copy.', 'Чтобы проверить, что скачанная программа — оригинал.'),
    t('hello.txt ning SHA-256 xeşini hisoblang.', 'Compute the SHA-256 hash of hello.txt.', 'Вычислите SHA-256 хеш файла hello.txt.'),
    { 'hello.txt': HELLO }, (_s, line, r) => r.ok && first(line) === 'sha256sum' && out(r) === `${sha256(HELLO)}  hello.txt`),
  lesson('md5', 'md5sum', 'an older hash', 'md5sum hello.txt',
    t('md5sum 32 belgili xeş beradi. MD5 eski va xavfsiz emas (ikki xil fayl bir xil xeş berişi mumkin), lekin fayl butunligini tez tekşirişda hali ham uçraydi.', 'md5sum prints a 32-character hash. MD5 is old and unsafe (two files can be made to share a hash) but is still seen for quick integrity checks.', 'md5sum выдаёт 32-символьный хеш. MD5 устарел и небезопасен (можно подобрать два файла с одним хешем), но для быстрых проверок целостности встречается до сих пор.'),
    t('Eski tizimlarda va tez tekşiruvlarda; yangi loyihada SHA-256 tanlang.', 'In old systems and quick checks; in new projects choose SHA-256.', 'В старых системах и быстрых проверках; в новых проектах выбирайте SHA-256.'),
    t('hello.txt ning MD5 xeşini hisoblang.', 'Compute the MD5 hash of hello.txt.', 'Вычислите MD5 хеш файла hello.txt.'),
    { 'hello.txt': HELLO }, (_s, line, r) => r.ok && first(line) === 'md5sum' && out(r) === `${md5(HELLO)}  hello.txt`),
  lesson('pipehash', 'echo | sha256sum', 'hash a pipe', 'echo hello | sha256sum',
    t('Fayl şart emas: sha256sum pipe orqali kelgan matnni ham xeşlaydi. Natijada fayl nomi o\'rniga - (stdin) turadi.', 'No file needed: sha256sum also hashes text that arrives through a pipe. The name column then shows - (stdin).', 'Файл не обязателен: sha256sum хеширует и текст из конвейера. В столбце имени тогда стоит - (stdin).'),
    t('Skriptda matnni tez xeşlaşda.', 'To hash a piece of text quickly in a script.', 'Чтобы быстро хешировать текст в скрипте.'),
    t('«hello» so\'zining SHA-256 xeşini echo va pipe bilan toping.', 'Get the SHA-256 hash of the word "hello" with echo and a pipe.', 'Получите SHA-256 слова «hello» через echo и конвейер.'),
    {}, (_s, line, r) => r.ok && /echo\s+hello\s*\|\s*sha256sum/.test(line) && out(r) === `${sha256('hello\n')}  -`),
  lesson('avalanche', 'one char', 'avalanche effect', 'sha256sum a.txt b.txt',
    t('a.txt va b.txt faqat bitta harf bilan farq qiladi, lekin xeşlari bir-biriga umuman o\'xşamaydi. Bu «ko\'chki effekti»: xeşdan asl matnni taxmin qilib bölmaydi.', 'a.txt and b.txt differ by a single letter, yet their hashes look nothing alike. This is the "avalanche effect": you cannot guess the text from the hash.', 'a.txt и b.txt отличаются одной буквой, но их хеши совсем не похожи. Это «лавинный эффект»: по хешу текст не угадать.'),
    t('Fayl biroz bölsa ham özgarganini darhol ko\'rişda.', 'To spot a file that changed even a little.', 'Чтобы сразу заметить, что файл хоть немного изменился.'),
    t('ikkala fayl xeşini bir buyruqda çiqaring va farqni ko\'ring.', 'Print both hashes in one command and compare them.', 'Выведите оба хеша одной командой и сравните.'),
    { 'a.txt': 'transfer 100 to ann\n', 'b.txt': 'transfer 900 to ann\n' }, (_s, line, r) => r.ok && /sha256sum\s+a\.txt\s+b\.txt/.test(line) && out(r).split('\n').length === 2),
  lesson('pwcheck', 'pwcheck', 'rate a password', 'pwcheck 123456',
    t('pwcheck parolni baholaydi: uzunligi, belgilar xilma-xilligi va eng köp uçraydigan parollar röyxatida bölmasligi. «123456» dunyodagi eng köp ishlatiladigan parollardan.', 'pwcheck rates a password by length, variety of characters and whether it appears in the list of the most common passwords. "123456" is among the world\'s most used passwords.', 'pwcheck оценивает пароль по длине, разнообразию символов и наличию в списке самых частых паролей. «123456» — один из самых распространённых паролей в мире.'),
    t('Ro\'yxatdan öttişda parol sifatini tekşirişda.', 'To check password quality at sign-up.', 'Чтобы проверять качество пароля при регистрации.'),
    t('«123456» parolini baholang.', 'Rate the password 123456.', 'Оцените пароль 123456.'),
    {}, (_s, line, r) => r.ok && first(line) === 'pwcheck' && out(r).includes('Strength: weak') && out(r).includes('most common'), { group: 'passwords' }),
  lesson('strong', 'strong password', 'long and mixed', 'pwcheck "correct-Horse-battery-9!"',
    t('Uzunlik eng muhim: 12+ belgi. Qöşimça: katta-kiçik harf, raqam va belgi. Bir nechta tasodifiy söz («passphrase») eslab qolişga oson va çidamli.', 'Length matters most: 12+ characters. Add upper and lower case, digits and symbols. A few random words (a passphrase) are easy to remember and tough to crack.', 'Главное — длина: 12+ символов. Добавьте регистры, цифры и знаки. Несколько случайных слов (парольная фраза) легко запомнить и трудно взломать.'),
    t('Har bir hisob uçun alohida kuçli parol, parol menejeri bilan.', 'A separate strong password for every account, kept in a password manager.', 'Свой надёжный пароль для каждого аккаунта, в менеджере паролей.'),
    t('«strong» baho oladigan parol toping (12+ belgi, aralash).', 'Find a password that rates "strong" (12+ characters, mixed).', 'Подберите пароль с оценкой «strong» (12+ символов, смешанный).'),
    {}, (_s, line, r) => r.ok && first(line) === 'pwcheck' && out(r).includes('Strength: strong'), { group: 'passwords' }),
  lesson('crack', 'crack', 'dictionary attack', 'crack hashes.txt words.txt',
    t('Hujumçi xeşdan parolni «teskari» hisoblay olmaydi, lekin lug\'atdagi har bir sözni xeşlab, solishtiradi. Zaif parol sanoqli soniyada topiladi. crack — shu hujumning o\'quv simulyatsiyasi.', 'An attacker cannot reverse a hash, but can hash every word of a dictionary and compare. A weak password falls in seconds. crack is a training simulation of exactly this.', 'Хеш нельзя «развернуть», но можно хешировать каждое слово словаря и сравнивать. Слабый пароль находится за секунды. crack — учебная симуляция именно этого.'),
    t('Shuning uçun parol uzun va özgaçha bölişi kerak. Himoyaçi sifatida o\'z tizimingizdagi zaif parollarni şunday topasiz.', 'That is why passwords must be long and unusual. As a defender this is how you find weak passwords in your own system.', 'Поэтому пароль должен быть длинным и необычным. Защитник так находит слабые пароли в собственной системе.'),
    t('hashes.txt dagi parollarni words.txt lug\'ati bilan sindiring.', 'Crack the passwords in hashes.txt with the dictionary words.txt.', 'Взломайте пароли из hashes.txt словарём words.txt.'),
    { 'hashes.txt': crackable, 'words.txt': WORDS }, (_s, line, r) => r.ok && first(line) === 'crack' && out(r).includes('ann:letmein') && out(r).includes('carl:dragon'), { group: 'passwords' }),
  lesson('salt', 'salt', 'why salt helps', 'cat unsalted.txt salted.txt',
    t('Tuzsiz xeşda bir xil parol = bir xil xeş, hujumçi hammaga bir vaqtda qaraydi. Tuz (salt) — har foydalanuvçi uçun tasodifiy qöşimça: bir xil parol ham har xil xeş beradi.', 'Without salt, equal passwords give equal hashes and an attacker sees them all at once. A salt is a random extra per user: the same password then yields different hashes.', 'Без соли одинаковые пароли дают одинаковые хеши, и атакующий видит всё сразу. Соль — случайная добавка для каждого пользователя: один пароль даёт разные хеши.'),
    t('Haqiqiy tizimlar bcrypt, scrypt yoki Argon2 ishlatadi: tuz va sekinlik ichiga qurilgan.', 'Real systems use bcrypt, scrypt or Argon2: salt and slowness are built in.', 'Реальные системы используют bcrypt, scrypt или Argon2: соль и медленность встроены.'),
    t('ikkala faylni ko\'ring: bob va carl bir xil parol ishlatgan, lekin tuzli faylda xeşlar boşqa.', 'View both files: bob and carl share a password, but the salted file has different hashes.', 'Посмотрите оба файла: у bob и carl один пароль, но в файле с солью хеши разные.'),
    { 'unsalted.txt': unsalted, 'salted.txt': salted }, (_s, line, r) => r.ok && first(line) === 'cat' && /unsalted\.txt/.test(line) && /\ssalted\.txt/.test(line) && out(r).includes(md5('b2qwerty123')), { group: 'passwords' }),
  lesson('base64', 'base64 -d', 'encoding is not encryption', 'base64 -d secret.b64',
    t('Base64 — shifr emas, faqat «yozuv usuli»: kalit kerak emas, kim xohlasa qaytaradi. Parolni base64 qilib saqlash — uni umuman himoyalamaslik.', 'Base64 is not encryption, only a way of writing data: no key needed, anyone can reverse it. Storing a password in base64 protects nothing.', 'Base64 — не шифрование, а способ записи: ключ не нужен, развернуть может любой. Хранить пароль в base64 — значит не защищать его вовсе.'),
    t('Tokenlar, email biriktirmalari va sozlamalarda uçraydi: köpincha «sir» deb o\'ylangan ma\'lumot aslida oşkor.', 'It shows up in tokens, email attachments and configs: data thought of as "secret" is often wide open.', 'Встречается в токенах, вложениях и конфигах: данные, которые считают «секретными», часто открыты.'),
    t('secret.b64 dagi matnni oçib o\'qing.', 'Decode and read the text in secret.b64.', 'Расшифруйте и прочитайте текст из secret.b64.'),
    { 'secret.b64': 'TWVldCBhdCB0aGUgb2xkIGJyaWRnZSBhdCBtaWRuaWdodAo=\n' }, (_s, line, r) => r.ok && /base64\s+(-d|--decode)/.test(line) && out(r) === 'Meet at the old bridge at midnight', { group: 'ciphers' }),
  lesson('rot13', 'tr (ROT13)', 'Caesar-style cipher', "cat msg.txt | tr 'A-Za-z' 'N-ZA-Mn-za-m'",
    t('Sezar shifri har harfni alifboda bir necha qadam siljitadi. ROT13 — 13 qadam: ikki marta qöllasangiz asl matn qaytadi. tr bir harf to\'plamini boşqasiga almaştiradi. Bu shifr juda zaif: bir daqiqada sindiriladi.', 'A Caesar cipher shifts every letter some steps along the alphabet. ROT13 shifts by 13: apply it twice and you get the original back. tr swaps one set of letters for another. It is very weak: broken in a minute.', 'Шифр Цезаря сдвигает каждую букву по алфавиту. ROT13 — на 13: применив дважды, получаете оригинал. tr заменяет один набор букв другим. Шифр очень слабый: ломается за минуту.'),
    t('Tarixiy shifrlarni tushunişda va CTF vazifalarida; haqiqiy himoya uçun yaramaydi.', 'To understand historic ciphers and in CTF tasks; useless for real protection.', 'Чтобы понять исторические шифры и в CTF-заданиях; для реальной защиты не годится.'),
    t('msg.txt dagi ROT13 matnini oçib o\'qing.', 'Decode the ROT13 text in msg.txt.', 'Расшифруйте ROT13-текст в msg.txt.'),
    { 'msg.txt': 'Zrrg ng gur byq oevqtr ng zvqavtug\n' }, (_s, line, r) => r.ok && /tr\s+/.test(line) && out(r) === 'Meet at the old bridge at midnight', { group: 'ciphers' }),
];

const FLAG = { integrity: 'CT{release_b_bin}', cracker: 'CT{football}', decode: 'CT{d0ubl3_3nc0d3d}' };
const files = { 'a.bin': 'build 7 / module a\n', 'b.bin': 'build 7 / module b\n', 'c.bin': 'build 7 / module c\n' };
const manifest = `${sha256(files['a.bin'])}  a.bin\n${sha256(files['b.bin'])}  b.bin\n${sha256(files['c.bin'])}  c.bin\n`;
// b.bin yuklab olingan nusxada özgartirilgan
const tampered = { ...files, 'b.bin': 'build 7 / module b (backdoor)\n', SHA256SUMS: manifest };

const users = `ann:${md5('zq!9Vx#2mL')}\nadmin:${md5('football')}\nbob:${md5('Xk3$mPq8vR')}\n`;

export const cryptoChallenges: Challenge[] = [
  challenge('integrity', 1, 150,
    t('Buzilgan nusxa', 'The tampered copy', 'Подменённая копия'),
    t('Relizda uç fayl bor. SHA256SUMS da asl xeşlar yozilgan, lekin yuklab olingan nusxalardan birini kimdir özgartirgan.', 'A release has three files. SHA256SUMS lists the genuine hashes, but someone altered one of the downloaded copies.', 'В релизе три файла. В SHA256SUMS записаны настоящие хеши, но кто-то изменил одну из скачанных копий.'),
    t('Xeşlarni solishtirib, özgartirilgan faylni toping va yuboring: nomi b.bin bölsa submit CT{release_b_bin}.', 'Compare the hashes, find the altered file and send it: for b.bin that is submit CT{release_b_bin}.', 'Сравните хеши, найдите изменённый файл и отправьте его: для b.bin — submit CT{release_b_bin}.'),
    tampered,
    [t('sha256sum *.bin  va  cat SHA256SUMS', 'sha256sum *.bin  and  cat SHA256SUMS', 'sha256sum *.bin  и  cat SHA256SUMS')],
    (_s, line) => line === `submit ${FLAG.integrity}`),
  challenge('cracker', 2, 250,
    t('Zaif admin paroli', 'A weak admin password', 'Слабый пароль админа'),
    t('Xavfsizlik auditi: parol xeşlari bazasi va keng tarqalgan parollar lug\'ati bor. Admin parolini sindirib körish kerak.', 'Security audit: you have a database of password hashes and a dictionary of common passwords. Try to crack the admin password.', 'Аудит безопасности: есть база хешей паролей и словарь распространённых паролей. Нужно взломать пароль admin.'),
    t('admin ning parolini toping va yuboring: parol football bölsa submit CT{football}.', 'Find the admin password and send it: if it is football, submit CT{football}.', 'Найдите пароль admin и отправьте: если это football — submit CT{football}.'),
    { 'users.txt': users, 'wordlist.txt': WORDS },
    [t('crack users.txt wordlist.txt', 'crack users.txt wordlist.txt', 'crack users.txt wordlist.txt')],
    (_s, line) => line === `submit ${FLAG.cracker}`),
  challenge('decode', 2, 250,
    t('Ikki qatlam', 'Two layers', 'Два слоя'),
    t('Xabar ikki marta yashirilgan: avval ROT13 bilan almaştirilgan, so\'ng base64 ga ötkazilgan.', 'The message is hidden twice: first swapped with ROT13, then turned into base64.', 'Сообщение спрятано дважды: сначала заменено через ROT13, затем переведено в base64.'),
    t('msg.b64 ni ketma-ket oçing va ichidagi kodni yuboring: submit CT{...}', 'Peel msg.b64 layer by layer and send the code inside: submit CT{...}', 'Снимите слои с msg.b64 по очереди и отправьте код внутри: submit CT{...}'),
    { 'msg.b64': 'R3VyIGluaHlnIHBicXIgdmYgUEd7cTBob3kzXzNhcDBxM3F9Cg==\n' },
    [t("base64 -d msg.b64 | tr 'A-Za-z' 'N-ZA-Mn-za-m'", "base64 -d msg.b64 | tr 'A-Za-z' 'N-ZA-Mn-za-m'", "base64 -d msg.b64 | tr 'A-Za-z' 'N-ZA-Mn-za-m'")],
    (_s, line) => line === `submit ${FLAG.decode}`),
];

export const cryptoPlayground: Tree = { 'readme.txt': 'Crypto lab: sha256sum, md5sum, base64, tr, pwcheck, crack. Type help.\n', 'words.txt': WORDS, 'hashes.txt': crackable };
